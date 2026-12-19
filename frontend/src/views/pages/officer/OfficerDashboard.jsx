import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Building2, CheckCircle2, Clock, GraduationCap } from "lucide-react";
import { useAuth } from "../../../controllers/AuthContext";
import { officerService } from "../../../services/officerService";
import { StatCard } from "../../components/StatCard";
import { StatusBadge } from "../../components/StatusBadge";
import { AnnouncementFeed } from "../../components/AnnouncementFeed";

export function OfficerDashboard() {
  const { user } = useAuth();
  const [summary, setSummary] = useState(null);

  useEffect(() => {
    let active = true;
    officerService
      .getDashboardSummary()
      .then((data) => {
        if (active) setSummary(data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Placement Cell Command Center</h1>
          <p className="page-subtitle">
            Signed in as {user?.full_name} — manage students, companies, drives, and reports.
          </p>
        </div>
        <div className="action-row">
          <Link to="/officer/students" className="btn btn-outline btn-sm">
            Verify Students
          </Link>
          <Link to="/officer/companies" className="btn btn-primary btn-sm">
            Manage Companies
          </Link>
        </div>
      </div>

      <div className="stats-grid">
        <StatCard
          title="Registered Students"
          value={summary?.total_students ?? 0}
          meta={`${summary?.verified_students ?? 0} verified`}
          icon={GraduationCap}
        />
        <StatCard
          title="Placed Students"
          value={summary?.placed_students ?? 0}
          meta="Updated by Placement Cell"
          icon={CheckCircle2}
        />
        <StatCard
          title="Verified Companies"
          value={summary?.verified_companies ?? 0}
          meta={`${summary?.total_companies ?? 0} total partners`}
          icon={Building2}
        />
        <StatCard
          title="Pending Approvals"
          value={summary?.pending_companies ?? 0}
          meta="Companies awaiting verification"
          icon={Clock}
        />
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Placement Officer Workflow Status</h2>
        </div>
        <p className="text-muted" style={{ fontSize: "0.92rem" }}>
          Manage applications and interview rounds, publish role-targeted announcements, and review
          placement outcomes in analytics.
        </p>
        <div className="action-row" style={{ marginTop: "14px" }}>
          <Link to="/officer/applications" className="btn btn-outline btn-sm">Applications &amp; Interviews</Link>
          <Link to="/officer/analytics" className="btn btn-primary btn-sm">Placement Analytics</Link>
        </div>
      </div>
      <div style={{ marginTop: "20px" }}><AnnouncementFeed /></div>
    </div>
  );
}
