import apiClient from "./apiClient";

export const officerService = {
  async getDashboardSummary() {
    const { data } = await apiClient.get("/dashboard/officer");
    return data;
  },

  async listStudents(params = {}) {
    const { data } = await apiClient.get("/officer/students", { params });
    return data;
  },

  async verifyStudent(studentId, isVerified) {
    const { data } = await apiClient.patch(`/officer/students/${studentId}/verify`, {
      is_verified: isVerified,
    });
    return data;
  },

  async updateStudentStatus(studentId, payload) {
    const { data } = await apiClient.patch(`/officer/students/${studentId}/status`, payload);
    return data;
  },

  async listCompanies(params = {}) {
    const { data } = await apiClient.get("/officer/companies", { params });
    return data;
  },

  async createCompany(payload) {
    const { data } = await apiClient.post("/officer/companies", payload);
    return data;
  },

  async verifyCompany(companyId, payload) {
    const { data } = await apiClient.patch(`/officer/companies/${companyId}/verify`, payload);
    return data;
  },
  async listDrives() {
    const { data } = await apiClient.get("/officer/drives");
    return data;
  },
  async createDrive(payload) {
    const { data } = await apiClient.post("/officer/drives", payload);
    return data;
  },
  async listOpportunities() {
    const { data } = await apiClient.get("/officer/opportunities");
    return data;
  },
  async createOpportunity(payload) {
    const { data } = await apiClient.post("/officer/opportunities", payload);
    return data;
  },
  async setOpportunityStatus(opportunityId, approvalStatus) {
    const { data } = await apiClient.patch(`/officer/opportunities/${opportunityId}/status`, {
      approval_status: approvalStatus,
    });
    return data;
  },
  async listApplications() {
    const { data } = await apiClient.get("/officer/applications");
    return data;
  },
  async updateApplicationStatus(applicationId, payload) {
    const { data } = await apiClient.patch(`/officer/applications/${applicationId}/status`, payload);
    return data;
  },
  async listInterviews() {
    const { data } = await apiClient.get("/officer/interviews");
    return data;
  },
  async scheduleInterview(payload) {
    const { data } = await apiClient.post("/officer/interviews", payload);
    return data;
  },
  async updateInterview(interviewId, payload) {
    const { data } = await apiClient.patch(`/officer/interviews/${interviewId}`, payload);
    return data;
  },
  async createAnnouncement(payload) {
    const { data } = await apiClient.post("/officer/announcements", payload);
    return data;
  },
  async deleteAnnouncement(announcementId) {
    const { data } = await apiClient.delete(`/officer/announcements/${announcementId}`);
    return data;
  },
  async getAnalytics() {
    const { data } = await apiClient.get("/officer/analytics/summary");
    return data;
  },
  async listAssessments() {
    const { data } = await apiClient.get("/officer/assessments");
    return data;
  },
  async createAssessment(payload) {
    const { data } = await apiClient.post("/officer/assessments", payload);
    return data;
  },
  async getAssessment(assessmentId) {
    const { data } = await apiClient.get(`/officer/assessments/${assessmentId}`);
    return data;
  },
  async getAssessmentRanking(assessmentId) {
    const { data } = await apiClient.get(`/officer/assessments/${assessmentId}/ranking`);
    return data;
  },
  async listAssessmentSubmissions(assessmentId) {
    const { data } = await apiClient.get(`/officer/assessments/${assessmentId}/submissions`);
    return data;
  },
  async gradeProgrammingAnswer(assessmentId, attemptId, questionId, points) {
    const { data } = await apiClient.patch(
      `/officer/assessments/${assessmentId}/attempts/${attemptId}/questions/${questionId}/grade`,
      { points }
    );
    return data;
  },
};
