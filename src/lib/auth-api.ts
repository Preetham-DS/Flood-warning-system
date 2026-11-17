const configuredApiBase = import.meta.env["VITE_API_BASE_URL"]?.replace(/\/$/, "");

export function getApiBase() {
  if (configuredApiBase) return configuredApiBase;
  const host = typeof window === "undefined" ? "127.0.0.1" : window.location.hostname;
  return `http://${host}:8000`;
}

export interface AuthUser {
  id: number;
  email: string;
}

export class AuthApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "AuthApiError";
  }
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
      // Keep a stable client-side error if the server response isn't JSON.
    }
    throw new AuthApiError(response.status, detail);
  }
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

export async function fetchCsrfToken(): Promise<string> {
  const result = await request<{ csrf_token: string }>("/auth/csrf");
  return result.csrf_token;
}

export function fetchCurrentUser() {
  return request<AuthUser>("/auth/me");
}

export function submitCredentials(
  action: "login" | "register",
  email: string,
  password: string,
  csrfToken: string,
) {
  return request<AuthUser>(`/auth/${action}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-CSRF-Token": csrfToken },
    body: JSON.stringify({ email, password }),
  });
}

export function submitLogout(csrfToken: string) {
  return request<void>("/auth/logout", {
    method: "POST",
    headers: { "X-CSRF-Token": csrfToken },
  });
}
