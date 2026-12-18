"use client";

import { Loader2, MapPin, Search } from "lucide-react";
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
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div ref={containerRef} className="relative w-full sm:max-w-sm">
          <Search className="pointer-events-none absolute left-0 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            value={query}
            onFocus={() => results.length > 0 && setOpen(true)}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search any city worldwide..."
            aria-label="Search city for weather forecast"
            className="w-full border-b border-[#1E293B] bg-transparent py-2.5 pl-7 pr-8 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
          />
          {loading && (
            <Loader2 className="absolute right-0 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-sky-400" />
          )}

          {open && results.length > 0 && (
            <div className="absolute z-30 mt-1 w-full border border-[#1E293B] bg-[#070B12] shadow-2xl">
              {results.map((item) => (
                <button
                  key={`${item.name}-${item.latitude}-${item.longitude}`}
                  type="button"
                  onClick={() => {
                    onSelect(item);
                    setQuery("");
                    setOpen(false);
                  }}
                  className="flex w-full items-center justify-between border-b border-[#141B26] px-3.5 py-2.5 text-left text-sm transition-colors last:border-b-0 hover:bg-[#0D1420]"
                >
                  <div className="flex items-center gap-2.5">
                    <MapPin className="h-3.5 w-3.5 text-sky-400" />
                    <span className="font-medium text-slate-100">{item.name}</span>
                    <span className="text-xs text-slate-400">
                      {[item.admin1, item.country].filter(Boolean).join(", ")}
                    </span>
                  </div>
                  <span className="font-mono text-[11px] text-slate-500">
                    {item.latitude.toFixed(1)}°, {item.longitude.toFixed(1)}°
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center gap-1 border border-[#1E293B] p-0.5 self-start sm:self-auto">
          {(["C", "F"] as const).map((u) => (
            <button
              key={u}
              type="button"
              onClick={() => onToggleUnit(u)}
              className={`px-3 py-1 font-mono text-xs font-medium transition-colors ${
                unit === u ? "bg-sky-400 text-slate-950" : "text-slate-400 hover:text-slate-200"
              }`}
            >
              °{u}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-b border-[#18202C] pb-3">
        <span className="font-mono text-[11px] uppercase tracking-wider text-slate-500">
          Quick Cities
        </span>
        {PRESET_STATIONS.map((station) => {
          const active =
            Math.abs(station.latitude - selected.latitude) < 0.05 &&
            Math.abs(station.longitude - selected.longitude) < 0.05;
          return (
            <button
              key={station.name}
              type="button"
              onClick={() => onSelect(station)}
              className={`border-b-2 pb-0.5 text-xs font-medium transition-colors ${
                active
                  ? "border-sky-400 text-sky-300"
                  : "border-transparent text-slate-400 hover:text-slate-200"
              }`}
            >
              {station.name}
            </button>
          );
        })}
      </div>
    </div>
  );
}
