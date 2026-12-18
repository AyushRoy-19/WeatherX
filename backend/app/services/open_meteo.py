"""Async Open-Meteo client for DeepMind WeatherNext 2 ensemble and NWP comparisons."""

from __future__ import annotations

import re
from typing import Any

import httpx

from app.config import Settings

_MEMBER_PATTERN = re.compile(r"^(?P<var>.+?)_member\d+$")


def extract_member_series(hourly: dict[str, Any], variable: str) -> list[list[float | None]]:
    """Extract all ensemble member series for a given variable from an Open-Meteo hourly dict."""
    member_keys = sorted(
        key
        for key in hourly
        if (match := _MEMBER_PATTERN.match(key)) and match.group("var") == variable
    )
    if not member_keys and variable in hourly and isinstance(hourly[variable], list):
        member_keys = [variable]

    return [hourly[key] for key in member_keys if isinstance(hourly.get(key), list)]


class OpenMeteoClient:
    """Thin async HTTP client wrapping Open-Meteo ensemble, forecast, and geocoding APIs."""

    def __init__(self, settings: Settings, client: httpx.AsyncClient | None = None) -> None:
        self._settings = settings
        self._external_client = client

    async def _get_json(self, url: str, params: dict[str, Any]) -> dict[str, Any]:
        if self._external_client is not None:
            response = await self._external_client.get(url, params=params)
            response.raise_for_status()
            return response.json()

        async with httpx.AsyncClient(timeout=self._settings.http_timeout_seconds) as client:
            response = await client.get(url, params=params)
            response.raise_for_status()
            return response.json()

    async def fetch_weathernext_ensemble(
        self,
        latitude: float,
        longitude: float,
        forecast_days: int = 10,
    ) -> dict[str, Any]:
        """Fetch Google WeatherNext 2 ensemble forecast from Open-Meteo."""
        params = {
            "latitude": latitude,
            "longitude": longitude,
            "hourly": "temperature_2m,precipitation,wind_speed_10m,pressure_msl",
            "models": "google_weathernext2_ensemble",
            "forecast_days": forecast_days,
            "timezone": "auto",
        }
        return await self._get_json(self._settings.open_meteo_ensemble_url, params)

    async def fetch_nwp_models(
        self,
        latitude: float,
        longitude: float,
        forecast_days: int = 7,
    ) -> dict[str, Any]:
        """Fetch ECMWF AIFS (AI), ECMWF IFS (Physics), and NOAA GFS (Physics) forecasts."""
        params = {
            "latitude": latitude,
            "longitude": longitude,
            "hourly": "temperature_2m,precipitation,wind_speed_10m",
            "models": "ecmwf_aifs025,ecmwf_ifs025,gfs_global",
            "forecast_days": forecast_days,
            "timezone": "auto",
        }
        return await self._get_json(self._settings.open_meteo_forecast_url, params)

    async def geocode(self, query: str, count: int = 6) -> dict[str, Any]:
        """Search global locations via Open-Meteo Geocoding API."""
        params = {
            "name": query,
            "count": count,
            "language": "en",
            "format": "json",
        }
        return await self._get_json(self._settings.open_meteo_geocoding_url, params)
