import { apiClient } from "./client";

/**
 * Fetch aggregate non-PII public platform statistics for the landing page.
 */
export async function getPublicStats() {
  const { data } = await apiClient.get("/meta/public-stats");
  return data;
}
