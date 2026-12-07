export interface OfficialAlert {
  identifier: string;
  headline: string;
  issued_at: string;
  effective_at: string;
  expires_at: string;
  source_url: string;
}

export interface OfficialAlertsResponse {
  source: "NDMA SACHET";
  source_url: string;
  retrieved_at: string;
  district_id: string | null;
  alerts: OfficialAlert[];
  unverified_candidates: number;
  note: string;
}

const API_BASE_URL = (import.meta.env["VITE_API_BASE_URL"] || "http://127.0.0.1:8000").replace(
  /\/+$/,
  "",
);

export async function fetchOfficialAlerts(
  districtId: string | undefined,
  signal: AbortSignal,
): Promise<OfficialAlertsResponse> {
  const query = districtId ? `?district_id=${encodeURIComponent(districtId)}` : "";
  const response = await fetch(`${API_BASE_URL}/alerts/official${query}`, {
    headers: { Accept: "application/json" },
    credentials: "omit",
    signal,
  });

  if (!response.ok) {
    throw new Error("Official alert feed could not be reached.");
  }

  return (await response.json()) as OfficialAlertsResponse;
}
