const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8000"
).replace(/\/+$/, "");

/**
 * Call GET /api/health/ to check backend availability and wake a sleeping server.
 * @param {AbortSignal} [signal]
 * @returns {Promise<{status: string, ai_configured: boolean, model: string|null, version: string}>}
 */
export async function fetchHealth(signal) {
  const response = await fetch(`${API_BASE_URL}/api/health/`, {
    method: "GET",
    headers: { Accept: "application/json" },
    signal,
  });

  if (!response.ok) {
    throw new Error(`Health check failed with status ${response.status}`);
  }

  return response.json();
}
