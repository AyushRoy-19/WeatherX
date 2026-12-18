# Architecture — WeatherNext Studio

## System Overview

WeatherNext Studio bridges Google DeepMind's open-source atmospheric AI ecosystem (`google-deepmind/weathernext`) with live operational forecasting feeds so anyone can inspect probabilistic AI weather forecasts without provisioning a TPU pod.

### 1. ML Pipeline (`ml/`)
- **Registry (`ml/config.py`)**: Specifications for `WeatherNext 2` (FGN, 64 members, 0.25°), `WeatherNext 2 Mini` (1.0°, 16 members), `GenCast 0.25°` (spherical diffusion), and `GraphCast 0.25°` (multi-mesh GNN).
- **Grid Loader (`ml/data_loader.py`)**: Validates 13 ERA5 pressure levels (50–1000 hPa), surface variables, and global equirectangular coordinates.
- **Runner (`ml/inference.py`)**: Runs dry-run validation locally or dispatches to JAX/WeatherNext when executed on Colab GPUs/TPUs (`ml/notebooks/weathernext_colab_quickstart.ipynb`).

### 2. Backend API (`backend/`)
- **Open-Meteo Ensemble Client (`backend/app/services/open_meteo.py`)**: Queries `ensemble-api.open-meteo.com/v1/ensemble` (`models=google_weathernext2_ensemble`) and `api.open-meteo.com/v1/forecast` (`ecmwf_aifs025,ecmwf_ifs025,gfs_global`).
- **Analytics Engine (`backend/app/services/analytics.py`)**: Computes ensemble mean, P10/P50/P90 quantiles, standard deviation spread, precipitation probability across 64 members, operational alerts, and AI-vs-physics MAE divergence.
- **TTL Cache (`backend/app/services/cache.py`)**: 15-minute in-memory cache reducing upstream latency.

### 3. Frontend (`frontend/`)
- Built with Next.js 15 App Router, React 19, and Tailwind CSS v4.
- Custom SVG charts render the 64-member P10–P90 uncertainty envelope and multi-model temperature trajectories with interactive crosshair scrubbing.
