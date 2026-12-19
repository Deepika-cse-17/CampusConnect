import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Briefcase, CalendarClock, FileCheck2, UserCheck } from "lucide-react";
import { useAuth } from "../../../controllers/AuthContext";
import { studentService } from "../../../services/studentService";
import { StatCard } from "../../components/StatCard";
import { StatusBadge } from "../../components/StatusBadge";
import { AnnouncementFeed } from "../../components/AnnouncementFeed";

export function StudentDashboard() {
  const { user } = useAuth();
  const [summary, setSummary] = useState(null);
  const [interviewCount, setInterviewCount] = useState(0);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    let active = true;
    studentService
      .getDashboardSummary()
      .then((data) => {
        if (active) setSummary(data);
      })
      .catch((error) => { if (active) setLoadError(error.response?.data?.detail || "Could not load dashboard summary."); });
    studentService.listInterviews()
      .then((items) => { if (active) setInterviewCount(items.length); })
      .catch((error) => { if (active) setLoadError(error.response?.data?.detail || "Could not load interview schedule."); });
    return () => {
      active = false;
    };
  }, []);

  const profileStatusLabel = !summary?.has_profile
    ? "Incomplete"
    : summary.is_verified
      ? "Verified"
      : "Pending Review";

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Welcome, {user?.full_name}</h1>
          <p className="page-subtitle">
            Track eligible campus drives, resumes, and upcoming interview rounds.
          </p>
        </div>
        <Link to="/student/profile" className="btn btn-primary btn-sm">
          {summary?.has_profile ? "Manage Profile & Resumes" : "Complete Student Profile"}
        </Link>
      </div>

      {loadError && <div className="alert alert-danger" style={{ marginBottom: "16px" }}>{loadError}</div>}
      {!summary?.has_profile && (
        <div className="alert alert-warning" style={{ marginBottom: "20px" }}>
          Complete your academic profile and upload a PDF resume so the Placement Cell can verify
          your account for upcoming drives.
        </div>
      )}

      <div className="stats-grid">
        <StatCard
          title="Profile Verification"
          value={profileStatusLabel}
          meta={summary?.department || "Add academic details"}
          icon={UserCheck}
        />
        <StatCard
          title="Uploaded Resumes"
          value={summary?.resume_count ?? 0}
          meta="Manage PDFs in Profile"
          icon={FileCheck2}
        />
        <StatCard
          title="Current CGPA"
          value={summary?.cgpa ?? "—"}
          meta={summary?.placement_status || "UNPLACED"}
          icon={Briefcase}
        />
        <StatCard
          title="Interviews"
          value={interviewCount}
          meta="Open your interview schedule"
          icon={CalendarClock}
        />
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Next Steps</h2>
          </div>
          <p className="text-muted" style={{ fontSize: "0.92rem" }}>
            Keep your CGPA, active backlogs, skills, and default resume up to date. Check
            opportunities for eligibility and use your interview schedule to track upcoming rounds.
          </p>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Account Summary</h2>
            <StatusBadge label="Active" variant="success" />
          </div>
          <div className="table-wrap">
            <table className="table">
              <tbody>
                <tr>
                  <td className="text-muted">Full Name</td>
                  <td style={{ fontWeight: 600 }}>{user?.full_name}</td>
                </tr>
                <tr>
                  <td className="text-muted">Email</td>
                  <td>{user?.email}</td>
                </tr>
                <tr>
                  <td className="text-muted">Role</td>
                  <td>{user?.role}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
      <div style={{ marginTop: "20px" }}><AnnouncementFeed /></div>
    </div>
  );
}
