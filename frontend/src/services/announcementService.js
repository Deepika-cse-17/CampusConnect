import apiClient from "./apiClient";

export const announcementService = {
  async list() {
    const { data } = await apiClient.get("/common/announcements");
    return data;
  },
};
