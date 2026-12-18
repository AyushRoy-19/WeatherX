"use client";

import { Cpu, ExternalLink, Terminal } from "lucide-react";
import type { DeepMindModelInfo } from "@/lib/types";

interface InferenceLabProps {
  models: DeepMindModelInfo[];
}

export function InferenceLab({ models }: InferenceLabProps) {
  return (
    <div className="space-y-4">
      <div className="panel-card p-5">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-100">
              DeepMind Model Registry &amp; Self-Hosted Inference
            </h2>
            <p className="text-xs text-slate-400">
              Architecture specs from <code className="text-sky-300">google-deepmind/weathernext</code> and local/Colab execution commands.
            </p>
          </div>
          <a
            href="https://github.com/google-deepmind/weathernext"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-sky-400/60 hover:text-sky-300"
          >
            Official Repo <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
          {models.map((m) => (
            <div
              key={m.id}
              className="rounded-xl border border-slate-800 bg-slate-950/70 p-4 transition-colors hover:border-slate-700"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="font-mono text-[11px] uppercase tracking-wider text-sky-400">
                    {m.family}
                  </span>
                  <h3 className="text-sm font-semibold text-slate-100">{m.display_name}</h3>
                </div>
                <span className="rounded-md border border-slate-800 bg-slate-900 px-2 py-0.5 font-mono text-[11px] text-slate-300">
                  {m.resolution_deg}° · {m.ensemble_members}m
                </span>
              </div>

              <p className="mt-2 text-xs leading-relaxed text-slate-400">{m.summary}</p>

              <div className="mt-3 grid grid-cols-3 gap-2 border-t border-slate-800/80 pt-3 font-mono text-[11px]">
                <div>
                  <span className="block text-slate-500">Lead</span>
                  <span className="text-slate-200">{m.max_lead_days} days</span>
                </div>
                <div>
                  <span className="block text-slate-500">Step</span>
                  <span className="text-slate-200">{m.step_hours}h</span>
                </div>
                <div>
                  <span className="block text-slate-500">Min VRAM</span>
                  <span className="text-slate-200">{m.min_vram_gb} GB</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="panel-card p-5">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
          <Terminal className="h-4 w-4 text-sky-400" />
          Run Local Validation &amp; Google Colab Rollout
        </div>
        <div className="mt-3 grid grid-cols-1 gap-3 lg:grid-cols-2">
          <div className="rounded-xl border border-slate-800 bg-slate-950 p-3.5">
            <div className="mb-1.5 flex items-center gap-1.5 font-mono text-[11px] text-slate-400">
              <Cpu className="h-3.5 w-3.5 text-emerald-400" />
              Local ERA5 Grid Validation (CPU)
            </div>
            <pre className="overflow-x-auto font-mono text-xs text-slate-200">
{`python -m ml.inference \\
  --model weathernext_2_mini \\
  --lead-days 5 \\
  --dry-run \\
  --output rollout.json`}
            </pre>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950 p-3.5">
            <div className="mb-1.5 flex items-center gap-1.5 font-mono text-[11px] text-slate-400">
              <Cpu className="h-3.5 w-3.5 text-sky-400" />
              Colab / Cloud TPU Installation
            </div>
            <pre className="overflow-x-auto font-mono text-xs text-slate-200">
{`pip install git+https://github.com/google-deepmind/weathernext.git
# Open ml/notebooks/weathernext_colab_quickstart.ipynb
# Weights: gs://dm_graphcast`}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
}
