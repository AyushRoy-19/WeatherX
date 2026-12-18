"""API routes for DeepMind WeatherNext forecasts, model comparisons, and geocoding."""

from __future__ import annotations

import logging
import sys
from pathlib import Path

from fastapi import APIRouter, HTTPException, Query
import httpx

logger = logging.getLogger(__name__)

from app.config import get_settings
from app.schemas import (
    DeepMindModelInfo,
    GeocodeResponse,
    LocationMatch,
    ModelComparisonResponse,
    WeatherNextForecastResponse,
)
from app.services.analytics import build_ensemble_forecast, build_model_comparison
from app.services.cache import TTLCache
from app.services.open_meteo import OpenMeteoClient

# Allow importing shared ML registry when running from backend/ or repo root
_REPO_ROOT = Path(__file__).resolve().parents[3]
if str(_REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(_REPO_ROOT))

from ml.config import MODEL_REGISTRY  # noqa: E402

router = APIRouter(prefix="/api/v1", tags=["forecast"])

_settings = get_settings()
_forecast_cache: TTLCache[WeatherNextForecastResponse] = TTLCache(
    ttl_seconds=_settings.cache_ttl_seconds
)
_compare_cache: TTLCache[ModelComparisonResponse] = TTLCache(
    ttl_seconds=_settings.cache_ttl_seconds
)


def get_open_meteo_client() -> OpenMeteoClient:
    return OpenMeteoClient(get_settings())


@router.get("/models", response_model=list[DeepMindModelInfo])
async def list_deepmind_models() -> list[DeepMindModelInfo]:
    """Return metadata for registered DeepMind WeatherNext / GraphCast models."""
    return [
        DeepMindModelInfo(
            id=spec.id,
            display_name=spec.display_name,
            family=spec.family,
            architecture=spec.architecture,
            resolution_deg=spec.resolution_deg,
            step_hours=spec.step_hours,
            max_lead_days=spec.max_lead_days,
            ensemble_members=spec.ensemble_members,
            min_vram_gb=spec.min_vram_gb,
            source_repo=spec.source_repo,
            weights_uri=spec.weights_uri,
            summary=spec.summary,
        )
        for spec in MODEL_REGISTRY.values()
    ]


@router.get("/geocode", response_model=GeocodeResponse)
async def geocode_city(
    q: str = Query(..., min_length=2, max_length=100, description="City or place name"),
    count: int = Query(6, ge=1, le=12),
) -> GeocodeResponse:
    """Resolve a city name to coordinates via Open-Meteo Geocoding."""
    client = get_open_meteo_client()
    try:
        raw = await client.geocode(q, count=count)
    except httpx.HTTPError as exc:
        logger.warning("Geocoding upstream request failed: %s", exc)
        raise HTTPException(
            status_code=502,
            detail="Location search service is temporarily unavailable.",
        ) from exc

    results = [
        LocationMatch(
            name=item["name"],
            country=item.get("country"),
            admin1=item.get("admin1"),
            latitude=float(item["latitude"]),
            longitude=float(item["longitude"]),
            timezone=item.get("timezone"),
            elevation=item.get("elevation"),
        )
        for item in raw.get("results", [])
    ]
    return GeocodeResponse(query=q, results=results)


@router.get("/forecast", response_model=WeatherNextForecastResponse)
async def get_weathernext_forecast(
    lat: float = Query(..., ge=-90.0, le=90.0),
    lon: float = Query(..., ge=-180.0, le=180.0),
    days: int = Query(10, ge=1, le=15),
) -> WeatherNextForecastResponse:
    """Fetch and aggregate 64-member Google WeatherNext 2 ensemble forecast."""
    cache_key = f"wn2:{lat:.3f}:{lon:.3f}:{days}"
    if (cached := _forecast_cache.get(cache_key)) is not None:
        return cached.model_copy(update={"cached": True})

    client = get_open_meteo_client()
    try:
        raw = await client.fetch_weathernext_ensemble(lat, lon, forecast_days=days)
    except httpx.HTTPError as exc:
        logger.warning("WeatherNext upstream request failed: %s", exc)
        raise HTTPException(
            status_code=502,
            detail="WeatherNext forecast service is temporarily unavailable.",
        ) from exc

    forecast = build_ensemble_forecast(raw, cached=False)
    _forecast_cache.set(cache_key, forecast)
    return forecast


@router.get("/compare", response_model=ModelComparisonResponse)
async def compare_ai_and_physics_models(
    lat: float = Query(..., ge=-90.0, le=90.0),
    lon: float = Query(..., ge=-180.0, le=180.0),
    days: int = Query(7, ge=1, le=10),
) -> ModelComparisonResponse:
    """Compare DeepMind WeatherNext 2 against ECMWF AIFS, ECMWF IFS, and NOAA GFS."""
    cache_key = f"cmp:{lat:.3f}:{lon:.3f}:{days}"
    if (cached := _compare_cache.get(cache_key)) is not None:
        return cached.model_copy(update={"cached": True})

    forecast = await get_weathernext_forecast(lat=lat, lon=lon, days=days)
    client = get_open_meteo_client()
    try:
        nwp_raw = await client.fetch_nwp_models(lat, lon, forecast_days=days)
    except httpx.HTTPError as exc:
        logger.warning("NWP comparison upstream request failed: %s", exc)
        raise HTTPException(
            status_code=502,
            detail="Model comparison service is temporarily unavailable.",
        ) from exc

    comparison = build_model_comparison(forecast, nwp_raw, days=days, cached=False)
    _compare_cache.set(cache_key, comparison)
    return comparison
