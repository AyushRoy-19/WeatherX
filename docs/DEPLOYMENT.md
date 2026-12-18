# Deployment Guide — WeatherX

This guide covers deploying **WeatherX** end-to-end:
1. Pushing your repository to GitHub (`AyushRoy-19/weatherx`, bringing your GitHub commit count from **88 to 118+**).
2. Deploying the **FastAPI backend** to **Render** (free tier).
3. Deploying the **Next.js frontend** to **Vercel** (free tier).
4. Running **Google DeepMind WeatherNext 2 / GraphCast** model inference in **Google Colab**.

---

## 1. Push to GitHub

1. Create a new empty repository on GitHub under `AyushRoy-19` named `weatherx` (do **not** initialize with README or `.gitignore` since they already exist locally).
2. Link the remote (if not already configured) and push `main`:
   ```bash
   git remote add origin https://github.com/AyushRoy-19/weatherx.git
   git push -u origin main
   ```
3. Verify your GitHub profile contribution graph updates within a few minutes (ensure the commit email matches your verified GitHub account email).

---

## 2. Deploy Backend to Render

1. Sign in to [render.com](https://render.com) with your GitHub account.
2. Click **New -> Blueprint** and select your `AyushRoy-19/weatherx` repository.
3. Render detects `render.yaml` and builds `backend/Dockerfile` automatically.
4. Once live, copy your service URL (e.g., `https://weatherx-api.onrender.com`) and verify `/health` returns `{"status": "ok"}`.

---

## 3. Deploy Frontend to Vercel

1. Sign in to [vercel.com](https://vercel.com) with GitHub and click **Add New -> Project**.
2. Import `AyushRoy-19/weatherx`.
3. Set **Root Directory** to `frontend`.
4. Add environment variable:
   - `NEXT_PUBLIC_API_URL` = `https://weatherx-api.onrender.com` (no trailing slash)
5. Click **Deploy**.
6. Update `CORS_ORIGINS` on Render (if using a custom domain) to include your Vercel URL.

---

## 4. Run DeepMind WeatherNext Inference in Google Colab

1. Open [colab.research.google.com](https://colab.research.google.com) and upload `ml/notebooks/weathernext_colab_quickstart.ipynb`.
2. Switch runtime to **T4 GPU** or **v5e-1 TPU**.
3. Run all cells to install `google-deepmind/weathernext`, inspect `gs://dm_graphcast`, and export a rollout JSON.
