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

const API_BASE_URL = (import.meta.env["VITE_API_BASE_URL"] || "http://127.0.0.1:8000").replace(
  /\/+$/,
  "",
);

export async function fetchEnvironmentalData(
  districtId: string,
  signal: AbortSignal,
): Promise<EnvironmentalData> {
  const response = await fetch(
    `${API_BASE_URL}/environment/${encodeURIComponent(districtId)}`,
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
