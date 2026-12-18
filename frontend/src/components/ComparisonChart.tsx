"use client";

import { useMemo } from "react";
import { formatDayLabel, formatTemp, toTempValue } from "@/lib/api";
import type { ModelComparisonResponse } from "@/lib/types";

interface ComparisonChartProps {
  comparison: ModelComparisonResponse;
  unit: "C" | "F";
}

const WIDTH = 920;
const HEIGHT = 280;
const PAD = { top: 20, right: 24, bottom: 38, left: 50 };

const SERIES_META = [
  { key: "weathernext2_c", label: "DeepMind WeatherNext 2", color: "#38BDF8", kind: "AI Ensemble Mean" },
  { key: "ecmwf_aifs_c", label: "ECMWF AIFS 0.25°", color: "#FB7185", kind: "AI Deterministic" },
  { key: "ecmwf_ifs_c", label: "ECMWF IFS 0.25°", color: "#F59E0B", kind: "Physics NWP" },
  { key: "noaa_gfs_c", label: "NOAA GFS Global", color: "#10B981", kind: "Physics NWP" },
] as const;

export function ComparisonChart({ comparison, unit }: ComparisonChartProps) {
  const { series, metrics } = comparison;

  const chart = useMemo(() => {
    if (series.length === 0) return null;
    const values: number[] = [];
    for (const pt of series) {
      for (const m of SERIES_META) {
        const v = toTempValue(pt[m.key], unit);
        if (v !== null) values.push(v);
      }
    }
    if (values.length === 0) return null;

    const minVal = Math.floor(Math.min(...values) - 2);
    const maxVal = Math.ceil(Math.max(...values) + 2);
    const span = Math.max(1, maxVal - minVal);
    const innerW = WIDTH - PAD.left - PAD.right;
    const innerH = HEIGHT - PAD.top - PAD.bottom;

    const xAt = (idx: number) =>
      PAD.left + (series.length === 1 ? innerW / 2 : (idx / (series.length - 1)) * innerW);
    const yAt = (val: number) => PAD.top + (1 - (val - minVal) / span) * innerH;

    const paths = SERIES_META.map((meta) => {
      let d = "";
      series.forEach((pt, idx) => {
        const v = toTempValue(pt[meta.key], unit);
        if (v === null) return;
        d += `${d === "" ? "M" : " L"}${xAt(idx).toFixed(1)},${yAt(v).toFixed(1)}`;
      });
      return { ...meta, d };
    });

    const yTicks = Array.from({ length: 5 }, (_, i) => {
      const val = minVal + (span * i) / 4;
      return { val, y: yAt(val) };
    });

    const step = Math.max(1, Math.floor(series.length / 6));
    const xTicks = series
      .map((s, idx) => ({ idx, label: formatDayLabel(s.time), x: xAt(idx) }))
      .filter((_, idx) => idx % step === 0);

    return { paths, yTicks, xTicks };
  }, [series, unit]);

  return (
    <div className="holo-panel p-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="text-base font-semibold text-slate-100">
            AI vs. Physics Numerical Weather Benchmark
          </h2>
          <p className="text-xs text-slate-400">
            Comparing DeepMind WeatherNext 2 against ECMWF AIFS, ECMWF IFS, and NOAA GFS.
          </p>
        </div>

        <div className="flex flex-wrap gap-3 font-mono text-xs">
          <div className="rounded-lg border border-slate-800 bg-slate-900/90 px-3 py-1.5">
            <span className="text-slate-400">Agreement </span>
            <span className="font-semibold text-emerald-400">
              {metrics.agreement_score_pct !== null ? `${metrics.agreement_score_pct}%` : "—"}
            </span>
          </div>
          <div className="rounded-lg border border-slate-800 bg-slate-900/90 px-3 py-1.5">
            <span className="text-slate-400">WN2 vs IFS MAE </span>
            <span className="font-semibold text-amber-300">
              {metrics.ai_vs_ifs_mae_c !== null ? `${metrics.ai_vs_ifs_mae_c}°C` : "—"}
            </span>
          </div>
          <div className="rounded-lg border border-slate-800 bg-slate-900/90 px-3 py-1.5">
            <span className="text-slate-400">WN2 vs GFS MAE </span>
            <span className="font-semibold text-sky-300">
              {metrics.ai_vs_gfs_mae_c !== null ? `${metrics.ai_vs_gfs_mae_c}°C` : "—"}
            </span>
          </div>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-4">
        {SERIES_META.map((m) => (
          <div key={m.key} className="flex items-center gap-2 text-xs text-slate-300">
            <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: m.color }} />
            <span className="font-medium">{m.label}</span>
            <span className="text-slate-500">({m.kind})</span>
          </div>
        ))}
      </div>

      {chart ? (
        <div className="mt-3 w-full overflow-x-auto">
          <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="h-auto w-full min-w-[600px]">
            {chart.yTicks.map((t) => (
              <g key={t.val}>
                <line
                  x1={PAD.left}
                  x2={WIDTH - PAD.right}
                  y1={t.y}
                  y2={t.y}
                  stroke="#1C2A3E"
                  strokeDasharray="3 4"
                />
                <text
                  x={PAD.left - 8}
                  y={t.y + 4}
                  textAnchor="end"
                  className="fill-slate-400 font-mono text-[11px]"
                >
                  {t.val.toFixed(0)}°
                </text>
              </g>
            ))}

            {chart.paths.map((p) => (
              <path
                key={p.key}
                d={p.d}
                fill="none"
                stroke={p.color}
                strokeWidth={p.key === "weathernext2_c" ? 2.6 : 1.7}
                strokeOpacity={p.key === "weathernext2_c" ? 1 : 0.85}
                strokeLinecap="round"
              />
            ))}

            {chart.xTicks.map((t) => (
              <text
                key={t.idx}
                x={t.x}
                y={HEIGHT - 12}
                textAnchor="middle"
                className="fill-slate-400 font-mono text-[11px]"
              >
                {t.label}
              </text>
            ))}
          </svg>
        </div>
      ) : (
        <p className="mt-6 text-sm text-slate-400">Comparison series unavailable.</p>
      )}

      {series.length > 0 && (
        <div className="mt-4 overflow-x-auto border-t border-slate-800/80 pt-3">
          <table className="w-full text-left font-mono text-xs tabular-nums">
            <thead>
              <tr className="text-slate-400">
                <th className="py-1.5 pr-4">Timestamp</th>
                <th className="py-1.5 pr-4 text-sky-300">WeatherNext 2</th>
                <th className="py-1.5 pr-4 text-rose-300">ECMWF AIFS</th>
                <th className="py-1.5 pr-4 text-amber-300">ECMWF IFS</th>
                <th className="py-1.5 text-emerald-300">NOAA GFS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-slate-300">
              {series.slice(0, 6).map((pt) => (
                <tr key={pt.time}>
                  <td className="py-1.5 pr-4 text-slate-400">{pt.time.replace("T", " ")}</td>
                  <td className="py-1.5 pr-4">{formatTemp(pt.weathernext2_c, unit)}</td>
                  <td className="py-1.5 pr-4">{formatTemp(pt.ecmwf_aifs_c, unit)}</td>
                  <td className="py-1.5 pr-4">{formatTemp(pt.ecmwf_ifs_c, unit)}</td>
                  <td className="py-1.5">{formatTemp(pt.noaa_gfs_c, unit)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
