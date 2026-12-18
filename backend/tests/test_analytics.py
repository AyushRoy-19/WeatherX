"""Unit tests for ensemble aggregation, alerts, cache, and model divergence."""

from __future__ import annotations

from app.services.analytics import build_ensemble_forecast, build_model_comparison
from app.services.cache import TTLCache


def _sample_ensemble_raw() -> dict:
    return {
        "latitude": 51.5,
        "longitude": -0.12,
        "elevation": 24.0,
        "timezone": "Europe/London",
        "hourly": {
            "time": ["2026-12-19T00:00", "2026-12-19T06:00", "2026-12-19T12:00"],
            "temperature_2m_member00": [6.0, 8.0, 11.0],
            "temperature_2m_member01": [6.5, 9.0, 12.0],
            "temperature_2m_member02": [7.0, 10.0, 13.0],
            "precipitation_member00": [0.0, 12.0, 0.2],
            "precipitation_member01": [0.0, 10.0, 0.0],
            "precipitation_member02": [0.0, 14.0, 0.5],
            "wind_speed_10m_member00": [18.0, 35.0, 22.0],
            "wind_speed_10m_member01": [20.0, 58.0, 24.0],
            "wind_speed_10m_member02": [22.0, 62.0, 26.0],
            "pressure_msl_member00": [1014.0, 1004.0, 1009.0],
            "pressure_msl_member01": [1015.0, 1005.0, 1010.0],
            "pressure_msl_member02": [1013.0, 1003.0, 1008.0],
        },
    }


def test_ensemble_quantiles_and_alerts() -> None:
    forecast = build_ensemble_forecast(_sample_ensemble_raw())
    assert forecast.member_count == 3
    assert len(forecast.steps) == 3
    assert forecast.steps[1].temperature_mean_c == 9.0
    assert forecast.steps[1].precipitation_prob_pct == 100.0
    titles = {a.title for a in forecast.alerts}
    assert "High Ensemble Wind Potential" in titles
    assert "Significant 6h Precipitation Signal" in titles


def test_model_comparison_divergence_metrics() -> None:
    forecast = build_ensemble_forecast(_sample_ensemble_raw())
    nwp_raw = {
        "hourly": {
            "time": ["2026-12-19T00:00", "2026-12-19T06:00", "2026-12-19T12:00"],
            "temperature_2m_ecmwf_aifs025": [6.5, 9.2, 12.1],
            "temperature_2m_ecmwf_ifs025": [7.5, 10.0, 13.0],
            "temperature_2m_gfs_global": [5.5, 8.0, 11.0],
            "precipitation_ecmwf_ifs025": [0.0, 11.0, 0.2],
            "precipitation_gfs_global": [0.0, 9.5, 0.1],
        }
    }
    cmp = build_model_comparison(forecast, nwp_raw, days=1)
    assert len(cmp.series) == 3
    assert cmp.metrics.ai_vs_ifs_mae_c == 1.0
    assert cmp.metrics.ai_vs_gfs_mae_c == 1.0
    assert cmp.metrics.agreement_score_pct is not None
    assert cmp.metrics.agreement_score_pct > 80.0


def test_ttl_cache_store_and_eviction() -> None:
    cache: TTLCache[str] = TTLCache(ttl_seconds=60, max_entries=2)
    cache.set("a", "1")
    cache.set("b", "2")
    assert cache.get("a") == "1"
    cache.set("c", "3")
    assert len(cache._store) == 2
