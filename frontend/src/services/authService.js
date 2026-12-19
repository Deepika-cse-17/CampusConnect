import apiClient from "./apiClient";

export const authService = {
  async register(payload) {
    const { data } = await apiClient.post("/auth/register", payload);
    return data;
  },

  async login(payload) {
    const { data } = await apiClient.post("/auth/login", payload);
    return data;
  },

  async getMe() {
    const { data } = await apiClient.get("/auth/me");
    return data;
  },

  async getDashboardGreeting(roleKey) {
    const { data } = await apiClient.get(`/dashboard/${roleKey.toLowerCase()}`);
    return data;
  },
};
