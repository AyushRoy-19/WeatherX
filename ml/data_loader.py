"""Atmospheric initial-condition loader and grid validator for WeatherNext / GraphCast."""

from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
import math
from pathlib import Path
from typing import Any

from ml.config import ModelSpec


@dataclass(frozen=True)
class GridValidationReport:
    """Validation summary for an atmospheric initial-condition grid."""

    valid: bool
    lat_count: int
    lon_count: int
    level_count: int
    missing_variables: tuple[str, ...]
    warnings: tuple[str, ...]


@dataclass
class AtmosphericState:
    """Lightweight container representing two consecutive analysis timesteps (t-6h, t0)."""

    model_id: str
    init_time: datetime
    latitudes: list[float]
    longitudes: list[float]
    pressure_levels_hpa: list[int]
    variables: dict[str, Any]

    def validate(self, spec: ModelSpec) -> GridValidationReport:
        """Verify spatial resolution, pressure levels, and required input variables."""
        expected_lat, expected_lon = spec.grid_shape
        warnings: list[str] = []

        if len(self.latitudes) != expected_lat or len(self.longitudes) != expected_lon:
            warnings.append(
                f"Grid shape ({len(self.latitudes)}, {len(self.longitudes)}) differs from "
                f"model expectation ({expected_lat}, {expected_lon})."
            )

        missing_levels = set(spec.pressure_levels_hpa) - set(self.pressure_levels_hpa)
        if missing_levels:
            warnings.append(f"Missing pressure levels (hPa): {sorted(missing_levels)}")

        required_vars = set(spec.surface_variables) | set(spec.atmospheric_variables)
        missing_vars = tuple(sorted(required_vars - set(self.variables.keys())))

        valid = len(missing_vars) == 0 and len(missing_levels) == 0 and len(self.latitudes) > 0
        return GridValidationReport(
            valid=valid,
            lat_count=len(self.latitudes),
            lon_count=len(self.longitudes),
            level_count=len(self.pressure_levels_hpa),
            missing_variables=missing_vars,
            warnings=tuple(warnings),
        )


def build_equirectangular_grid(resolution_deg: float) -> tuple[list[float], list[float]]:
    """Generate latitude [-90, 90] and longitude [0, 360) coordinate axes."""
    if resolution_deg <= 0 or resolution_deg > 10:
        raise ValueError(f"resolution_deg must be in (0, 10], got {resolution_deg}")

    lat_steps = int(round(180.0 / resolution_deg)) + 1
    lon_steps = int(round(360.0 / resolution_deg))
    latitudes = [round(-90.0 + i * resolution_deg, 4) for i in range(lat_steps)]
    longitudes = [round(j * resolution_deg, 4) for j in range(lon_steps)]
    return latitudes, longitudes


def create_synthetic_initial_state(
    spec: ModelSpec,
    init_time: datetime | None = None,
) -> AtmosphericState:
    """Create a physically plausible synthetic ERA5-like state for dry-run pipeline tests."""
    ts = init_time or datetime.now(timezone.utc).replace(minute=0, second=0, microsecond=0)
    latitudes, longitudes = build_equirectangular_grid(spec.resolution_deg)

    # Lightweight summary profiles per variable (avoids multi-GB allocations in dry runs)
    lat_profile = [288.15 + 14.0 * math.cos(math.radians(lat)) for lat in latitudes]
    variables: dict[str, Any] = {}

    for var in spec.surface_variables:
        variables[var] = {
            "dims": ("time", "lat", "lon"),
            "timesteps": [
                (ts - timedelta(hours=spec.step_hours)).isoformat(),
                ts.isoformat(),
            ],
            "sample_mean": round(sum(lat_profile) / len(lat_profile), 2)
            if var == "2m_temperature"
            else 0.0,
        }

    for var in spec.atmospheric_variables:
        variables[var] = {
            "dims": ("time", "level", "lat", "lon"),
            "levels": list(spec.pressure_levels_hpa),
            "sample_mean": 0.0,
        }

    return AtmosphericState(
        model_id=spec.id,
        init_time=ts,
        latitudes=latitudes,
        longitudes=longitudes,
        pressure_levels_hpa=list(spec.pressure_levels_hpa),
        variables=variables,
    )


def load_netcdf_initial_state(path: str | Path, spec: ModelSpec) -> AtmosphericState:
    """Load an ERA5 or NOAA GFS NetCDF file via xarray and wrap it as AtmosphericState."""
    try:
        import xarray as xr  # type: ignore[import-not-found]
    except ImportError as exc:
        raise RuntimeError(
            "xarray and netCDF4 are required to load NetCDF files. "
            "Install them with: pip install -r ml/requirements.txt"
        ) from exc

    dataset_path = Path(path)
    if not dataset_path.exists():
        raise FileNotFoundError(f"Initial condition file not found: {dataset_path}")

    ds = xr.open_dataset(dataset_path)
    lat_coord = "lat" if "lat" in ds.coords else "latitude"
    lon_coord = "lon" if "lon" in ds.coords else "longitude"
    level_coord = "level" if "level" in ds.coords else "isobaricInhPa"

    latitudes = [float(v) for v in ds.coords[lat_coord].values]
    longitudes = [float(v) for v in ds.coords[lon_coord].values]
    levels = [int(v) for v in ds.coords[level_coord].values] if level_coord in ds.coords else []

    variables = {name: ds[name] for name in ds.data_vars}
    return AtmosphericState(
        model_id=spec.id,
        init_time=datetime.now(timezone.utc),
        latitudes=latitudes,
        longitudes=longitudes,
        pressure_levels_hpa=levels,
        variables=variables,
    )
