import { apiClient } from "./client";

export const clusterApi = {
  getAnalytics: async (params = {}) => {
    const res = await apiClient.get("/clusters/analytics", { params });
    return res.data;
  },

  listMasters: async (params = {}) => {
    const res = await apiClient.get("/clusters/masters", { params });
    return res.data;
  },

  getMasterDetail: async (masterId) => {
    const res = await apiClient.get(`/clusters/masters/${encodeURIComponent(masterId)}`);
    return res.data;
  },

  listAlerts: async () => {
    const res = await apiClient.get("/clusters/alerts");
    return res.data;
  },

  listSuggestions: async () => {
    const res = await apiClient.get("/clusters/suggestions");
    return res.data;
  },

  reviewSuggestion: async (trackingId, action, note = "") => {
    const res = await apiClient.post(`/clusters/suggestions/${encodeURIComponent(trackingId)}/review`, {
      action,
      note,
    });
    return res.data;
  },

  mergeMasters: async (targetMasterId, sourceMasterId, reason = "") => {
    const res = await apiClient.post("/clusters/masters/merge", {
      target_master_id: targetMasterId,
      source_master_id: sourceMasterId,
      reason,
    });
    return res.data;
  },

  separateComplaint: async (masterId, trackingId, reason = "") => {
    const res = await apiClient.post(`/clusters/masters/${encodeURIComponent(masterId)}/separate`, {
      tracking_id: trackingId,
      reason,
    });
    return res.data;
  },

  updateMasterStatus: async (masterId, status, note = "") => {
    const res = await apiClient.patch(`/clusters/masters/${encodeURIComponent(masterId)}/status`, {
      status,
      note,
    });
    return res.data;
  },
};
