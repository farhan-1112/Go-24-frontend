/**
 * Custom error class wrapping Go-24 backend error responses.
 * Standard backend shape: {"error": {"code": "...", "message": "...", "details": ...}}
 */
export class ApiError extends Error {
  constructor(message, { code = "UNEXPECTED_ERROR", status = 500, details = null, retryAfter = null } = {}) {
    super(message);
    this.name = "ApiError";
    this.code = code;
    this.status = status;
    this.details = details;
    this.retryAfter = retryAfter;
  }
}

/**
 * Normalizes an Axios error or generic error into an ApiError instance.
 */
export function normalizeApiError(err) {
  if (err instanceof ApiError) {
    return err;
  }

  if (err.response) {
    const status = err.response.status;
    const data = err.response.data;

    // Check for standard backend error payload
    const backendError = data?.error;
    const code = backendError?.code || (status === 401 ? "UNAUTHORIZED" : status === 403 ? "FORBIDDEN" : "API_ERROR");
    const message = backendError?.message || err.message || "Request failed";
    const details = backendError?.details || null;

    // Extract Retry-After header if present (e.g. on 429)
    let retryAfter = null;
    const retryHeader = err.response.headers?.["retry-after"];
    if (retryHeader) {
      const parsed = parseInt(retryHeader, 10);
      if (!isNaN(parsed)) {
        retryAfter = parsed;
      }
    }

    return new ApiError(message, { code, status, details, retryAfter });
  }

  if (err.request) {
    // Network failure (server unreachable, offline, CORS error)
    return new ApiError("Network error: Server unreachable", {
      code: "NETWORK_ERROR",
      status: 0,
    });
  }

  return new ApiError(err.message || "Unexpected client error", {
    code: "UNEXPECTED_ERROR",
    status: 500,
  });
}

