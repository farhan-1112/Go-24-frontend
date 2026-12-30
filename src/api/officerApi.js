import { apiClient } from "./client";

export const officerApi = {
  /**
   * Fetch paginated complaints strictly scoped to officer's department.
   */
  async listComplaints(params = {}) {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(
        ([, val]) => val !== "" && val !== null && val !== undefined
      )
    );
    const response = await apiClient.get("/officer/complaints", { params: cleanParams });
    return response.data;
  },

  /**
   * Fetch full complaint details, evidence checks, and minimal citizen info.
   */
  async getComplaintDetail(trackingId) {
    const response = await apiClient.get(`/officer/complaints/${trackingId}`);
    return response.data;
  },

  /**
   * Update complaint status with optimistic concurrency control.
   */
  async updateComplaintStatus(trackingId, { from_status, to_status, note = "" }) {
    const response = await apiClient.patch(`/officer/complaints/${trackingId}/status`, {
      from_status,
      to_status,
      note,
    });
    return response.data;
  },

  /**
   * Post a new officer message into the complaint conversation thread.
   */
  async sendOfficerMessage(trackingId, text) {
    const response = await apiClient.post(`/officer/complaints/${trackingId}/messages`, {
      text,
    });
    return response.data;
  },

  /**
   * Upload an after-resolution proof photo.
   */
  async uploadAfterPhoto(trackingId, file) {
    const formData = new FormData();
    formData.append("photo", file);

    const response = await apiClient.post(
      `/officer/complaints/${trackingId}/after-photo`,
      formData,
      {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      }
    );
    return response.data;
  },

  /**
   * Submit officer verification feedback on the AI category prediction.
   */
  async submitAiFeedback(trackingId, payload) {
    const response = await apiClient.post(
      `/officer/complaints/${trackingId}/ai-feedback`,
      payload
    );
    return response.data;
  },

  /**
   * Run live 6-component evidence integrity verification (including SHA-256 tamper check).
   */
  async verifyEvidenceIntegrity(trackingId) {
    const response = await apiClient.get(
      `/officer/complaints/${encodeURIComponent(trackingId)}/evidence-integrity`
    );
    return response.data;
  },

  /**
   * Record audited manual officer evidence verification review.
   */
  async submitEvidenceReview(trackingId, { decision, note }) {
    const response = await apiClient.post(
      `/officer/complaints/${encodeURIComponent(trackingId)}/evidence-review`,
      { decision, note }
    );
    return response.data;
  },

  async getUnifiedAssessment(trackingId) {
    const response = await apiClient.get(
      `/officer/complaints/${encodeURIComponent(trackingId)}/unified-assessment`
    );
    return response.data;
  },

  async recomputeUnifiedAssessment(trackingId) {
    const response = await apiClient.post(
      `/officer/complaints/${encodeURIComponent(trackingId)}/unified-assessment/recompute`
    );
    return response.data;
  },
};
