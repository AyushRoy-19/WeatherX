"""Model registry and atmospheric grid specifications for DeepMind WeatherNext."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Literal


@dataclass(frozen=True)
class ModelSpec:
    """Metadata and grid configuration for a DeepMind weather model."""

    id: str
    display_name: str
    family: Literal["WeatherNext 2", "GenCast", "GraphCast"]
    architecture: str
    resolution_deg: float
    step_hours: int
    max_lead_days: int
    ensemble_members: int
    pressure_levels_hpa: tuple[int, ...]
    surface_variables: tuple[str, ...]
    atmospheric_variables: tuple[str, ...]
    source_repo: str
    weights_uri: str
    min_vram_gb: int
    summary: str

    @property
    def grid_shape(self) -> tuple[int, int]:
        """Return (lat_points, lon_points) for the global equirectangular grid."""
        lat_points = int(round(180.0 / self.resolution_deg)) + 1
        lon_points = int(round(360.0 / self.resolution_deg))
        return (lat_points, lon_points)


ERA5_13_PRESSURE_LEVELS: tuple[int, ...] = (
    50,
    100,
    150,
    200,
    250,
    300,
    400,
    500,
    600,
    700,
    850,
    925,
    1000,
)

CORE_SURFACE_VARS: tuple[str, ...] = (
    "2m_temperature",
    "10m_u_component_of_wind",
    "10m_v_component_of_wind",
    "mean_sea_level_pressure",
    "total_precipitation_6hr",
)

CORE_ATMOS_VARS: tuple[str, ...] = (
    "temperature",
    "u_component_of_wind",
    "v_component_of_wind",
    "vertical_velocity",
    "geopotential",
    "specific_humidity",
)

MODEL_REGISTRY: dict[str, ModelSpec] = {
    "weathernext_2": ModelSpec(
        id="weathernext_2",
        display_name="WeatherNext 2",
        family="WeatherNext 2",
        architecture="Functional Generative Network (FGN)",
        resolution_deg=0.25,
        step_hours=6,
        max_lead_days=15,
        ensemble_members=64,
        pressure_levels_hpa=ERA5_13_PRESSURE_LEVELS,
        surface_variables=CORE_SURFACE_VARS,
        atmospheric_variables=CORE_ATMOS_VARS,
        source_repo="https://github.com/google-deepmind/weathernext",
        weights_uri="gs://dm_graphcast/weathernext_2",
        min_vram_gb=40,
        summary=(
            "64-member probabilistic global ensemble with single-step FGN sampling "
            "for joint medium-range forecasts and cyclone track prediction."
        ),
    ),
    "weathernext_2_mini": ModelSpec(
        id="weathernext_2_mini",
        display_name="WeatherNext 2 Mini",
        family="WeatherNext 2",
        architecture="Functional Generative Network (Lightweight)",
        resolution_deg=1.0,
        step_hours=6,
        max_lead_days=10,
        ensemble_members=16,
        pressure_levels_hpa=ERA5_13_PRESSURE_LEVELS,
        surface_variables=CORE_SURFACE_VARS,
        atmospheric_variables=CORE_ATMOS_VARS,
        source_repo="https://github.com/google-deepmind/weathernext",
        weights_uri="hf://weathernext-community/weathernext-2-mini",
        min_vram_gb=12,
        summary=(
            "1-degree lightweight WeatherNext configuration designed for "
            "Colab T4/TPU-v5e experimentation and local atmospheric pipelines."
        ),
    ),
    "gencast_025": ModelSpec(
        id="gencast_025",
        display_name="GenCast 0.25°",
        family="GenCast",
        architecture="Spherical Diffusion Ensemble Model",
        resolution_deg=0.25,
        step_hours=12,
        max_lead_days=15,
        ensemble_members=50,
        pressure_levels_hpa=ERA5_13_PRESSURE_LEVELS,
        surface_variables=CORE_SURFACE_VARS,
        atmospheric_variables=CORE_ATMOS_VARS,
        source_repo="https://github.com/google-deepmind/weathernext",
        weights_uri="gs://dm_graphcast/gencast",
        min_vram_gb=40,
        summary=(
            "Diffusion-based probabilistic global model generating physically coherent "
            "ensemble trajectories at 12-hour steps."
        ),
    ),
    "graphcast_025": ModelSpec(
        id="graphcast_025",
        display_name="GraphCast 0.25°",
        family="GraphCast",
        architecture="Multi-Mesh Graph Neural Network (GNN)",
        resolution_deg=0.25,
        step_hours=6,
        max_lead_days=10,
        ensemble_members=1,
        pressure_levels_hpa=ERA5_13_PRESSURE_LEVELS,
        surface_variables=CORE_SURFACE_VARS,
        atmospheric_variables=CORE_ATMOS_VARS,
        source_repo="https://github.com/google-deepmind/weathernext",
        weights_uri="gs://dm_graphcast/graphcast",
        min_vram_gb=24,
        summary=(
            "Deterministic icosahedral multi-mesh GNN producing 10-day global "
            "weather rollouts in under 60 seconds on Cloud TPU."
        ),
    ),
}


def get_model_spec(model_id: str) -> ModelSpec:
    """Look up a registered DeepMind weather model by ID."""
    if model_id not in MODEL_REGISTRY:
        valid = ", ".join(sorted(MODEL_REGISTRY))
        raise KeyError(f"Unknown model '{model_id}'. Available models: {valid}")
    return MODEL_REGISTRY[model_id]
