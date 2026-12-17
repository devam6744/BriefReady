import sample1Mock from "./mock/sample1.json";

const DEFAULT_API_BASE_URL = import.meta.env.DEV ? "http://localhost:8000" : "";
const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ?? DEFAULT_API_BASE_URL
).replace(/\/+$/, "");

const USE_MOCK = import.meta.env.VITE_USE_MOCK === "true";

export class ApiError extends Error {
  constructor(message, { code = "server_error", status = 0, retryAfter = null } = {}) {
    super(message);
    this.name = "ApiError";
    this.code = code;
    this.status = status;
    this.retryAfter = retryAfter;
  }
}

/**
 * Call GET /api/health/ to check backend availability and wake a sleeping server.
 * @param {AbortSignal} [signal]
 */
export async function fetchHealth(signal) {
  if (USE_MOCK) {
    return { status: "ok", ai_configured: true, model: "mock", version: "1.0" };
  }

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

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function postJsonOnce(path, body, signal) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify(body),
    signal,
  });

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (response.ok) {
    return payload;
  }

  const errObj = payload?.error;
  throw new ApiError(
    errObj?.message || "Something went wrong. Please try again.",
    {
      code: errObj?.code || "server_error",
      status: response.status,
      retryAfter: errObj?.retry_after ?? null,
    }
  );
}

async function runWithRetry(path, body, { onSlow } = {}) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 100_000);
  const slowId = setTimeout(() => {
    if (onSlow) onSlow();
  }, 6_000);

  try {
    try {
      return await postJsonOnce(path, body, controller.signal);
    } catch (err) {
      const retryableStatus = err instanceof ApiError && [502, 503, 504].includes(err.status);
      const isNetworkErr = !(err instanceof ApiError) && err?.name !== "AbortError";
      if (!retryableStatus && !isNetworkErr) {
        if (err?.name === "AbortError") {
          throw new ApiError("The server took too long to respond. Please try again.", {
            code: "timeout",
            status: 0,
          });
        }
        throw err;
      }

      await sleep(3_000);
      try {
        return await postJsonOnce(path, body, controller.signal);
      } catch (retryErr) {
        if (retryErr instanceof ApiError) {
          throw retryErr;
        }
        if (retryErr?.name === "AbortError") {
          throw new ApiError("The server took too long to respond. Please try again.", {
            code: "timeout",
            status: 0,
          });
        }
        throw new ApiError(
          "Could not reach the server. Please check your connection or try again in a moment.",
          { code: "network_error", status: 0 }
        );
      }
    }
  } finally {
    clearTimeout(timeoutId);
    clearTimeout(slowId);
  }
}

/**
 * Call POST /api/analyze/ with 100s timeout, cold-start notice callback, and 1 retry on network/502/503/504.
 * @param {string} text
 * @param {{ onSlow?: () => void }} [options]
 */
export async function analyzeRequest(text, options = {}) {
  if (USE_MOCK) {
    await sleep(600);
    return structuredClone(sample1Mock);
  }
  return runWithRetry("/api/analyze/", { text }, options);
}

/**
 * Call POST /api/analyze-reply/ to extract verified reply proposals and conflicts.
 * @param {{ originalText: string, currentItems: Array<object>, replyText: string }} payload
 * @param {{ onSlow?: () => void }} [options]
 */
export async function analyzeReply({ originalText, currentItems, replyText }, options = {}) {
  if (USE_MOCK) {
    await sleep(500);
    return {
      mode: "rules_only",
      notice: null,
      reply_text: replyText,
      proposals: [],
      conflicts: [],
      unused_lines: [],
      meta: { model: "mock", elapsed_ms: 500, rejected_quotes: 0, version: "1.0" },
    };
  }
  return runWithRetry(
    "/api/analyze-reply/",
    {
      original_text: originalText,
      current_items: currentItems,
      reply_text: replyText,
    },
    options
  );
}
