"use client";

import { AlertTriangle, CloudLightning, RefreshCw, Sparkles } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { ComparisonChart } from "@/components/ComparisonChart";
import { EnsembleChart } from "@/components/EnsembleChart";
import { HologramGlobe } from "@/components/HologramGlobe";
import { InferenceLab } from "@/components/InferenceLab";
import { LocationSearch } from "@/components/LocationSearch";
import { TelemetryGrid } from "@/components/TelemetryGrid";
import {
  PRESET_STATIONS,
  fetchComparison,
  fetchForecast,
  fetchModels,
} from "@/lib/api";
import type {
  DeepMindModelInfo,
  LocationMatch,
  ModelComparisonResponse,
  WeatherNextForecastResponse,
} from "@/lib/types";

type ActiveTab = "forecast" | "comparison" | "lab";

export default function HomePage() {
  const [location, setLocation] = useState<LocationMatch>(PRESET_STATIONS[0]);
  const [unit, setUnit] = useState<"C" | "F">("C");
  const [days, setDays] = useState<number>(10);
  const [tab, setTab] = useState<ActiveTab>("forecast");

  const [forecast, setForecast] = useState<WeatherNextForecastResponse | null>(null);
  const [comparison, setComparison] = useState<ModelComparisonResponse | null>(null);
  const [models, setModels] = useState<DeepMindModelInfo[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const loadStationData = useCallback(async (loc: LocationMatch, horizonDays: number) => {
    setLoading(true);
    setError(null);
    try {
      const [fc, cmp] = await Promise.all([
        fetchForecast(loc.latitude, loc.longitude, horizonDays),
        fetchComparison(loc.latitude, loc.longitude, Math.min(horizonDays, 7)),
      ]);
      setForecast(fc);
      setComparison(cmp);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to reach WeatherNext backend API. Verify the FastAPI server is running.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadStationData(location, days);
  }, [location, days, loadStationData]);

  useEffect(() => {
    fetchModels()
      .then(setModels)
      .catch(() => setModels([]));
  }, []);

  return (
    <div className="min-h-screen bg-[#060A10] text-slate-100">
      <header className="border-b border-slate-800/80 bg-[#080D15]/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-5 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-sky-400/40 bg-sky-500/15 text-sky-300">
              <CloudLightning className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-semibold tracking-tight text-slate-100">
                  WeatherNext Studio
                </h1>
                <span className="rounded-md border border-sky-500/30 bg-sky-500/10 px-2 py-0.5 font-mono text-[11px] text-sky-300">
                  DeepMind AI
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Probabilistic 64-member weather forecasting &amp; physics NWP benchmark
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: "forecast", label: "Ensemble Forecast" },
                { id: "comparison", label: "AI vs Physics NWP" },
                { id: "lab", label: "DeepMind Model Lab" },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`rounded-lg px-3.5 py-2 text-xs font-medium transition-colors ${
                  tab === item.id
                    ? "bg-sky-500 text-slate-950"
                    : "border border-slate-800 bg-slate-900/80 text-slate-300 hover:border-slate-700 hover:text-slate-100"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
        <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="holo-panel flex flex-col justify-between p-4 sm:p-5 lg:col-span-8">
            <div>
              <div className="mb-3 flex items-center justify-between font-mono text-[11px] uppercase tracking-wider text-slate-400">
                <span>Atmospheric Station Control</span>
                <span className="text-sky-300">google_weathernext2_ensemble</span>
              </div>
              <LocationSearch
                selected={location}
                unit={unit}
                onSelect={setLocation}
                onToggleUnit={setUnit}
              />
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-sky-500/15 pt-3.5">
              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-300">
                <span className="text-sm font-semibold text-slate-100">
                  {location.name}
                  {location.country ? `, ${location.country}` : ""}
                </span>
                <span className="font-mono text-slate-400">
                  {location.latitude.toFixed(2)}°, {location.longitude.toFixed(2)}°
                </span>
                {forecast?.timezone && (
                  <span className="rounded border border-slate-800 bg-slate-900/90 px-2 py-0.5 font-mono text-[11px] text-slate-400">
                    {forecast.timezone}
                  </span>
                )}
                {forecast?.cached && (
                  <span className="rounded border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-[11px] text-emerald-300">
                    cached
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                <label htmlFor="horizon-select" className="font-mono text-xs text-slate-400">
                  HORIZON
                </label>
                <select
                  id="horizon-select"
                  value={days}
                  onChange={(e) => setDays(Number(e.target.value))}
                  className="rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1 font-mono text-xs text-slate-200 focus:border-sky-400 focus:outline-none"
                >
                  <option value={5}>5 days</option>
                  <option value={10}>10 days</option>
                  <option value={15}>15 days</option>
                </select>
                <button
                  type="button"
                  onClick={() => void loadStationData(location, days)}
                  disabled={loading}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-sky-500/25 bg-slate-900 px-2.5 py-1 text-xs text-slate-200 transition-colors hover:border-sky-400/60 hover:text-sky-200 disabled:opacity-50"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
                  Refresh
                </button>
              </div>
            </div>
          </div>

          <div className="lg:col-span-4">
            <HologramGlobe
              location={location}
              memberCount={forecast?.member_count ?? 64}
              spreadC={forecast?.summary.avg_spread_c}
            />
          </div>
        </section>

        {error && (
          <div className="flex items-start gap-3 rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm text-amber-200">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
            <div>
              <p className="font-medium">Forecast request failed</p>
              <p className="mt-0.5 text-xs text-amber-200/80">{error}</p>
            </div>
          </div>
        )}

        {loading && !forecast ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {[1, 2, 3].map((idx) => (
              <div key={idx} className="panel-card h-28 animate-pulse bg-slate-900/50" />
            ))}
          </div>
        ) : (
          <>
            {forecast && <TelemetryGrid forecast={forecast} unit={unit} />}

            {tab === "forecast" && forecast && (
              <div className="space-y-4">
                <EnsembleChart
                  steps={forecast.steps}
                  memberCount={forecast.member_count}
                  unit={unit}
                />

                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  {forecast.alerts.map((alert, idx) => (
                    <div
                      key={`${alert.title}-${idx}`}
                      className="panel-card flex items-start gap-3 p-4"
                    >
                      <Sparkles
                        className={`mt-0.5 h-4 w-4 shrink-0 ${
                          alert.severity === "warning"
                            ? "text-amber-400"
                            : alert.severity === "advisory"
                              ? "text-sky-400"
                              : "text-emerald-400"
                        }`}
                      />
                      <div>
                        <h3 className="text-sm font-semibold text-slate-100">{alert.title}</h3>
                        <p className="mt-0.5 text-xs text-slate-400">{alert.detail}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {tab === "comparison" && comparison && (
              <ComparisonChart comparison={comparison} unit={unit} />
            )}

            {tab === "lab" && <InferenceLab models={models} />}
          </>
        )}
      </main>
    </div>
  );
}
