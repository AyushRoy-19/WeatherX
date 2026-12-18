"""Pydantic v2 request and response schemas for WeatherNext Studio."""

from __future__ import annotations

from pydantic import BaseModel, Field


class LocationMatch(BaseModel):
    """Geocoded location candidate."""

    name: str
    country: str | None = None
    admin1: str | None = None
    latitude: float
    longitude: float
    timezone: str | None = None
    elevation: float | None = None


class GeocodeResponse(BaseModel):
    query: str
    results: list[LocationMatch]


class EnsembleStep(BaseModel):
    """Single forecast timestep aggregated across WeatherNext 2 ensemble members."""

    time: str
    temperature_mean_c: float | None = None
    temperature_p10_c: float | None = None
    temperature_p50_c: float | None = None
    temperature_p90_c: float | None = None
    temperature_spread_c: float | None = None
    precipitation_mean_mm: float | None = None
    precipitation_prob_pct: float | None = None
    wind_speed_mean_kmh: float | None = None
    wind_speed_p90_kmh: float | None = None
    pressure_msl_mean_hpa: float | None = None


class AtmosphericAlert(BaseModel):
    """Derived operational weather signal or high-spread warning."""

    severity: str = Field(..., pattern="^(info|advisory|warning)$")
    title: str
    detail: str
    valid_time: str | None = None


class WeatherNextForecastResponse(BaseModel):
    """Full WeatherNext 2 probabilistic forecast payload."""

    latitude: float
    longitude: float
    elevation: float | None = None
    timezone: str
    model: str = "google_weathernext2_ensemble"
    member_count: int
    step_hours: int = 6
    cached: bool = False
    summary: dict[str, float | str | None]
    alerts: list[AtmosphericAlert]
    steps: list[EnsembleStep]


class ModelSeriesPoint(BaseModel):
    """Aligned timestamp point comparing AI and physics models."""

    time: str
    weathernext2_c: float | None = None
    ecmwf_aifs_c: float | None = None
    ecmwf_ifs_c: float | None = None
    noaa_gfs_c: float | None = None
    weathernext2_precip_mm: float | None = None
    ecmwf_ifs_precip_mm: float | None = None
    gfs_precip_mm: float | None = None


class ModelComparisonMetrics(BaseModel):
    """Quantitative divergence metrics between DeepMind WeatherNext and physics NWP."""

    ai_vs_ifs_mae_c: float | None = None
    ai_vs_gfs_mae_c: float | None = None
    ai_vs_aifs_mae_c: float | None = None
    max_intermodel_spread_c: float | None = None
    agreement_score_pct: float | None = None


class ModelComparisonResponse(BaseModel):
    """Side-by-side AI vs Physics model comparison response."""

    latitude: float
    longitude: float
    days: int
    cached: bool = False
    metrics: ModelComparisonMetrics
    series: list[ModelSeriesPoint]


class DeepMindModelInfo(BaseModel):
    """Public metadata for DeepMind WeatherNext / GraphCast architectures."""

    id: str
    display_name: str
    family: str
    architecture: str
    resolution_deg: float
    step_hours: int
    max_lead_days: int
    ensemble_members: int
    min_vram_gb: int
    source_repo: str
    weights_uri: str
    summary: str
