export type RiverFlowCondition = "normal" | "medium" | "high" | "unavailable";

export interface DailyRiverDischargeForecast {
  date: string;
  expected_m3_s: number | null;
  p25_m3_s: number | null;
  p75_m3_s: number | null;
  flow_condition: RiverFlowCondition;
  threshold_q75_m3_s: number | null;
  threshold_q90_m3_s: number | null;
}

export interface DistrictRiverFlowForecast {
  district_id: string;
  district_name: string;
  requested_point: { latitude: number; longitude: number };
  forecast_grid_point: { latitude: number; longitude: number };
  source: string;
  source_url: string;
  retrieved_at: string;
  forecast_days: DailyRiverDischargeForecast[];
  classification_method: string;
  forecast_status: "experimental";
  operational_use: false;
  note: string;
}

const API_BASE_URL = (import.meta.env["VITE_API_BASE_URL"] || "http://127.0.0.1:8000").replace(
  /\/+$/,
  "",
);

export async function fetchDistrictRiverFlowForecast(
  districtId: string,
  signal: AbortSignal,
): Promise<DistrictRiverFlowForecast> {
  const response = await fetch(
    `${API_BASE_URL}/flood-forecast/${encodeURIComponent(districtId)}`,
    { headers: { Accept: "application/json" }, credentials: "omit", signal },
  );
  if (!response.ok) throw new Error("River-flow forecast could not be retrieved.");
  return (await response.json()) as DistrictRiverFlowForecast;
}
