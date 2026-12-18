"""Atmospheric statistics, ensemble quantiles, and AI-vs-physics divergence metrics."""

from __future__ import annotations

import math
from statistics import mean
from typing import Any

from app.schemas import (
    AtmosphericAlert,
    EnsembleStep,
    ModelComparisonMetrics,
    ModelComparisonResponse,
    ModelSeriesPoint,
    WeatherNextForecastResponse,
)
from app.services.open_meteo import extract_member_series


def _quantile(sorted_vals: list[float], q: float) -> float | None:
    if not sorted_vals:
        return None
    if len(sorted_vals) == 1:
        return round(sorted_vals[0], 2)
    pos = (len(sorted_vals) - 1) * q
    low = int(math.floor(pos))
    high = int(math.ceil(pos))
    if low == high:
        return round(sorted_vals[low], 2)
    frac = pos - low
    return round(sorted_vals[low] * (1.0 - frac) + sorted_vals[high] * frac, 2)


def _std_dev(vals: list[float]) -> float | None:
    if len(vals) < 2:
        return 0.0 if vals else None
    avg = sum(vals) / len(vals)
    variance = sum((v - avg) ** 2 for v in vals) / len(vals)
    return round(math.sqrt(variance), 2)


def _values_at(series_list: list[list[float | None]], idx: int) -> list[float]:
    vals: list[float] = []
    for series in series_list:
        if idx < len(series) and series[idx] is not None:
            vals.append(float(series[idx]))
    return vals


def build_ensemble_forecast(raw: dict[str, Any], cached: bool = False) -> WeatherNextForecastResponse:
    """Aggregate 64-member WeatherNext 2 ensemble arrays into quantiles, spread, and alerts."""
    hourly = raw.get("hourly", {})
    times: list[str] = hourly.get("time", [])

    temp_members = extract_member_series(hourly, "temperature_2m")
    precip_members = extract_member_series(hourly, "precipitation")
    wind_members = extract_member_series(hourly, "wind_speed_10m")
    pressure_members = extract_member_series(hourly, "pressure_msl")

    member_count = max(
        len(temp_members),
        len(precip_members),
        len(wind_members),
        len(pressure_members),
        1,
    )

    steps: list[EnsembleStep] = []
    for idx, timestamp in enumerate(times):
        temps = sorted(_values_at(temp_members, idx))
        precips = _values_at(precip_members, idx)
        winds = sorted(_values_at(wind_members, idx))
        pressures = _values_at(pressure_members, idx)

        precip_prob = (
            round(100.0 * sum(1 for p in precips if p >= 0.1) / len(precips), 1)
            if precips
            else None
        )

        steps.append(
            EnsembleStep(
                time=timestamp,
                temperature_mean_c=round(mean(temps), 2) if temps else None,
                temperature_p10_c=_quantile(temps, 0.10),
                temperature_p50_c=_quantile(temps, 0.50),
                temperature_p90_c=_quantile(temps, 0.90),
                temperature_spread_c=_std_dev(temps),
                precipitation_mean_mm=round(mean(precips), 2) if precips else None,
                precipitation_prob_pct=precip_prob,
                wind_speed_mean_kmh=round(mean(winds), 1) if winds else None,
                wind_speed_p90_kmh=_quantile(winds, 0.90),
                pressure_msl_mean_hpa=round(mean(pressures), 1) if pressures else None,
            )
        )

    alerts = derive_atmospheric_alerts(steps)
    first = steps[0] if steps else None
    temps_all = [s.temperature_mean_c for s in steps if s.temperature_mean_c is not None]
    precips_all = [s.precipitation_mean_mm for s in steps if s.precipitation_mean_mm is not None]
    spreads_all = [s.temperature_spread_c for s in steps if s.temperature_spread_c is not None]

    summary: dict[str, float | str | None] = {
        "current_temp_c": first.temperature_mean_c if first else None,
        "current_wind_kmh": first.wind_speed_mean_kmh if first else None,
        "current_pressure_hpa": first.pressure_msl_mean_hpa if first else None,
        "min_temp_c": min(temps_all) if temps_all else None,
        "max_temp_c": max(temps_all) if temps_all else None,
        "total_precip_mm": round(sum(precips_all), 1) if precips_all else None,
        "avg_spread_c": round(mean(spreads_all), 2) if spreads_all else None,
    }

    return WeatherNextForecastResponse(
        latitude=float(raw.get("latitude", 0.0)),
        longitude=float(raw.get("longitude", 0.0)),
        elevation=raw.get("elevation"),
        timezone=str(raw.get("timezone", "UTC")),
        member_count=member_count,
        cached=cached,
        summary=summary,
        alerts=alerts,
        steps=steps,
    )


