import { Navigate, Route, Routes } from "react-router-dom";
import { USER_ROLES } from "../models/authModel";
import { PublicLayout } from "../views/layouts/PublicLayout";
import { DashboardLayout } from "../views/layouts/DashboardLayout";
import { LandingPage } from "../views/pages/public/LandingPage";
import { LoginPage } from "../views/pages/public/LoginPage";
import { RegisterPage } from "../views/pages/public/RegisterPage";
import { StudentDashboard } from "../views/pages/student/StudentDashboard";
import { StudentProfilePage } from "../views/pages/student/StudentProfilePage";
import { OfficerDashboard } from "../views/pages/officer/OfficerDashboard";
import { OfficerStudentsPage } from "../views/pages/officer/OfficerStudentsPage";
import { OfficerCompaniesPage } from "../views/pages/officer/OfficerCompaniesPage";
import { CompanyDashboard } from "../views/pages/company/CompanyDashboard";
import { CompanyProfilePage } from "../views/pages/company/CompanyProfilePage";
import { StudentOpportunitiesPage } from "../views/pages/student/StudentOpportunitiesPage";
import { StudentApplicationsPage } from "../views/pages/student/StudentApplicationsPage";
import { OfficerDrivesPage } from "../views/pages/officer/OfficerDrivesPage";
import { CompanyOpportunitiesPage } from "../views/pages/company/CompanyOpportunitiesPage";
import { CompanyApplicantsPage } from "../views/pages/company/CompanyApplicantsPage";
import { StudentInterviewsPage } from "../views/pages/student/StudentInterviewsPage";
import { OfficerApplicationsPage } from "../views/pages/officer/OfficerApplicationsPage";
import { OfficerAnalyticsPage } from "../views/pages/officer/OfficerAnalyticsPage";
import { CompanyInterviewsPage } from "../views/pages/company/CompanyInterviewsPage";
import { StudentAssessmentsPage } from "../views/pages/student/StudentAssessmentsPage";
import { OfficerAssessmentsPage } from "../views/pages/officer/OfficerAssessmentsPage";
import { GuestOnlyRoute, ProtectedRoute } from "./ProtectedRoute";

export function AppRouter() {
  return (
    <Routes>
      {/* Public Routes */}
      <Route element={<PublicLayout />}>
        <Route path="/" element={<LandingPage />} />
        <Route element={<GuestOnlyRoute />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
        </Route>
      </Route>

      {/* Student Portal */}
      <Route element={<ProtectedRoute allowedRoles={[USER_ROLES.STUDENT]} />}>
        <Route path="/student" element={<DashboardLayout />}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<StudentDashboard />} />
          <Route path="profile" element={<StudentProfilePage />} />
          <Route
            path="opportunities"
            element={<StudentOpportunitiesPage />}
          />
          <Route
            path="applications"
            element={<StudentApplicationsPage />}
          />
          <Route path="interviews" element={<StudentInterviewsPage />} />
          <Route path="assessments" element={<StudentAssessmentsPage />} />
        </Route>
      </Route>

      {/* Placement Officer Portal */}
      <Route element={<ProtectedRoute allowedRoles={[USER_ROLES.OFFICER]} />}>
        <Route path="/officer" element={<DashboardLayout />}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<OfficerDashboard />} />
          <Route path="students" element={<OfficerStudentsPage />} />
          <Route path="companies" element={<OfficerCompaniesPage />} />
          <Route
            path="drives"
            element={<OfficerDrivesPage />}
          />
          <Route path="applications" element={<OfficerApplicationsPage />} />
          <Route path="analytics" element={<OfficerAnalyticsPage />} />
          <Route path="assessments" element={<OfficerAssessmentsPage />} />
        </Route>
      </Route>

      {/* Company Portal */}
      <Route element={<ProtectedRoute allowedRoles={[USER_ROLES.COMPANY]} />}>
        <Route path="/company" element={<DashboardLayout />}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<CompanyDashboard />} />
          <Route path="profile" element={<CompanyProfilePage />} />
          <Route
            path="opportunities"
            element={<CompanyOpportunitiesPage />}
          />
          <Route
            path="applicants"
            element={<CompanyApplicantsPage />}
          />
          <Route path="interviews" element={<CompanyInterviewsPage />} />
        </Route>
      </Route>

      {/* Catch-all */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
