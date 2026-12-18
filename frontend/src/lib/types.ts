export interface LocationMatch {
  name: string;
  country?: string | null;
  admin1?: string | null;
  latitude: number;
  longitude: number;
  timezone?: string | null;
  elevation?: number | null;
}

export interface EnsembleStep {
  time: string;
  temperature_mean_c: number | null;
  temperature_p10_c: number | null;
  temperature_p50_c: number | null;
  temperature_p90_c: number | null;
  temperature_spread_c: number | null;
  precipitation_mean_mm: number | null;
  precipitation_prob_pct: number | null;
  wind_speed_mean_kmh: number | null;
  wind_speed_p90_kmh: number | null;
  pressure_msl_mean_hpa: number | null;
}

export interface AtmosphericAlert {
  severity: "info" | "advisory" | "warning";
  title: string;
  detail: string;
  valid_time?: string | null;
}

export interface WeatherNextForecastResponse {
  latitude: number;
  longitude: number;
  elevation?: number | null;
  timezone: string;
  model: string;
  member_count: number;
  step_hours: number;
  cached: boolean;
  summary: {
    current_temp_c: number | null;
    current_wind_kmh: number | null;
    current_pressure_hpa: number | null;
    min_temp_c: number | null;
    max_temp_c: number | null;
    total_precip_mm: number | null;
    avg_spread_c: number | null;
  };
  alerts: AtmosphericAlert[];
  steps: EnsembleStep[];
}

export interface ModelSeriesPoint {
  time: string;
  weathernext2_c: number | null;
  ecmwf_aifs_c: number | null;
  ecmwf_ifs_c: number | null;
  noaa_gfs_c: number | null;
  weathernext2_precip_mm: number | null;
  ecmwf_ifs_precip_mm: number | null;
  gfs_precip_mm: number | null;
}

export interface ModelComparisonResponse {
  latitude: number;
  longitude: number;
  days: number;
  cached: boolean;
  metrics: {
    ai_vs_ifs_mae_c: number | null;
    ai_vs_gfs_mae_c: number | null;
    ai_vs_aifs_mae_c: number | null;
    max_intermodel_spread_c: number | null;
    agreement_score_pct: number | null;
  };
  series: ModelSeriesPoint[];
}

export interface DeepMindModelInfo {
  id: string;
  display_name: string;
  family: string;
  architecture: string;
  resolution_deg: number;
  step_hours: number;
  max_lead_days: number;
  ensemble_members: number;
  min_vram_gb: number;
  source_repo: string;
  weights_uri: string;
  summary: string;
}
