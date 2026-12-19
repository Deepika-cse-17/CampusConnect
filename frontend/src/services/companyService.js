import apiClient from "./apiClient";

export const companyService = {
  async getDashboardSummary() {
    const { data } = await apiClient.get("/dashboard/company");
    return data;
  },

  async getProfile() {
    const { data } = await apiClient.get("/company/profile");
    return data;
  },

  async upsertProfile(payload) {
    const { data } = await apiClient.put("/company/profile", payload);
    return data;
  },
  async listOpportunities() {
    const { data } = await apiClient.get("/company/opportunities");
    return data;
  },
  async createOpportunity(payload) {
    const { data } = await apiClient.post("/company/opportunities", payload);
    return data;
  },
  async listApplicants() {
    const { data } = await apiClient.get("/company/opportunities/applicants");
    return data;
  },
  async updateApplicationStatus(applicationId, payload) {
    const { data } = await apiClient.patch(`/company/applications/${applicationId}/status`, payload);
    return data;
  },
  async listInterviews() {
    const { data } = await apiClient.get("/company/interviews");
    return data;
  },
  async scheduleInterview(payload) {
    const { data } = await apiClient.post("/company/interviews", payload);
    return data;
  },
  async updateInterview(interviewId, payload) {
    const { data } = await apiClient.patch(`/company/interviews/${interviewId}`, payload);
    return data;
  },
};
