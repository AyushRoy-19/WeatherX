"use client";

import { useMemo, useState } from "react";
import { formatDayLabel, formatShortStep, formatTemp, toTempValue } from "@/lib/api";
import type { EnsembleStep } from "@/lib/types";

interface EnsembleChartProps {
  steps: EnsembleStep[];
  memberCount: number;
  unit: "C" | "F";
}

const WIDTH = 920;
const HEIGHT = 310;
const PAD = { top: 22, right: 20, bottom: 40, left: 46 };

export function EnsembleChart({ steps, memberCount, unit }: EnsembleChartProps) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const chart = useMemo(() => {
    const valid = steps.filter(
      (s) =>
        s.temperature_mean_c !== null &&
        s.temperature_p10_c !== null &&
        s.temperature_p90_c !== null,
    );
    if (valid.length === 0) return null;

    const allVals = valid.flatMap((s) => [
      toTempValue(s.temperature_p10_c, unit) ?? 0,
      toTempValue(s.temperature_p90_c, unit) ?? 0,
    ]);
    const minVal = Math.floor(Math.min(...allVals) - 2);
    const maxVal = Math.ceil(Math.max(...allVals) + 2);
    const span = Math.max(1, maxVal - minVal);

    const innerW = WIDTH - PAD.left - PAD.right;
    const innerH = HEIGHT - PAD.top - PAD.bottom;

    const xAt = (idx: number) =>
      PAD.left + (valid.length === 1 ? innerW / 2 : (idx / (valid.length - 1)) * innerW);
    const yAt = (val: number) => PAD.top + (1 - (val - minVal) / span) * innerH;

    const meanPath = valid
      .map((s, idx) => {
        const val = toTempValue(s.temperature_mean_c, unit) ?? 0;
        return `${idx === 0 ? "M" : "L"}${xAt(idx).toFixed(1)},${yAt(val).toFixed(1)}`;
      })
      .join(" ");

    const upperPts = valid.map((s, idx) => {
      const val = toTempValue(s.temperature_p90_c, unit) ?? 0;
      return `${xAt(idx).toFixed(1)},${yAt(val).toFixed(1)}`;
    });
    const lowerPts = [...valid]
      .reverse()
      .map((s, revIdx) => {
        const idx = valid.length - 1 - revIdx;
        const val = toTempValue(s.temperature_p10_c, unit) ?? 0;
        return `${xAt(idx).toFixed(1)},${yAt(val).toFixed(1)}`;
      });

    const bandPath = `M${upperPts.join(" L")} L${lowerPts.join(" L")} Z`;

    const yTicks = Array.from({ length: 5 }, (_, i) => {
      const val = minVal + (span * i) / 4;
      return { val, y: yAt(val) };
    });

    const xTickStep = Math.max(1, Math.floor(valid.length / 6));
    const xTicks = valid
      .map((s, idx) => ({ idx, label: formatDayLabel(s.time), x: xAt(idx) }))
      .filter((_, idx) => idx % xTickStep === 0);

    return { valid, innerH, xAt, yAt, meanPath, bandPath, yTicks, xTicks };
  }, [steps, unit]);

  if (!chart) {
    return (
      <div className="py-12 text-center text-sm text-slate-400">
        No forecast timeline available for this location.
      </div>
    );
  }

  const activeIdx = hoverIdx ?? 0;
  const activeStep = chart.valid[activeIdx];
  const activeX = chart.xAt(activeIdx);
  const activeY = chart.yAt(toTempValue(activeStep.temperature_mean_c, unit) ?? 0);

  return (
    <section className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h2 className="text-base font-semibold text-slate-100">
            Temperature &amp; Rain Timeline
          </h2>
          <p className="mt-0.5 text-xs text-slate-400">
            Bright line: most likely temperature. Shaded band: range across {memberCount} AI simulations. Bars: rain chance.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 border-l border-[#1E293B] pl-4 font-mono text-xs tabular-nums">
          <span className="text-slate-300">{formatShortStep(activeStep.time)}</span>
          <span className="text-sky-300">
            Temp {formatTemp(activeStep.temperature_mean_c, unit)}
          </span>
          <span className="text-slate-400">
            Range {formatTemp(activeStep.temperature_p10_c, unit)}–
            {formatTemp(activeStep.temperature_p90_c, unit)}
          </span>
          <span className="text-emerald-300">
            Rain {activeStep.precipitation_prob_pct ?? 0}%
          </span>
        </div>
      </div>

      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          className="h-auto w-full min-w-[600px] select-none"
          onMouseLeave={() => setHoverIdx(null)}
        >
          {chart.yTicks.map((tick) => (
            <g key={tick.val}>
              <line
                x1={PAD.left}
                x2={WIDTH - PAD.right}
                y1={tick.y}
                y2={tick.y}
                stroke="#18202C"
              />
              <text
                x={PAD.left - 10}
                y={tick.y + 4}
                textAnchor="end"
                className="fill-slate-500 font-mono text-[11px]"
              >
                {tick.val.toFixed(0)}°
              </text>
            </g>
          ))}

          {/* Flat rain likelihood bars */}
          {chart.valid.map((s, idx) => {
            const prob = s.precipitation_prob_pct ?? 0;
            const barH = (prob / 100) * 44;
            const barW = Math.max(3, (WIDTH - PAD.left - PAD.right) / chart.valid.length - 3);
            return (
              <rect
                key={`precip-${s.time}`}
                x={chart.xAt(idx) - barW / 2}
                y={HEIGHT - PAD.bottom - barH}
                width={barW}
                height={barH}
                fill="#10B981"
                fillOpacity={0.28}
              />
            );
          })}

          {/* Flat translucent confidence band (no gradients) */}
          <path d={chart.bandPath} fill="#38BDF8" fillOpacity={0.14} />

          <path
            d={chart.meanPath}
            fill="none"
            stroke="#38BDF8"
            strokeWidth={2.2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {chart.xTicks.map((tick) => (
            <text
              key={tick.idx}
              x={tick.x}
              y={HEIGHT - 14}
              textAnchor="middle"
              className="fill-slate-500 font-mono text-[11px]"
            >
              {tick.label}
            </text>
          ))}

          <line
            x1={activeX}
            x2={activeX}
            y1={PAD.top}
            y2={HEIGHT - PAD.bottom}
            stroke="#475569"
            strokeDasharray="3 3"
          />
          <circle cx={activeX} cy={activeY} r={4} fill="#38BDF8" stroke="#05070B" strokeWidth={2} />

          {chart.valid.map((s, idx) => {
            const colW = (WIDTH - PAD.left - PAD.right) / chart.valid.length;
            return (
              <rect
                key={`hit-${s.time}`}
                x={chart.xAt(idx) - colW / 2}
                y={PAD.top}
                width={Math.max(colW, 10)}
                height={chart.innerH}
                fill="transparent"
                onMouseEnter={() => setHoverIdx(idx)}
              />
            );
          })}
        </svg>
      </div>
    </section>
  );
}
