import { apiClient } from "./client";

export const assistantApi = {
  getStatus: async () => {
    const res = await apiClient.get("/assistant/status");
    return res.data;
  },

  chat: async ({ message, language = "en", history = [] }) => {
    const res = await apiClient.post("/assistant/chat", {
      message,
      language,
      history,
    });
    return res.data;
  },
};
