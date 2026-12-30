import { apiClient } from "./client";

export const citizenApi = {
  async analyzeComplaintPhoto(file) {
    const formData = new FormData();
    formData.append("photo", file);
    const response = await apiClient.post("/complaints/ai-analyze", formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });
    return response.data;
  },

  async createCaptureSession(pinLat, pinLng) {
    const response = await apiClient.post("/complaints/capture-sessions", {
      pin_lat: pinLat,
      pin_lng: pinLng,
    });
    return response.data;
  },

  async createComplaint(formData, idempotencyKey = null) {
    const headers = {
      "Content-Type": "multipart/form-data",
    };
    if (idempotencyKey) {
      headers["Idempotency-Key"] = idempotencyKey;
    }

    const response = await apiClient.post("/complaints", formData, {
      headers,
    });
    return response.data;
  },

  async listMyComplaints(params = {}) {
    const response = await apiClient.get("/complaints/mine", { params });
    return response.data;
  },

  async getComplaintDetail(trackingId) {
    const response = await apiClient.get(`/complaints/${trackingId}`);
    return response.data;
  },

  async submitFeedback(trackingId, { rating, comment }) {
    const response = await apiClient.post(`/complaints/${trackingId}/feedback`, {
      rating,
      comment,
    });
    return response.data;
  },

  async reopenComplaint(trackingId, { reason }) {
    const response = await apiClient.post(`/complaints/${trackingId}/reopen`, {
      reason,
    });
    return response.data;
  },

  async getServiceArea() {
    const response = await apiClient.get("/meta/service-area");
    return response.data;
  },

  async reverseGeocode(lat, lng) {
    const response = await apiClient.get("/meta/reverse-geocode", {
      params: { lat, lng },
    });
    return response.data;
  },

  async searchPlaces({ q, lat, lng, limit = 8 }, signal) {
    const params = { q, limit };
    if (Number.isFinite(lat) && Number.isFinite(lng)) {
      params.lat = lat;
      params.lng = lng;
    }
    const response = await apiClient.get("/meta/places/search", {
      params,
      signal,
    });
    return response.data;
  },

  async getNearbyComplaints(lat, lng, category) {
    const response = await apiClient.get("/complaints/nearby", {
      params: { lat, lng, category },
    });
    return response.data;
  },

  async upvoteComplaint(opaqueId) {
    const response = await apiClient.post(`/complaints/nearby/${opaqueId}/upvote`);
    return response.data;
  },
};

