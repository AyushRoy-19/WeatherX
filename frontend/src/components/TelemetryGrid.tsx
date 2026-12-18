"use client";

import { formatTemp } from "@/lib/api";
import type { WeatherNextForecastResponse } from "@/lib/types";

interface TelemetryGridProps {
  forecast: WeatherNextForecastResponse;
  unit: "C" | "F";
}

function getConfidenceLabel(spreadC: number | null | undefined): {
  label: string;
  note: string;
  tone: string;
} {
  if (spreadC === null || spreadC === undefined) {
    return { label: "—", note: "Waiting for forecast runs", tone: "text-slate-300" };
  }
  if (spreadC < 1.3) {
    return {
      label: "High",
      note: `64 AI runs agree within ±${spreadC.toFixed(1)}°C`,
      tone: "text-emerald-400",
    };
  }
  if (spreadC < 2.6) {
    return {
      label: "Moderate",
      note: `Typical spread of ±${spreadC.toFixed(1)}°C`,
      tone: "text-sky-300",
    };
  }
  return {
    label: "Uncertain",
    note: `Runs diverge by ±${spreadC.toFixed(1)}°C`,
    tone: "text-amber-300",
  };
}

export function TelemetryGrid({ forecast, unit }: TelemetryGridProps) {
  const { summary } = forecast;
  const confidence = getConfidenceLabel(summary.avg_spread_c);

  const metrics = [
    {
      label: "Expected Now",
      value: formatTemp(summary.current_temp_c, unit),
      note: `Range: ${formatTemp(summary.min_temp_c, unit)} to ${formatTemp(summary.max_temp_c, unit)}`,
      tone: "text-slate-100",
    },
    {
      label: "Rain Outlook",
      value:
        summary.total_precip_mm !== null && summary.total_precip_mm !== undefined
          ? `${summary.total_precip_mm.toFixed(1)} mm`
          : "—",
      note: "Expected total rainfall",
      tone: "text-sky-300",
    },
    {
      label: "Surface Wind",
      value:
        summary.current_wind_kmh !== null && summary.current_wind_kmh !== undefined
          ? `${summary.current_wind_kmh.toFixed(0)} km/h`
          : "—",
      note: "Estimated wind speed",
      tone: "text-slate-100",
    },
    {
      label: "AI Confidence",
      value: confidence.label,
      note: confidence.note,
      tone: confidence.tone,
    },
  ];

  return (
    <div className="grid grid-cols-2 divide-y divide-[#18202C] border-y border-[#18202C] sm:grid-cols-4 sm:divide-x sm:divide-y-0">
      {metrics.map((item) => (
        <div key={item.label} className="px-4 py-4 first:pl-0 last:pr-0">
          <div className="font-mono text-[11px] uppercase tracking-wider text-slate-500">
            {item.label}
          </div>
          <div className={`mt-1.5 font-mono text-2xl font-semibold tabular-nums ${item.tone}`}>
            {item.value}
          </div>
          <p className="mt-1 text-xs text-slate-400">{item.note}</p>
        </div>
      ))}
    </div>
  );
}
