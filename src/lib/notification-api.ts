import { fetchCsrfToken, getApiBase } from "@/lib/auth-api";

export interface NotificationPreferences {
  email: string;
  email_verified: boolean;
  district_id: string | null;
  official_alerts: boolean;
  medium_flow: boolean;
  high_flow: boolean;
}

export interface NotificationPreferencesUpdate {
  district_id: string | null;
  official_alerts: boolean;
  medium_flow: boolean;
  high_flow: boolean;
  consent_to_email: boolean;
}

async function request<T>(path: string, init: RequestInit = {}, csrf = false): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set("Accept", "application/json");
  if (init.body) headers.set("Content-Type", "application/json");
  if (csrf) headers.set("X-CSRF-Token", await fetchCsrfToken());
  const response = await fetch(`${getApiBase()}${path}`, {
    ...init,
    headers,
    credentials: "include",
  });
  if (!response.ok) {
    throw new Error(`Notification request failed (${response.status}).`);
  }
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

export function fetchNotificationPreferences() {
  return request<NotificationPreferences>("/notifications/preferences");
}

export function saveNotificationPreferences(preferences: NotificationPreferencesUpdate) {
  return request<NotificationPreferences>(
    "/notifications/preferences",
    { method: "PUT", body: JSON.stringify(preferences) },
    true,
  );
}

export function requestEmailVerification() {
  return request<{ status: "verification_sent" | "already_verified" }>(
    "/notifications/email-verification/request",
    { method: "POST" },
    true,
  );
}

export function confirmEmailVerification(code: string) {
  return request<{ status: "verified" }>(
    "/notifications/email-verification/confirm",
    { method: "POST", body: JSON.stringify({ code }) },
    true,
  );
}

export function sendTestNotificationEmail() {
  return request<{ status: "sent" }>("/notifications/test-email", { method: "POST" }, true);
}
