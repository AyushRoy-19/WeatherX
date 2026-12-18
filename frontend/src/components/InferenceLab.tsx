"use client";

import { ExternalLink } from "lucide-react";
import type { DeepMindModelInfo } from "@/lib/types";

interface InferenceLabProps {
  models: DeepMindModelInfo[];
}

export function InferenceLab({ models }: InferenceLabProps) {
  return (
    <section className="space-y-8">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-slate-100">
            Inside DeepMind&apos;s Weather AI Models
          </h2>
          <p className="mt-0.5 text-xs text-slate-400">
            Open-source architectures from <code className="text-sky-300">google-deepmind/weathernext</code> and how to run your own forecasts.
          </p>
        </div>
        <a
          href="https://github.com/google-deepmind/weathernext"
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 border-b border-[#1E293B] pb-0.5 text-xs font-medium text-sky-300 transition-colors hover:border-sky-400"
        >
          View Official DeepMind Repository <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </div>

      <div className="divide-y divide-[#18202C] border-y border-[#18202C]">
        {models.map((m) => (
          <div
            key={m.id}
            className="grid grid-cols-1 gap-3 py-4 md:grid-cols-12 md:items-center"
          >
            <div className="md:col-span-4">
              <div className="font-mono text-[11px] uppercase tracking-wider text-sky-400">
                {m.family}
              </div>
              <div className="text-sm font-semibold text-slate-100">{m.display_name}</div>
            </div>

            <p className="text-xs leading-relaxed text-slate-400 md:col-span-5">
              {m.summary}
            </p>

            <div className="flex items-center gap-6 font-mono text-xs text-slate-300 md:col-span-3 md:justify-end">
              <span>{m.max_lead_days}d lead</span>
              <span>{m.ensemble_members} runs</span>
              <span className="text-slate-500">{m.resolution_deg}° grid</span>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="space-y-2 border-l-2 border-sky-400/60 pl-4">
          <div className="font-mono text-xs font-medium text-slate-200">
            Run Local Grid Validation (CPU)
          </div>
          <pre className="overflow-x-auto font-mono text-xs text-slate-400">
{`python -m ml.inference \\
  --model weathernext_2_mini \\
  --lead-days 5 \\
  --dry-run \\
  --output rollout.json`}
          </pre>
        </div>

        <div className="space-y-2 border-l-2 border-emerald-400/60 pl-4">
          <div className="font-mono text-xs font-medium text-slate-200">
            Run Full AI Inference on Google Colab GPU / TPU
          </div>
          <pre className="overflow-x-auto font-mono text-xs text-slate-400">
{`pip install git+https://github.com/google-deepmind/weathernext.git
# Open ml/notebooks/weathernext_colab_quickstart.ipynb`}
          </pre>
        </div>
      </div>
    </section>
  );
}
