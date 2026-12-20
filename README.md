# WeatherX — DeepMind AI Weather Forecasting Platform

An end-to-end weather forecasting application powered by **Google DeepMind's WeatherNext / GraphCast / GenCast** ecosystem, featuring live 64-member AI ensemble forecasts, physics-vs-AI model benchmarking (WeatherNext 2 vs. ECMWF AIFS vs. ECMWF IFS vs. NOAA GFS), and a ready-to-run Python + Colab inference pipeline.

## Architecture

```
weatherx/
├── ml/                  # DeepMind WeatherNext / GraphCast Python & Colab inference pipeline
│   ├── config.py        # Model registry (WeatherNext 2, GenCast, GraphCast) & grid specs
│   ├── data_loader.py   # ERA5 / GFS NetCDF grid loader & atmospheric variable validator
│   ├── inference.py     # google-deepmind/weathernext + HuggingFace runner & exporter
│   └── notebooks/       # Google Colab quickstart notebook (WeatherNext 2 Mini on T4/TPU)
├── backend/             # FastAPI service (Render / HuggingFace / Docker ready)
│   ├── app/
│   │   ├── main.py      # FastAPI entry, CORS, healthcheck
│   │   ├── schemas.py   # Pydantic v2 forecast & ensemble schemas
│   │   ├── routers/     # /api/v1/forecast, /compare, /geocode, /models
│   │   └── services/    # Open-Meteo WeatherNext client, TTL cache, divergence analytics
│   └── tests/           # Pytest suite
├── frontend/            # Next.js App Router dashboard (Vercel ready)
│   └── src/             # Interactive ensemble uncertainty bands, model comparison, Inference Lab
└── docs/                # Deployment and architecture documentation
```

## Quick Start

### 1. Backend (FastAPI)

```bash
cd backend
python -m venv .venv
source .venv/bin/activate  # Windows: .venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

### 2. Frontend (Next.js)

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:3000`.

### 3. DeepMind Model Inference (Colab or GPU VM)

See [`ml/notebooks/weathernext_colab_quickstart.ipynb`](ml/notebooks/weathernext_colab_quickstart.ipynb) or run:

```bash
python -m ml.inference --model weathernext_2_mini --dry-run
```

## Deployment

- **Frontend:** Vercel (`frontend/` root directory, set `NEXT_PUBLIC_API_URL`)
- **Backend:** Render / HuggingFace Spaces Docker (`backend/Dockerfile` or `render.yaml`)
- **Documentation:** See [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) for full step-by-step instructions.

## Data & Model Attribution

- **Models:** [Google DeepMind WeatherNext](https://github.com/google-deepmind/weathernext) (GraphCast, GenCast, WeatherNext 2)
- **Live Forecast Feeds:** [Open-Meteo Ensemble & Forecast APIs](https://open-meteo.com/) (non-commercial free tier)
.
.
.
## License & Usage
Copyright © 2026 [Your Name]. All rights reserved.

You are welcome to take inspiration from the concepts and ideas in this project, but copying, modifying, or redistributing the source code is not permitted without explicit permission.

