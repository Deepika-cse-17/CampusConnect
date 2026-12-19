import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Briefcase, Building2, CalendarClock, Users } from "lucide-react";
import { useAuth } from "../../../controllers/AuthContext";
import { VERIFICATION_BADGE_MAP } from "../../../models/profileModel";
import { companyService } from "../../../services/companyService";
import { StatCard } from "../../components/StatCard";
import { StatusBadge } from "../../components/StatusBadge";
import { AnnouncementFeed } from "../../components/AnnouncementFeed";

export function CompanyDashboard() {
  const { user } = useAuth();
  const [summary, setSummary] = useState(null);
  const [openingCount, setOpeningCount] = useState(0);
  const [applicantCount, setApplicantCount] = useState(0);
  const [interviewCount, setInterviewCount] = useState(0);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    let active = true;
    companyService
      .getDashboardSummary()
      .then((data) => {
        if (active) setSummary(data);
      })
      .catch((error) => { if (active) setLoadError(error.response?.data?.detail || "Could not load company dashboard."); });
    Promise.all([
      companyService.listOpportunities(),
      companyService.listApplicants(),
      companyService.listInterviews(),
    ]).then(([openings, applicants, interviews]) => {
      if (!active) return;
      setOpeningCount(openings.length);
      setApplicantCount(applicants.length);
      setInterviewCount(interviews.length);
    }).catch((error) => { if (active) setLoadError(error.response?.data?.detail || "Could not load recruitment summary."); });
    return () => {
      active = false;
    };
  }, []);

  const badge = summary?.verification_status
    ? VERIFICATION_BADGE_MAP[summary.verification_status] || {
        label: summary.verification_status,
        variant: "neutral",
      }
    : { label: "Profile Not Submitted", variant: "warning" };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">
            {summary?.company_name ? `${summary.company_name} Portal` : "Company Recruitment Portal"}
          </h1>
          <p className="page-subtitle">
            Welcome, {user?.full_name}. Manage your company profile, openings, and applicants.
          </p>
        </div>
        <Link to="/company/profile" className="btn btn-primary btn-sm">
          {summary?.has_profile ? "Edit Company Profile" : "Complete Company Profile"}
        </Link>
      </div>

      {loadError && <div className="alert alert-danger" style={{ marginBottom: "16px" }}>{loadError}</div>}
      {!summary?.has_profile && (
        <div className="alert alert-warning" style={{ marginBottom: "20px" }}>
          Complete your company profile so the Placement Officer can verify your organization.
        </div>
      )}

      {summary?.verification_status === "REJECTED" && (
        <div className="alert alert-danger" style={{ marginBottom: "20px" }}>
          <strong>Verification Rejected:</strong>{" "}
          {summary.verification_remarks || "Update your company profile and resubmit."}
        </div>
      )}

      <div className="stats-grid">
        <StatCard
          title="Company Verification"
          value={badge.label}
          meta={summary?.company_name || "Submit company details"}
          icon={Building2}
        />
        <StatCard
          title="Posted Openings"
          value={openingCount}
          meta="Review openings and approval status"
          icon={Briefcase}
        />
        <StatCard
          title="Eligible Applicants"
          value={applicantCount}
          meta="Review candidate applications"
          icon={Users}
        />
        <StatCard
          title="Scheduled Rounds"
          value={interviewCount}
          meta="Open interview schedule"
          icon={CalendarClock}
        />
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Verification Status</h2>
          <StatusBadge label={badge.label} variant={badge.variant} />
        </div>
        <p className="text-muted" style={{ fontSize: "0.92rem" }}>
          Once your company profile is verified by the Placement Cell, you will be able to submit
          job and internship opportunities, review applicants, and coordinate interview rounds.
        </p>
      </div>
      <div className="action-row" style={{ marginBottom: "20px" }}>
        <Link to="/company/interviews" className="btn btn-outline btn-sm">Manage Interviews</Link>
      </div>
      <AnnouncementFeed />
    </div>
  );
}
