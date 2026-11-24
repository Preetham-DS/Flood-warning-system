import { AuthApiError, fetchCsrfToken } from "@/lib/auth-api";
import { getApiBase } from "@/lib/api-base";

export type CommunityReportType =
  | "floodedRoad"
  | "risingWater"
  | "blockedDrainage"
  | "fallenTree"
  | "damagedInfra"
  | "peopleNeedHelp"
  | "other";

export interface CommunityReport {
  id: number;
  district_id: string;
  report_type: CommunityReportType;
  area: string;
  description: string;
  language: "en" | "kn";
  submitted_at: string;
  verification_status: "unverified";
  can_withdraw: boolean;
}

export interface CommunityReportInput {
  district_id: string;
  report_type: CommunityReportType;
  area: string;
  description: string;
  language: "en" | "kn";
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${getApiBase()}${path}`, {
      ...init,
      credentials: "include",
      headers: { Accept: "application/json", ...init.headers },
    });
  } catch {
    throw new AuthApiError(0, "network");
  }
  if (!response.ok) {
    let detail = "unknown";
    try {
      detail = (await response.json()).detail ?? detail;
    } catch {
      // Keep the client error stable if the server did not return JSON.
    }
    throw new AuthApiError(response.status, detail);
  }
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

export function fetchCommunityReports() {
  return request<CommunityReport[]>("/community/reports");
}

export async function createCommunityReport(input: CommunityReportInput) {
  const csrfToken = await fetchCsrfToken();
  return request<CommunityReport>("/community/reports", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-CSRF-Token": csrfToken,
    },
    body: JSON.stringify(input),
  });
}

export async function withdrawCommunityReport(reportId: number) {
  const csrfToken = await fetchCsrfToken();
  return request<void>(`/community/reports/${reportId}`, {
    method: "DELETE",
    headers: { "X-CSRF-Token": csrfToken },
  });
}
