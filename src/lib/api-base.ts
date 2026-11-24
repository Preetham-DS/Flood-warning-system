const configuredApiBase = (import.meta.env["VITE_API_BASE_URL"] ?? "")
  .trim()
  .replace(/\/+$/, "");

export function getApiBase() {
  if (configuredApiBase) return configuredApiBase;
  const host = typeof window === "undefined" ? "127.0.0.1" : window.location.hostname;
  return `http://${host}:8000`;
}
