"use client";

import { ArrowRight, Compass, Globe, Sparkles, X } from "lucide-react";
import { useState } from "react";

interface TutorialOverlayProps {
  onClose: () => void;
}

const STEPS = [
  {
    step: "01",
    icon: Sparkles,
    title: "Weather Forecasting Powered by DeepMind AI",
    body: "Traditional weather forecasts solve massive physics equations on supercomputers. DeepMind's AI learned decades of Earth's weather patterns so it can forecast the next 10 to 15 days in seconds.",
    hint: "Instead of one guess, it runs 64 slightly different AI simulations at once to measure what is most likely.",
  },
  {
    step: "02",
    icon: Compass,
    title: "How to Read the Chart & Confidence",
    body: "The bright blue line shows the average temperature across all 64 AI runs. The shaded blue band shows the range where 80% of those simulations landed.",
    hint: "A tight, narrow band means high confidence. A wide band means the weather is harder to predict that far ahead.",
  },
  {
    step: "03",
    icon: Globe,
    title: "Spin the Holographic Earth & Search Any City",
    body: "Drag the 3D holographic globe to orbit around the planet, search any city in the top bar, or switch views to compare DeepMind's AI side-by-side against European and US weather models.",
    hint: "You can reopen this quick guide anytime from the Guide button in the header.",
  },
];

export function TutorialOverlay({ onClose }: TutorialOverlayProps) {
  const [index, setIndex] = useState(0);
  const current = STEPS[index];
  const Icon = current.icon;
  const isLast = index === STEPS.length - 1;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="tutorial-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#05070B]/92 p-4 backdrop-blur-md"
    >
      <div className="w-full max-w-xl border border-[#1E293B] bg-[#070B12] p-6 sm:p-8">
        <div className="flex items-center justify-between border-b border-[#18202C] pb-4">
          <div className="flex items-center gap-3">
            <span className="font-mono text-xs tracking-widest text-sky-400">
              WEATHERX GUIDE · {current.step} / 0{STEPS.length}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 border border-[#1E293B] px-3 py-1.5 font-mono text-xs text-slate-300 transition-colors hover:border-sky-400/60 hover:text-sky-300"
          >
            Skip <X className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="py-7">
          <div className="mb-4 inline-flex h-10 w-10 items-center justify-center border border-sky-400/40 text-sky-400">
            <Icon className="h-5 w-5" />
          </div>

          <h2 id="tutorial-title" className="text-xl font-semibold tracking-tight text-slate-100 sm:text-2xl">
            {current.title}
          </h2>

          <p className="mt-3 text-sm leading-relaxed text-slate-300">
            {current.body}
          </p>

          <div className="mt-5 border-l-2 border-sky-400/70 pl-4 text-xs leading-relaxed text-slate-400">
            {current.hint}
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-[#18202C] pt-5">
          <div className="flex items-center gap-2">
            {STEPS.map((s, idx) => (
              <button
                key={s.step}
                type="button"
                aria-label={`Go to step ${idx + 1}`}
                onClick={() => setIndex(idx)}
                className={`h-1.5 transition-all ${
                  idx === index ? "w-8 bg-sky-400" : "w-3 bg-slate-700 hover:bg-slate-500"
                }`}
              />
            ))}
          </div>

          <div className="flex items-center gap-2">
            {index > 0 && (
              <button
                type="button"
                onClick={() => setIndex((prev) => prev - 1)}
                className="border border-[#1E293B] px-4 py-2 text-xs font-medium text-slate-300 transition-colors hover:border-slate-600 hover:text-slate-100"
              >
                Back
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                if (isLast) {
                  onClose();
                } else {
                  setIndex((prev) => prev + 1);
                }
              }}
              className="inline-flex items-center gap-2 bg-sky-400 px-5 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-sky-300"
            >
              {isLast ? "Explore Forecast" : "Next"}
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
