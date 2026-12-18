import type {
  DeepMindModelInfo,
  LocationMatch,
  ModelComparisonResponse,
  WeatherNextForecastResponse,
} from "./types";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") || "http://localhost:8000";

async function fetchJson<T>(path: string): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { Accept: "application/json" },
    cache: "no-store",
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`API ${res.status}: ${text || res.statusText}`);
  }
  return (await res.json()) as T;
}

export async function searchLocations(query: string): Promise<LocationMatch[]> {
  if (query.trim().length < 2) return [];
  const data = await fetchJson<{ query: string; results: LocationMatch[] }>(
    `/api/v1/geocode?q=${encodeURIComponent(query.trim())}&count=6`,
  );
  return data.results;
}

export async function fetchForecast(
  lat: number,
  lon: number,
  days = 10,
): Promise<WeatherNextForecastResponse> {
  return fetchJson<WeatherNextForecastResponse>(
    `/api/v1/forecast?lat=${lat}&lon=${lon}&days=${days}`,
  );
}

export async function fetchComparison(
  lat: number,
  lon: number,
  days = 7,
): Promise<ModelComparisonResponse> {
  return fetchJson<ModelComparisonResponse>(
    `/api/v1/compare?lat=${lat}&lon=${lon}&days=${days}`,
  );
}

export async function fetchModels(): Promise<DeepMindModelInfo[]> {
  return fetchJson<DeepMindModelInfo[]>("/api/v1/models");
}

export function formatShortStep(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(5, 16);
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    hour12: false,
  });
}

export function formatDayLabel(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
  return d.toLocaleDateString("en-US", { weekday: "short", day: "numeric" });
}

export function formatTemp(c: number | null | undefined, unit: "C" | "F"): string {
  if (c === null || c === undefined) return "—";
  const val = unit === "F" ? (c * 9) / 5 + 32 : c;
  return `${val.toFixed(1)}°${unit}`;
}

export function toTempValue(c: number | null | undefined, unit: "C" | "F"): number | null {
  if (c === null || c === undefined) return null;
  return unit === "F" ? Number(((c * 9) / 5 + 32).toFixed(2)) : c;
}

export const PRESET_STATIONS: LocationMatch[] = [
  { name: "London", country: "United Kingdom", latitude: 51.5074, longitude: -0.1278, timezone: "Europe/London" },
  { name: "Tokyo", country: "Japan", latitude: 35.6762, longitude: 139.6503, timezone: "Asia/Tokyo" },
  { name: "New York", country: "United States", latitude: 40.7128, longitude: -74.006, timezone: "America/New_York" },
  { name: "Mumbai", country: "India", latitude: 19.076, longitude: 72.8777, timezone: "Asia/Kolkata" },
  { name: "Miami", country: "United States", latitude: 25.7617, longitude: -80.1918, timezone: "America/New_York" },
  { name: "Reykjavik", country: "Iceland", latitude: 64.1466, longitude: -21.9426, timezone: "Atlantic/Reykjavik" },
];
