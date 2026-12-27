"use client";

import { AlertTriangle, HelpCircle, RefreshCw } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { ComparisonChart } from "@/components/ComparisonChart";
import { EnsembleChart } from "@/components/EnsembleChart";
import { HologramGlobe } from "@/components/HologramGlobe";
import { InferenceLab } from "@/components/InferenceLab";
import { LocationSearch } from "@/components/LocationSearch";
import { TelemetryGrid } from "@/components/TelemetryGrid";
import { TutorialOverlay } from "@/components/TutorialOverlay";
import {
  PRESET_STATIONS,
  fetchComparison,
  fetchForecast,
  fetchModels,
  formatTemp,
} from "@/lib/api";
import type {
  DeepMindModelInfo,
  LocationMatch,
  ModelComparisonResponse,
  WeatherNextForecastResponse,
} from "@/lib/types";

type ActiveTab = "forecast" | "comparison" | "lab";

const TUTORIAL_STORAGE_KEY = "weatherx_tutorial_seen_v1";

export default function HomePage() {
  const [location, setLocation] = useState<LocationMatch>(PRESET_STATIONS[0]);
  const [unit, setUnit] = useState<"C" | "F">("C");
  const [days, setDays] = useState<number>(10);
  const [tab, setTab] = useState<ActiveTab>("forecast");
  const [showTutorial, setShowTutorial] = useState<boolean>(false);

  const [forecast, setForecast] = useState<WeatherNextForecastResponse | null>(null);
  const [comparison, setComparison] = useState<ModelComparisonResponse | null>(null);
  const [models, setModels] = useState<DeepMindModelInfo[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    try {
      if (!localStorage.getItem(TUTORIAL_STORAGE_KEY)) {
        setShowTutorial(true);
      }
    } catch {
      // Ignore storage failures in restricted contexts
    }
  }, []);

  const dismissTutorial = () => {
    setShowTutorial(false);
    try {
      localStorage.setItem(TUTORIAL_STORAGE_KEY, "1");
    } catch {
      // Ignore storage failures
    }
  };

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
          : "Unable to connect to the WeatherX backend API.",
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

  const currentTempStr = forecast
    ? formatTemp(forecast.summary.current_temp_c, unit)
    : undefined;

  return (
    <div className="min-h-screen bg-[#05070B] text-slate-100">
      {showTutorial && <TutorialOverlay onClose={dismissTutorial} />}

      <header className="border-b border-[#18202C]">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-5 py-4 sm:px-8 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-3">
            <svg
              width="24"
              height="24"
              viewBox="0 0 32 32"
              fill="none"
              aria-hidden="true"
              className="shrink-0"
            >
              <circle cx="16" cy="16" r="12" stroke="#38BDF8" strokeOpacity="0.35" strokeWidth="1.5" />
              <path
                d="M9.5 9.5L22.5 22.5M22.5 9.5L9.5 22.5"
                stroke="#38BDF8"
                strokeWidth="2.2"
                strokeLinecap="square"
              />
              <circle cx="24" cy="8" r="2.2" fill="#F59E0B" />
            </svg>
            <div className="flex items-baseline gap-3">
              <h1 className="text-lg font-semibold tracking-tight text-slate-100">
                WeatherX
              </h1>
              <span className="font-mono text-[11px] uppercase tracking-widest text-sky-400">
                DeepMind Weather AI
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6">
            <nav aria-label="Primary views" className="flex items-center gap-5">
              {(
                [
                  { id: "forecast", label: "Forecast" },
                  { id: "comparison", label: "AI vs Traditional" },
                  { id: "lab", label: "How It Works" },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`border-b-2 pb-1 text-xs font-medium transition-colors ${
                    tab === item.id
                      ? "border-sky-400 text-slate-100"
                      : "border-transparent text-slate-400 hover:text-slate-200"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </nav>

            <button
              type="button"
              onClick={() => setShowTutorial(true)}
              className="inline-flex items-center gap-1.5 border border-[#1E293B] px-2.5 py-1 font-mono text-[11px] text-slate-300 transition-colors hover:border-sky-400/60 hover:text-sky-300"
            >
              <HelpCircle className="h-3.5 w-3.5" />
              Guide
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-10 px-5 py-8 sm:px-8">
        {/* Open Hero Split: Station Controls + Interactive 3D Holographic Earth */}
        <section className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
          <div className="space-y-6 lg:col-span-7">
            <LocationSearch
              selected={location}
              unit={unit}
              onSelect={setLocation}
              onToggleUnit={setUnit}
            />

            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <div className="font-mono text-[11px] uppercase tracking-wider text-slate-500">
                  Selected Location
                </div>
                <div className="mt-1 flex flex-wrap items-baseline gap-3">
                  <h2 className="text-3xl font-semibold tracking-tight text-slate-100 sm:text-4xl">
                    {location.name}
                  </h2>
                  {location.country && (
                    <span className="text-sm text-slate-400">{location.country}</span>
                  )}
                </div>
                <p className="mt-1.5 text-xs text-slate-400">
                  Forecast generated from{" "}
                  <span className="text-slate-200">
                    {forecast?.member_count ?? 64} DeepMind AI weather simulations
                  </span>{" "}
                  for the next {days} days.
                </p>
              </div>

              <div className="flex items-center gap-3">
                <label htmlFor="horizon-select" className="font-mono text-[11px] text-slate-500">
                  DAYS
                </label>
                <select
                  id="horizon-select"
                  value={days}
                  onChange={(e) => setDays(Number(e.target.value))}
                  className="border-b border-[#1E293B] bg-[#05070B] py-1 font-mono text-xs text-slate-200 focus:border-sky-400 focus:outline-none"
                >
                  <option value={5}>5</option>
                  <option value={10}>10</option>
                  <option value={15}>15</option>
                </select>
                <button
                  type="button"
                  onClick={() => void loadStationData(location, days)}
                  disabled={loading}
                  aria-label="Refresh forecast"
                  className="inline-flex items-center gap-1.5 border border-[#1E293B] px-2.5 py-1 text-xs text-slate-300 transition-colors hover:border-sky-400/60 hover:text-sky-300 disabled:opacity-50"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
                  Sync
                </button>
              </div>
            </div>

            {forecast && <TelemetryGrid forecast={forecast} unit={unit} />}
          </div>

          <div className="lg:col-span-5 lg:border-l lg:border-[#18202C] lg:pl-8">
            <HologramGlobe location={location} tempLabel={currentTempStr} />
          </div>
        </section>

        {error && (
          <div className="flex items-start gap-3 border-l-2 border-amber-400 pl-4 text-sm text-amber-200">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
            <div>
              <p className="font-medium">Could not load live forecast</p>
              <p className="mt-0.5 text-xs text-slate-400">{error}</p>
            </div>
          </div>
        )}

        {loading && !forecast ? (
          <div className="border-t border-[#18202C] py-12 font-mono text-xs text-slate-500">
            Synchronizing DeepMind WeatherNext forecast...
          </div>
        ) : (
          <div className="border-t border-[#18202C] pt-8">
            {tab === "forecast" && forecast && (
              <div className="space-y-8">
                <EnsembleChart
                  steps={forecast.steps}
                  memberCount={forecast.member_count}
                  unit={unit}
                />

                {forecast.alerts.length > 0 && (
                  <div className="border-t border-[#18202C] pt-6">
                    <h3 className="font-mono text-[11px] uppercase tracking-wider text-slate-500">
                      What to Watch For
                    </h3>
                    <div className="mt-3 divide-y divide-[#141B26]">
                      {forecast.alerts.map((alert, idx) => (
                        <div
                          key={`${alert.title}-${idx}`}
                          className="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <span className="text-sm font-medium text-slate-200">
                            {alert.title}
                          </span>
                          <span className="text-xs text-slate-400">{alert.detail}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {tab === "comparison" && comparison && (
              <ComparisonChart comparison={comparison} unit={unit} />
            )}

            {tab === "lab" && <InferenceLab models={models} />}
          </div>
        )}
      </main>
    </div>
  );
}
