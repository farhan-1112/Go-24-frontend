import axios from "axios";
import { normalizeApiError } from "./errors";

// In-memory access token (never written to localStorage or sessionStorage)
let inMemoryAccessToken = null;

// Shared promise for deduplicating concurrent refresh requests
let refreshPromise = null;

// Callback triggered when session is invalid or refresh fails completely
let onAuthFailureCallback = null;

export function setAccessToken(token) {
  inMemoryAccessToken = token;
}

export function getAccessToken() {
  return inMemoryAccessToken;
}

export function setOnAuthFailure(callback) {
  onAuthFailureCallback = callback;
}

const baseURL = import.meta.env.VITE_API_BASE_URL || "/api/v1";

export const apiClient = axios.create({
  baseURL,
  withCredentials: true, // Necessary to send/receive httpOnly cookies for /auth endpoints
  headers: {
    "Content-Type": "application/json",
  },
});

// Attach in-memory access token to outgoing requests
apiClient.interceptors.request.use(
  (config) => {
    if (inMemoryAccessToken && !config.headers.Authorization) {
      config.headers.Authorization = `Bearer ${inMemoryAccessToken}`;
    }
    return config;
  },
  (error) => Promise.reject(normalizeApiError(error))
);

// Response interceptor: handle 401s via single deduplicated silent refresh
apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // Check if error is 401 and not already retried
    if (error.response?.status === 401 && originalRequest && !originalRequest._retry) {
      const url = originalRequest.url || "";
      // Avoid refresh loop for endpoints where 401 is an expected credential rejection
      const isAuthEndpoint =
        url.includes("/auth/login") ||
        url.includes("/auth/refresh") ||
        url.includes("/auth/register") ||
        url.includes("/auth/verify-email") ||
        url.includes("/auth/forgot-password") ||
        url.includes("/auth/reset-password");

      if (isAuthEndpoint) {
        return Promise.reject(normalizeApiError(error));
      }

      originalRequest._retry = true;

      if (!refreshPromise) {
        // Initiate single refresh request using httpOnly refresh token cookie
        refreshPromise = apiClient
          .post("/auth/refresh")
          .then((res) => {
            const newToken = res.data?.access_token;
            setAccessToken(newToken);
            return newToken;
          })
          .catch((refreshErr) => {
            setAccessToken(null);
            if (onAuthFailureCallback) {
              onAuthFailureCallback();
            }
            throw normalizeApiError(refreshErr);
          })
          .finally(() => {
            refreshPromise = null;
          });
      }

      try {
        const newToken = await refreshPromise;
        originalRequest.headers.Authorization = `Bearer ${newToken}`;
        return apiClient(originalRequest);
      } catch (refreshErr) {
        return Promise.reject(refreshErr);
      }
    }

    return Promise.reject(normalizeApiError(error));
  }
);

