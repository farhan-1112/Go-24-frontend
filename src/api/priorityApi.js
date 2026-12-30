import { apiClient } from "./client";

export const priorityApi = {
  getConfig: async () => {
    const res = await apiClient.get("/priority/config");
    return res.data;
  },

  getDashboard: async (params = {}) => {
    const res = await apiClient.get("/priority/dashboard", { params });
    return res.data;
  },

  getMapData: async (params = {}) => {
    const res = await apiClient.get("/priority/map", { params });
    return res.data;
  },

  getSensitiveLocations: async (lat, lng, radiusM = 500) => {
    const res = await apiClient.get("/priority/sensitive-locations", {
      params: { lat, lng, radius_m: radiusM },
    });
    return res.data;
  },

  getComplaintPriority: async (trackingId) => {
    const res = await apiClient.get(`/priority/complaints/${encodeURIComponent(trackingId)}`);
    return res.data;
  },

  recalculateComplaint: async (trackingId) => {
    const res = await apiClient.post(`/priority/complaints/${encodeURIComponent(trackingId)}/calculate`);
    return res.data;
  },

  overridePriority: async (trackingId, { action, updated_score, reason }) => {
    const res = await apiClient.post(`/priority/complaints/${encodeURIComponent(trackingId)}/override`, {
      action,
      updated_score,
      reason,
    });
    return res.data;
  },

  getHistory: async (trackingId) => {
    const res = await apiClient.get(`/priority/history/${encodeURIComponent(trackingId)}`);
    return res.data;
  },

  recalculateAllActive: async () => {
    const res = await apiClient.post("/priority/recalculate-active");
    return res.data;
  },
};
