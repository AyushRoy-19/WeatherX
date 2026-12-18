"use client";

import { MapPin, Search, Loader2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { PRESET_STATIONS, searchLocations } from "@/lib/api";
import type { LocationMatch } from "@/lib/types";

interface LocationSearchProps {
  selected: LocationMatch;
  unit: "C" | "F";
  onSelect: (location: LocationMatch) => void;
  onToggleUnit: (unit: "C" | "F") => void;
}

export function LocationSearch({
  selected,
  unit,
  onSelect,
  onToggleUnit,
}: LocationSearchProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<LocationMatch[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const matches = await searchLocations(trimmed);
        setResults(matches);
        setOpen(true);
      } catch {
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 280);
    return () => clearTimeout(timer);
  }, [query]);

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div ref={containerRef} className="relative w-full md:max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onFocus={() => results.length > 0 && setOpen(true)}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search any city (e.g. Zurich, Mumbai, Seattle)..."
            aria-label="Search city for weather forecast"
            className="w-full rounded-xl border border-slate-800 bg-slate-900/90 py-2.5 pl-10 pr-10 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-400/70 focus:outline-none"
          />
          {loading && (
            <Loader2 className="absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-sky-400" />
          )}

          {open && results.length > 0 && (
            <div className="absolute z-30 mt-2 w-full overflow-hidden rounded-xl border border-slate-700/80 bg-slate-950/95 shadow-2xl backdrop-blur">
              {results.map((item) => (
                <button
                  key={`${item.name}-${item.latitude}-${item.longitude}`}
                  type="button"
                  onClick={() => {
                    onSelect(item);
                    setQuery("");
                    setOpen(false);
                  }}
                  className="flex w-full items-center justify-between px-4 py-2.5 text-left text-sm transition-colors hover:bg-slate-800/80"
                >
                  <div className="flex items-center gap-2.5">
                    <MapPin className="h-3.5 w-3.5 text-sky-400" />
                    <span className="font-medium text-slate-100">{item.name}</span>
                    <span className="text-xs text-slate-400">
                      {[item.admin1, item.country].filter(Boolean).join(", ")}
                    </span>
                  </div>
                  <span className="font-mono text-xs text-slate-500">
                    {item.latitude.toFixed(2)}, {item.longitude.toFixed(2)}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {PRESET_STATIONS.map((station) => {
              const active =
                Math.abs(station.latitude - selected.latitude) < 0.05 &&
                Math.abs(station.longitude - selected.longitude) < 0.05;
              return (
                <button
                  key={station.name}
                  type="button"
                  onClick={() => onSelect(station)}
                  className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                    active
                      ? "border-sky-400/60 bg-sky-500/15 text-sky-300"
                      : "border-slate-800 bg-slate-900/70 text-slate-400 hover:border-slate-700 hover:text-slate-200"
                  }`}
                >
                  {station.name}
                </button>
              );
            })}
          </div>

          <div className="inline-flex rounded-lg border border-slate-800 bg-slate-900 p-0.5">
            {(["C", "F"] as const).map((u) => (
              <button
                key={u}
                type="button"
                onClick={() => onToggleUnit(u)}
                className={`rounded-md px-2.5 py-1 font-mono text-xs font-medium transition-colors ${
                  unit === u
                    ? "bg-sky-500 text-slate-950"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                °{u}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
