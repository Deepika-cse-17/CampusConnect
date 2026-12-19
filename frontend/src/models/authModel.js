export const USER_ROLES = {
  STUDENT: "STUDENT",
  OFFICER: "OFFICER",
  COMPANY: "COMPANY",
};

export const ROLE_LABELS = {
  [USER_ROLES.STUDENT]: "Student",
  [USER_ROLES.OFFICER]: "Placement Officer",
  [USER_ROLES.COMPANY]: "Company Recruiter",
};

export const ROLE_HOME_ROUTES = {
  [USER_ROLES.STUDENT]: "/student/dashboard",
  [USER_ROLES.OFFICER]: "/officer/dashboard",
  [USER_ROLES.COMPANY]: "/company/dashboard",
};

export const AUTH_STORAGE_KEYS = {
  TOKEN: "campusconnect_token",
  USER: "campusconnect_user",
};

export const SIDEBAR_MENU_BY_ROLE = {
  [USER_ROLES.STUDENT]: [
    { label: "Dashboard", path: "/student/dashboard", icon: "LayoutDashboard" },
    { label: "My Profile & Resumes", path: "/student/profile", icon: "UserCheck" },
    { label: "Jobs & Internships", path: "/student/opportunities", icon: "Briefcase" },
    { label: "My Applications", path: "/student/applications", icon: "FileCheck2" },
    { label: "Interviews", path: "/student/interviews", icon: "CalendarClock" },
    { label: "Online Assessments", path: "/student/assessments", icon: "FileCheck2" },
  ],
  [USER_ROLES.OFFICER]: [
    { label: "Dashboard", path: "/officer/dashboard", icon: "LayoutDashboard" },
    { label: "Students", path: "/officer/students", icon: "GraduationCap" },
    { label: "Companies", path: "/officer/companies", icon: "Building2" },
    { label: "Placement Drives", path: "/officer/drives", icon: "Briefcase" },
    { label: "Applications & Interviews", path: "/officer/applications", icon: "CalendarClock" },
    { label: "Reports & Analytics", path: "/officer/analytics", icon: "BarChart3" },
    { label: "Online Assessments", path: "/officer/assessments", icon: "FileCheck2" },
  ],
  [USER_ROLES.COMPANY]: [
    { label: "Dashboard", path: "/company/dashboard", icon: "LayoutDashboard" },
    { label: "Company Profile", path: "/company/profile", icon: "Building2" },
    { label: "Job Openings", path: "/company/opportunities", icon: "Briefcase" },
    { label: "Applicants", path: "/company/applicants", icon: "Users" },
    { label: "Interviews", path: "/company/interviews", icon: "CalendarClock" },
  ],
};

export function getRoleHomeRoute(role) {
  return ROLE_HOME_ROUTES[role] || "/";
}
