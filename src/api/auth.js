import { apiClient, setAccessToken } from "./client";

/**
 * Register a new citizen account.
 */
export async function registerCitizen(data) {
  const response = await apiClient.post("/auth/register", data);
  return response.data;
}

/**
 * Verify citizen email via token from link.
 */
export async function verifyEmail(token) {
  const response = await apiClient.post("/auth/verify-email", { token });
  return response.data;
}

/**
 * Verify citizen email via 6-digit signup OTP.
 */
export async function verifySignupOtp({ email, otp }) {
  const response = await apiClient.post("/auth/verify-signup-otp", { email, otp });
  return response.data;
}

/**
 * Resend 6-digit signup verification OTP.
 */
export async function resendSignupOtp(email) {
  const response = await apiClient.post("/auth/resend-signup-otp", { email });
  return response.data;
}

/**
 * Log in as citizen or officer.
 * Returns access_token and sets httpOnly refresh token cookie on backend.
 */
export async function login({ email, password, captcha_token }) {
  const payload = { email, password };
  if (captcha_token) payload.captcha_token = captcha_token;

  const response = await apiClient.post("/auth/login", payload);
  const { access_token } = response.data;
  setAccessToken(access_token);
  return response.data;
}

/**
 * Perform silent refresh using the httpOnly cookie.
 */
export async function refreshSession() {
  const response = await apiClient.post("/auth/refresh");
  const { access_token } = response.data;
  setAccessToken(access_token);
  return response.data;
}

/**
 * Invalidate current refresh token family and clear session.
 * Clears the local access token immediately so logout feels instant;
 * server-side cookie clearing and refresh-token revocation still run in the background.
 */
export async function logout() {
  setAccessToken(null);
  try {
    await apiClient.post("/auth/logout", undefined, { timeout: 5000 });
  } catch {
    // Local session is already cleared; ignore transient network/timeout errors on logout.
  }
}

/**
 * Get current authenticated user details.
 */
export async function getMe() {
  const response = await apiClient.get("/me");
  return response.data;
}

/**
 * Request password reset OTP.
 */
export async function requestPasswordReset(email) {
  const response = await apiClient.post("/auth/forgot-password", { email });
  return response.data;
}

/**
 * Complete password reset with OTP and new password.
 */
export async function resetPassword({ email, otp, new_password }) {
  const response = await apiClient.post("/auth/reset-password", {
    email,
    otp,
    new_password,
  });
  return response.data;
}

