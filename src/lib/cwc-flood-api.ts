export interface CwcForecastDay {
  date_label: string | null;
  forecast_level_m: number | null;
  official_condition: string | null;
}

export interface CwcForecastStation {
  station_name: string;
  river: string | null;
  district_name: string;
  forecast_issued_at: string | null;
  last_observation_at: string | null;
  observation_status: "fresh" | "stale" | "unknown";
  current_level_m: number | null;
  warning_level_m: number | null;
  danger_level_m: number | null;
  highest_flood_level_m: number | null;
  current_official_condition: string | null;
  days: CwcForecastDay[];
}

export interface CwcDistrictForecast {
  district_id: string;
  district_name: string;
  coverage: "available" | "not_covered";
  retrieved_at: string;
  source: "Central Water Commission Advisory Flood Forecast";
  source_url: string;
  stations: CwcForecastStation[];
  note: string;
}

const API_BASE_URL = (import.meta.env["VITE_API_BASE_URL"] || "http://127.0.0.1:8000").replace(
  /\/+$/,
  "",
);

export async function fetchCwcDistrictForecast(
  districtId: string,
  signal: AbortSignal,
): Promise<CwcDistrictForecast> {
  const response = await fetch(
    `${API_BASE_URL}/flood-forecast/cwc/${encodeURIComponent(districtId)}`,
    { headers: { Accept: "application/json" }, credentials: "omit", signal },
  );
  if (!response.ok) throw new Error("CWC forecast could not be retrieved.");
  return (await response.json()) as CwcDistrictForecast;
}
