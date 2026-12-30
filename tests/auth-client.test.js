import { describe, it, expect, beforeEach } from "vitest";
import { setAccessToken, getAccessToken } from "../src/api/client";
import { ApiError, normalizeApiError } from "../src/api/errors";

describe("API Client and Token Storage Security", () => {
  beforeEach(() => {
    setAccessToken(null);
    localStorage.clear();
    sessionStorage.clear();
  });

  it("stores access token exclusively in memory and never in web storage", () => {
    const mockToken = "header.payload.signature_xyz";
    setAccessToken(mockToken);

    expect(getAccessToken()).toBe(mockToken);
    expect(localStorage.getItem("token")).toBeNull();
    expect(localStorage.getItem("access_token")).toBeNull();
    expect(sessionStorage.getItem("token")).toBeNull();
  });

  it("normalizes backend error format correctly", () => {
    const mockAxiosError = {
      response: {
        status: 400,
        headers: { "retry-after": "45" },
        data: {
          error: {
            code: "RATE_LIMIT_EXCEEDED",
            message: "Too many requests",
            details: { attempts: 5 },
          },
        },
      },
    };

    const apiError = normalizeApiError(mockAxiosError);
    expect(apiError).toBeInstanceOf(ApiError);
    expect(apiError.code).toBe("RATE_LIMIT_EXCEEDED");
    expect(apiError.status).toBe(400);
    expect(apiError.retryAfter).toBe(45);
    expect(apiError.details).toEqual({ attempts: 5 });
  });

  it("handles network failure cleanly", () => {
    const networkError = { request: {} };
    const apiError = normalizeApiError(networkError);
    expect(apiError.code).toBe("NETWORK_ERROR");
    expect(apiError.status).toBe(0);
  });
});

