"use client";

import { CloudRain, Compass, Gauge, Thermometer, Wind } from "lucide-react";
import { formatTemp } from "@/lib/api";
import type { WeatherNextForecastResponse } from "@/lib/types";

interface TelemetryGridProps {
  forecast: WeatherNextForecastResponse;
  unit: "C" | "F";
}

export function TelemetryGrid({ forecast, unit }: TelemetryGridProps) {
  const { summary, member_count } = forecast;

  const cards = [
    {
      label: "Ensemble Mean T2m",
      value: formatTemp(summary.current_temp_c, unit),
      sub: `Range ${formatTemp(summary.min_temp_c, unit)} to ${formatTemp(summary.max_temp_c, unit)}`,
      icon: Thermometer,
      accent: "text-sky-400",
    },
    {
      label: "10m Surface Wind",
      value:
        summary.current_wind_kmh !== null && summary.current_wind_kmh !== undefined
          ? `${summary.current_wind_kmh.toFixed(1)} km/h`
          : "—",
      sub: `6-hourly AI trajectory (${member_count} members)`,
      icon: Wind,
      accent: "text-emerald-400",
    },
    {
      label: "Mean Sea-Level Pressure",
      value:
        summary.current_pressure_hpa !== null && summary.current_pressure_hpa !== undefined
          ? `${summary.current_pressure_hpa.toFixed(1)} hPa`
          : "—",
      sub: "Synoptic surface pressure mean",
      icon: Gauge,
      accent: "text-amber-400",
    },
    {
      label: "10-Day Precip Total",
      value:
        summary.total_precip_mm !== null && summary.total_precip_mm !== undefined
          ? `${summary.total_precip_mm.toFixed(1)} mm`
          : "—",
      sub: "Ensemble mean accumulated rainfall",
      icon: CloudRain,
      accent: "text-cyan-300",
    },
    {
      label: "Ensemble Spread (σ)",
      value:
        summary.avg_spread_c !== null && summary.avg_spread_c !== undefined
          ? `±${summary.avg_spread_c.toFixed(2)} °C`
          : "—",
      sub: "Lower σ = higher forecast certainty",
      icon: Compass,
      accent: "text-rose-400",
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.label}
            className="holo-panel p-4 transition-transform duration-150 hover:-translate-y-0.5"
          >
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-slate-400">
                {card.label}
              </span>
              <Icon className={`h-4 w-4 ${card.accent}`} />
            </div>
            <div className="mt-2 font-mono text-2xl font-semibold tabular-nums text-slate-100">
              {card.value}
            </div>
            <p className="mt-1 text-xs text-slate-400">{card.sub}</p>
          </div>
        );
      })}
    </div>
  );
}
