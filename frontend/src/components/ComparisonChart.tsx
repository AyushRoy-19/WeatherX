"use client";

import { useMemo } from "react";
import { formatDayLabel, formatTemp, toTempValue } from "@/lib/api";
import type { ModelComparisonResponse } from "@/lib/types";

interface ComparisonChartProps {
  comparison: ModelComparisonResponse;
  unit: "C" | "F";
}

const WIDTH = 920;
const HEIGHT = 270;
const PAD = { top: 20, right: 20, bottom: 38, left: 46 };

const SERIES_META = [
  { key: "weathernext2_c", label: "DeepMind AI (WeatherNext 2)", color: "#38BDF8" },
  { key: "ecmwf_aifs_c", label: "European AI (AIFS)", color: "#FB7185" },
  { key: "ecmwf_ifs_c", label: "European Physics Model", color: "#F59E0B" },
  { key: "noaa_gfs_c", label: "US Physics Model (GFS)", color: "#10B981" },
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
    <section className="space-y-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h2 className="text-base font-semibold text-slate-100">
            DeepMind AI vs. Traditional Weather Models
          </h2>
          <p className="mt-0.5 text-xs text-slate-400">
            Comparing how closely DeepMind&apos;s AI agrees with major European and US weather agencies.
          </p>
        </div>

        <div className="flex flex-wrap gap-5 border-l border-[#1E293B] pl-4 font-mono text-xs">
          <div>
            <span className="text-slate-500">Model Agreement </span>
            <span className="font-semibold text-emerald-400">
              {metrics.agreement_score_pct !== null ? `${metrics.agreement_score_pct}%` : "—"}
            </span>
          </div>
          <div>
            <span className="text-slate-500">Avg Difference vs Europe </span>
            <span className="font-semibold text-amber-300">
              {metrics.ai_vs_ifs_mae_c !== null ? `${metrics.ai_vs_ifs_mae_c}°C` : "—"}
            </span>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-5 border-b border-[#18202C] pb-3">
        {SERIES_META.map((m) => (
          <div key={m.key} className="flex items-center gap-2 text-xs text-slate-300">
            <span className="h-0.5 w-4" style={{ backgroundColor: m.color }} />
            <span>{m.label}</span>
          </div>
        ))}
      </div>

      {chart ? (
        <div className="w-full overflow-x-auto">
          <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="h-auto w-full min-w-[600px]">
            {chart.yTicks.map((t) => (
              <g key={t.val}>
                <line
                  x1={PAD.left}
                  x2={WIDTH - PAD.right}
                  y1={t.y}
                  y2={t.y}
                  stroke="#18202C"
                />
                <text
                  x={PAD.left - 10}
                  y={t.y + 4}
                  textAnchor="end"
                  className="fill-slate-500 font-mono text-[11px]"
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
                strokeWidth={p.key === "weathernext2_c" ? 2.4 : 1.5}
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
                className="fill-slate-500 font-mono text-[11px]"
              >
                {t.label}
              </text>
            ))}
          </svg>
        </div>
      ) : (
        <p className="py-6 text-sm text-slate-400">Comparison timeline unavailable.</p>
      )}

      {series.length > 0 && (
        <div className="overflow-x-auto border-t border-[#18202C] pt-4">
          <table className="w-full text-left font-mono text-xs tabular-nums">
            <thead>
              <tr className="border-b border-[#18202C] text-slate-500">
                <th className="py-2 pr-4 font-medium">Time</th>
                <th className="py-2 pr-4 font-medium text-sky-300">DeepMind AI</th>
                <th className="py-2 pr-4 font-medium text-rose-300">Europe AI</th>
                <th className="py-2 pr-4 font-medium text-amber-300">Europe Physics</th>
                <th className="py-2 font-medium text-emerald-300">US Physics</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#141B26] text-slate-300">
              {series.slice(0, 6).map((pt) => (
                <tr key={pt.time}>
                  <td className="py-2 pr-4 text-slate-400">{pt.time.replace("T", " ")}</td>
                  <td className="py-2 pr-4">{formatTemp(pt.weathernext2_c, unit)}</td>
                  <td className="py-2 pr-4">{formatTemp(pt.ecmwf_aifs_c, unit)}</td>
                  <td className="py-2 pr-4">{formatTemp(pt.ecmwf_ifs_c, unit)}</td>
                  <td className="py-2">{formatTemp(pt.noaa_gfs_c, unit)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
