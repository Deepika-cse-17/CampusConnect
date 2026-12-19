import apiClient from "./apiClient";

export const studentService = {
  async getDashboardSummary() {
    const { data } = await apiClient.get("/dashboard/student");
    return data;
  },

  async getProfile() {
    const { data } = await apiClient.get("/student/profile");
    return data;
  },

  async upsertProfile(payload) {
    const { data } = await apiClient.put("/student/profile", payload);
    return data;
  },

  async listResumes() {
    const { data } = await apiClient.get("/student/resumes");
    return data;
  },

  async uploadResume({ title, isDefault, file }) {
    const formData = new FormData();
    formData.append("title", title);
    formData.append("is_default", String(Boolean(isDefault)));
    formData.append("file", file);

    const { data } = await apiClient.post("/student/resumes", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return data;
  },

  async setDefaultResume(resumeId) {
    const { data } = await apiClient.patch(`/student/resumes/${resumeId}/default`);
    return data;
  },

  async deleteResume(resumeId) {
    const { data } = await apiClient.delete(`/student/resumes/${resumeId}`);
    return data;
  },

  async downloadResumeBlob(resumeId) {
    const response = await apiClient.get(`/student/resumes/${resumeId}/download`, {
      responseType: "blob",
    });
    return response.data;
  },
  async listOpportunities() {
    const { data } = await apiClient.get("/student/opportunities");
    return data;
  },
  async apply(payload) {
    const { data } = await apiClient.post("/student/applications", payload);
    return data;
  },
  async listApplications() {
    const { data } = await apiClient.get("/student/applications");
    return data;
  },
  async withdrawApplication(applicationId) {
    const { data } = await apiClient.patch(`/student/applications/${applicationId}/withdraw`);
    return data;
  },
  async listInterviews() {
    const { data } = await apiClient.get("/student/interviews");
    return data;
  },
  async listAssessments() {
    const { data } = await apiClient.get("/student/assessments");
    return data;
  },
  async getAssessment(assessmentId) {
    const { data } = await apiClient.get(`/student/assessments/${assessmentId}`);
    return data;
  },
  async startAssessment(assessmentId) {
    const { data } = await apiClient.post(`/student/assessments/${assessmentId}/start`);
    return data;
  },
  async submitAssessment(assessmentId, answers) {
    const { data } = await apiClient.post(`/student/assessments/${assessmentId}/submit`, { answers });
    return data;
  },
  async listAssessmentAttempts() {
    const { data } = await apiClient.get("/student/assessment-attempts");
    return data;
  },
  async getAssessmentAttempt(attemptId) {
    const { data } = await apiClient.get(`/student/assessment-attempts/${attemptId}`);
    return data;
  },
};
