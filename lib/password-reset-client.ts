const DEFAULT_TIMEOUT_MS = 30000;

export function getWebsiteApiBase() {
  return process.env.NEXT_PUBLIC_CEY_WEBSITE_URL ?? "http://localhost:3000";
}

export function fetchPasswordResetApi(endpoint: string, body: Record<string, string>, timeoutMs = DEFAULT_TIMEOUT_MS) {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);

  return fetch(`${getWebsiteApiBase()}${endpoint}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: controller.signal,
  }).finally(() => window.clearTimeout(timer));
}
