import { getApiBase } from "@/lib/api-base";

export type EnvironmentalStatus = "available" | "stale" | "unavailable" | "unverified" | "error";

export interface EnvironmentalReading {
  status: EnvironmentalStatus;
  value?: number | null;
  unit?: string | null;
  source: string;
  source_url: string;
  valid_time?: string | null;
  time_zone?: string | null;
  note?: string | null;
  retrieved_at: string;
  station?: {
    name: string;
    river?: string | null;
    district: string;
    latitude: number;
    longitude: number;
  } | null;
}

export interface EnvironmentalData {
  district_id: string;
  district_name: string;
  representative_point: {
    latitude: number;
    longitude: number;
    method: "point_on_surface_scanline";
    geography_source: string;
    geography_version: string;
    source_feature_name: string;
    crosswalk_note?: string | null;
  };
  precipitation_kind: "model_estimate";
  precipitation: EnvironmentalReading;
  river_level_kind: "station_observation";
  river_level: EnvironmentalReading;
}

export async function fetchEnvironmentalData(
  districtId: string,
  signal: AbortSignal,
): Promise<EnvironmentalData> {
  const response = await fetch(
    `${getApiBase()}/environment/${encodeURIComponent(districtId)}`,
    {
      method: "GET",
      headers: { Accept: "application/json" },
      credentials: "omit",
      signal,
    },
  );
  if (!response.ok) throw new Error("Environmental data request failed.");
  return (await response.json()) as EnvironmentalData;
}

export interface RainfallSummary {
  last_24_hours_mm: number;
  last_72_hours_mm: number;
  last_7_days_mm: number;
}

export async function fetchRainfallHistory(
  districtId: string,
  signal: AbortSignal,
): Promise<RainfallSummary> {
  const response = await fetch(
    `${getApiBase()}/rainfall-history/${encodeURIComponent(districtId)}`,
    {
      method: "GET",
      headers: { Accept: "application/json" },
      credentials: "omit",
      signal,
    },
  );
  if (!response.ok) throw new Error("Rainfall history request failed.");
  const data = (await response.json()) as { rainfall_summary?: RainfallSummary };
  if (!data.rainfall_summary) throw new Error("Rainfall history response was incomplete.");
  return data.rainfall_summary;
}
