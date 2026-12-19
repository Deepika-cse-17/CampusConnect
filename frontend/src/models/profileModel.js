export const DEPARTMENTS = [
  "Computer Science & Engineering",
  "Information Technology",
  "Electronics & Communication",
  "Electrical Engineering",
  "Mechanical Engineering",
  "Civil Engineering",
  "Artificial Intelligence & Data Science",
];

export const VERIFICATION_STATUS = {
  PENDING: "PENDING",
  VERIFIED: "VERIFIED",
  REJECTED: "REJECTED",
};

export const PLACEMENT_STATUS = {
  UNPLACED: "UNPLACED",
  PLACED: "PLACED",
};

export const VERIFICATION_BADGE_MAP = {
  [VERIFICATION_STATUS.VERIFIED]: { label: "Verified", variant: "success" },
  [VERIFICATION_STATUS.PENDING]: { label: "Pending Review", variant: "warning" },
  [VERIFICATION_STATUS.REJECTED]: { label: "Rejected", variant: "danger" },
};

export const PLACEMENT_BADGE_MAP = {
  [PLACEMENT_STATUS.PLACED]: { label: "Placed", variant: "success" },
  [PLACEMENT_STATUS.UNPLACED]: { label: "Unplaced", variant: "neutral" },
};

export const EMPTY_STUDENT_PROFILE = {
  roll_number: "",
  department: DEPARTMENTS[0],
  graduation_year: new Date().getFullYear() + 1,
  cgpa: "",
  active_backlogs: 0,
  phone: "",
  skillsText: "",
  linkedin_url: "",
  github_url: "",
};

export const EMPTY_COMPANY_PROFILE = {
  name: "",
  industry: "",
  website: "",
  location: "",
  description: "",
  hr_name: "",
  hr_email: "",
  hr_phone: "",
};

export function formatFileSize(bytes) {
  if (!bytes && bytes !== 0) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function extractApiError(err, fallback = "Something went wrong.") {
  const detail = err?.response?.data?.detail;
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail) && detail.length > 0) {
    return detail[0]?.msg || fallback;
  }
  return fallback;
}
