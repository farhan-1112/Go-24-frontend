import { apiClient } from "./client";

export const adminApi = {
  getStats: async () => {
    const res = await apiClient.get("/admin/stats");
    return res.data;
  },

  listOfficers: async (params = {}) => {
    const res = await apiClient.get("/admin/officers", { params });
    return res.data;
  },

  createOfficer: async (data) => {
    const res = await apiClient.post("/admin/officers", data);
    return res.data;
  },

  updateOfficerStatus: async (officerId, status) => {
    const res = await apiClient.patch(`/admin/officers/${officerId}/status`, { status });
    return res.data;
  },

  updateOfficerDepartment: async (officerId, departmentId) => {
    const res = await apiClient.patch(`/admin/officers/${officerId}/department`, { department_id: departmentId });
    return res.data;
  },

  listDepartments: async () => {
    const res = await apiClient.get("/admin/departments");
    return res.data;
  },

  updateDepartment: async (code, data) => {
    const res = await apiClient.patch(`/admin/departments/${code}`, data);
    return res.data;
  },

  listComplaints: async (params = {}) => {
    const res = await apiClient.get("/admin/complaints", { params });
    return res.data;
  },

  reassignComplaint: async (trackingId, data) => {
    const res = await apiClient.patch(`/admin/complaints/${trackingId}/reassign`, data);
    return res.data;
  },

  listAuditLogs: async (params = {}) => {
    const res = await apiClient.get("/admin/audit-logs", { params });
    return res.data;
  },

  // Self-Learning AI Monitoring, Feedback Approval, Retraining & Model Registry
  getAiDashboard: async () => {
    const res = await apiClient.get("/admin/ai/dashboard");
    return res.data;
  },

  listAiFeedback: async (params = {}) => {
    const res = await apiClient.get("/admin/ai/feedback", { params });
    return res.data;
  },

  verifyAiFeedback: async (feedbackId, decision, notes = "") => {
    const res = await apiClient.patch(`/admin/ai/feedback/${feedbackId}/verify`, { decision, notes });
    return res.data;
  },

  getActiveLearningQueue: async (limit = 25) => {
    const res = await apiClient.get("/admin/ai/active-learning", { params: { limit } });
    return res.data;
  },

  listAiModels: async () => {
    const res = await apiClient.get("/admin/ai/models");
    return res.data;
  },

  listAiJobs: async () => {
    const res = await apiClient.get("/admin/ai/jobs");
    return res.data;
  },

  triggerAiRetrain: async (force = false) => {
    const res = await apiClient.post("/admin/ai/retrain", { force });
    return res.data;
  },

  promoteAiModel: async (modelVersion, reason = "") => {
    const res = await apiClient.post(`/admin/ai/models/${encodeURIComponent(modelVersion)}/promote`, { reason });
    return res.data;
  },

  rollbackAiModel: async (reason = "") => {
    const res = await apiClient.post("/admin/ai/models/rollback", { reason });
    return res.data;
  },
};
