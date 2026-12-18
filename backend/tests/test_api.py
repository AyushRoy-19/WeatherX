"""FastAPI endpoint tests with mocked Open-Meteo upstream client."""

from __future__ import annotations

from fastapi.testclient import TestClient

from app.main import app
from app.routers import forecast as forecast_router


class _MockOpenMeteoClient:
    async def fetch_weathernext_ensemble(self, latitude: float, longitude: float, forecast_days: int = 10) -> dict:
        return {
            "latitude": latitude,
            "longitude": longitude,
            "elevation": 42.0,
            "timezone": "UTC",
            "hourly": {
                "time": ["2026-12-19T00:00", "2026-12-19T06:00"],
                "temperature_2m_member00": [12.0, 14.0],
                "temperature_2m_member01": [12.4, 14.8],
                "precipitation_member00": [0.0, 0.4],
                "precipitation_member01": [0.0, 0.0],
                "wind_speed_10m_member00": [10.0, 15.0],
                "wind_speed_10m_member01": [12.0, 17.0],
                "pressure_msl_member00": [1016.0, 1015.0],
                "pressure_msl_member01": [1017.0, 1016.0],
            },
        }

    async def fetch_nwp_models(self, latitude: float, longitude: float, forecast_days: int = 7) -> dict:
        return {
            "hourly": {
                "time": ["2026-12-19T00:00", "2026-12-19T06:00"],
                "temperature_2m_ecmwf_aifs025": [12.1, 14.3],
                "temperature_2m_ecmwf_ifs025": [12.5, 14.9],
                "temperature_2m_gfs_global": [11.8, 13.9],
                "precipitation_ecmwf_ifs025": [0.0, 0.3],
                "precipitation_gfs_global": [0.0, 0.2],
            }
        }

    async def geocode(self, query: str, count: int = 6) -> dict:
        return {
            "results": [
                {
                    "name": "Tokyo",
                    "country": "Japan",
                    "admin1": "Tokyo",
                    "latitude": 35.6895,
                    "longitude": 139.6917,
                    "timezone": "Asia/Tokyo",
                    "elevation": 40.0,
                }
            ]
        }


def test_health_and_models_endpoints() -> None:
    client = TestClient(app)
    health = client.get("/health")
    assert health.status_code == 200
    assert health.json()["status"] == "ok"
    assert health.headers.get("x-content-type-options") == "nosniff"
    assert health.headers.get("x-frame-options") == "DENY"

    models = client.get("/api/v1/models")
    assert models.status_code == 200
    ids = {m["id"] for m in models.json()}
    assert {"weathernext_2", "weathernext_2_mini", "gencast_025", "graphcast_025"}.issubset(ids)


def test_forecast_compare_and_geocode(monkeypatch) -> None:
    forecast_router._forecast_cache.clear()
    forecast_router._compare_cache.clear()
    monkeypatch.setattr(forecast_router, "get_open_meteo_client", lambda: _MockOpenMeteoClient())

    client = TestClient(app)

    geo = client.get("/api/v1/geocode", params={"q": "Tokyo"})
    assert geo.status_code == 200
    assert geo.json()["results"][0]["name"] == "Tokyo"

    fc = client.get("/api/v1/forecast", params={"lat": 35.69, "lon": 139.69, "days": 5})
    assert fc.status_code == 200
    payload = fc.json()
    assert payload["member_count"] == 2
    assert len(payload["steps"]) == 2

    cmp = client.get("/api/v1/compare", params={"lat": 35.69, "lon": 139.69, "days": 5})
    assert cmp.status_code == 200
    assert cmp.json()["metrics"]["agreement_score_pct"] > 90.0