def derive_atmospheric_alerts(steps: list[EnsembleStep]) -> list[AtmosphericAlert]:
    """Generate operational advisories from ensemble spread, wind gusts, and heavy rain."""
    alerts: list[AtmosphericAlert] = []
    if not steps:
        return alerts

    max_wind_step = max(
        (s for s in steps if s.wind_speed_p90_kmh is not None),
        key=lambda s: s.wind_speed_p90_kmh or 0.0,
        default=None,
    )
    if max_wind_step and (max_wind_step.wind_speed_p90_kmh or 0.0) >= 55.0:
        alerts.append(
            AtmosphericAlert(
                severity="warning",
                title="High Ensemble Wind Potential",
                detail=(
                    f"90th-percentile 10m wind reaches {max_wind_step.wind_speed_p90_kmh} km/h "
                    "in WeatherNext 2 ensemble trajectories."
                ),
                valid_time=max_wind_step.time,
            )
        )

    max_precip_step = max(
        (s for s in steps if s.precipitation_mean_mm is not None),
        key=lambda s: s.precipitation_mean_mm or 0.0,
        default=None,
    )
    if max_precip_step and (max_precip_step.precipitation_mean_mm or 0.0) >= 10.0:
        alerts.append(
            AtmosphericAlert(
                severity="advisory",
                title="Significant 6h Precipitation Signal",
                detail=(
                    f"Ensemble mean precipitation peaks at {max_precip_step.precipitation_mean_mm} mm "
                    f"({max_precip_step.precipitation_prob_pct or 0}% member consensus)."
                ),
                valid_time=max_precip_step.time,
            )
        )

    max_spread_step = max(
        (s for s in steps if s.temperature_spread_c is not None),
        key=lambda s: s.temperature_spread_c or 0.0,
        default=None,
    )
    if max_spread_step and (max_spread_step.temperature_spread_c or 0.0) >= 3.0:
        alerts.append(
            AtmosphericAlert(
                severity="info",
                title="Elevated Regime Uncertainty",
                detail=(
                    f"Ensemble temperature spread widens to ±{max_spread_step.temperature_spread_c}°C, "
                    "indicating diverging synoptic trajectories."
                ),
                valid_time=max_spread_step.time,
            )
        )

    if not alerts:
        alerts.append(
            AtmosphericAlert(
                severity="info",
                title="High Model Confidence",
                detail="WeatherNext 2 ensemble spread remains tight with no extreme surface triggers.",
                valid_time=steps[0].time,
            )
        )

    return alerts


def _mae(pairs: list[tuple[float | None, float | None]]) -> float | None:
    diffs = [abs(a - b) for a, b in pairs if a is not None and b is not None]
    return round(mean(diffs), 2) if diffs else None


def build_model_comparison(
    ensemble_forecast: WeatherNextForecastResponse,
    nwp_raw: dict[str, Any],
    days: int,
    cached: bool = False,
) -> ModelComparisonResponse:
    """Align WeatherNext 2 ensemble mean with ECMWF AIFS, ECMWF IFS, and NOAA GFS."""
    nwp_hourly = nwp_raw.get("hourly", {})
    nwp_times: list[str] = nwp_hourly.get("time", [])
    nwp_index = {ts: idx for idx, ts in enumerate(nwp_times)}

    def _pick(key_prefix: str, model_suffix: str, idx: int) -> float | None:
        arr = nwp_hourly.get(f"{key_prefix}_{model_suffix}")
        if isinstance(arr, list) and idx < len(arr) and arr[idx] is not None:
            return round(float(arr[idx]), 2)
        return None

    series: list[ModelSeriesPoint] = []
    for step in ensemble_forecast.steps:
        idx = nwp_index.get(step.time)
        if idx is None:
            continue
        series.append(
            ModelSeriesPoint(
                time=step.time,
                weathernext2_c=step.temperature_mean_c,
                ecmwf_aifs_c=_pick("temperature_2m", "ecmwf_aifs025", idx),
                ecmwf_ifs_c=_pick("temperature_2m", "ecmwf_ifs025", idx),
                noaa_gfs_c=_pick("temperature_2m", "gfs_global", idx),
                weathernext2_precip_mm=step.precipitation_mean_mm,
                ecmwf_ifs_precip_mm=_pick("precipitation", "ecmwf_ifs025", idx),
                gfs_precip_mm=_pick("precipitation", "gfs_global", idx),
            )
        )

    ai_vs_ifs = _mae([(p.weathernext2_c, p.ecmwf_ifs_c) for p in series])
    ai_vs_gfs = _mae([(p.weathernext2_c, p.noaa_gfs_c) for p in series])
    ai_vs_aifs = _mae([(p.weathernext2_c, p.ecmwf_aifs_c) for p in series])

    spreads: list[float] = []
    for point in series:
        vals = [
            v
            for v in (point.weathernext2_c, point.ecmwf_aifs_c, point.ecmwf_ifs_c, point.noaa_gfs_c)
            if v is not None
        ]
        if len(vals) >= 2:
            spreads.append(max(vals) - min(vals))

    max_spread = round(max(spreads), 2) if spreads else None
    mean_mae_parts = [v for v in (ai_vs_ifs, ai_vs_gfs) if v is not None]
    agreement = (
        round(max(0.0, min(100.0, 100.0 - (mean(mean_mae_parts) * 12.0))), 1)
        if mean_mae_parts
        else None
    )

    return ModelComparisonResponse(
        latitude=ensemble_forecast.latitude,
        longitude=ensemble_forecast.longitude,
        days=days,
        cached=cached,
        metrics=ModelComparisonMetrics(
            ai_vs_ifs_mae_c=ai_vs_ifs,
            ai_vs_gfs_mae_c=ai_vs_gfs,
            ai_vs_aifs_mae_c=ai_vs_aifs,
            max_intermodel_spread_c=max_spread,
            agreement_score_pct=agreement,
        ),
        series=series,
    )
