import { Link } from "react-router-dom";
import { ArrowRight, Building2, CheckCircle2, GraduationCap, ShieldCheck } from "lucide-react";
import { getRoleHomeRoute } from "../../../models/authModel";
import { useAuth } from "../../../controllers/AuthContext";

export function LandingPage() {
  const { isAuthenticated, user } = useAuth();

  return (
    <div>
      <section className="hero">
        <div className="container hero-grid">
          <div>
            <span className="badge badge-primary">Campus Placement &amp; Internship Hub</span>
            <h1 className="hero-title">
              Connecting Students, Placement Cells &amp; Hiring Partners in One Platform.
            </h1>
            <p className="hero-desc">
              CampusConnect streamlines verified job discovery, automated eligibility checks,
              recruitment drives, interview scheduling, and placement analytics for your entire
              institution.
            </p>
            <div className="hero-actions">
              {isAuthenticated ? (
                <Link to={getRoleHomeRoute(user.role)} className="btn btn-primary">
                  Go to Dashboard
                  <ArrowRight size={17} />
                </Link>
              ) : (
                <>
                  <Link to="/register" className="btn btn-primary">
                    Create Account
                    <ArrowRight size={17} />
                  </Link>
                  <Link to="/login" className="btn btn-outline">
                    Sign In
                  </Link>
                </>
              )}
            </div>
          </div>

          <div className="card landing-brand-card" style={{ padding: "24px", boxShadow: "var(--shadow-md)" }}>
            <img
              src="/campusconnect-logo.png"
              alt="CampusConnect - Learn, Connect, Grow"
              className="landing-brand-logo"
            />
            <div className="card-header" style={{ marginTop: "8px" }}>
              <span className="card-title">Placement Cycle Highlights</span>
              <span className="badge badge-success">Active Portal</span>
            </div>
            <div className="form-stack" style={{ gap: "14px" }}>
              {[
                "Verified campus drives & internship opportunities",
                "Real-time CGPA, department & backlog eligibility",
                "Unified application tracking & interview schedules",
                "Role-based portals with JWT security",
              ].map((item) => (
                <div key={item} style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                  <CheckCircle2 size={18} color="var(--color-secondary)" />
                  <span style={{ fontSize: "0.94rem", color: "var(--color-text-muted)" }}>
                    {item}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <h2 className="section-heading">Built for Every Campus Stakeholder</h2>
          <p className="text-muted">
            Dedicated workflows tailored for students, placement officers, and recruiting
            companies.
          </p>

          <div className="role-cards">
            <div className="card">
              <div className="stat-icon" style={{ marginBottom: "14px" }}>
                <GraduationCap size={20} />
              </div>
              <h3 className="card-title" style={{ marginBottom: "8px" }}>
                Students
              </h3>
              <p className="text-muted" style={{ fontSize: "0.92rem" }}>
                Build your academic profile, manage resumes, verify eligibility instantly, apply to
                campus drives, and follow every interview round.
              </p>
            </div>

            <div className="card">
              <div
                className="stat-icon"
                style={{
                  marginBottom: "14px",
                  background: "var(--color-secondary-soft)",
                  color: "var(--color-secondary)",
                }}
              >
                <ShieldCheck size={20} />
              </div>
              <h3 className="card-title" style={{ marginBottom: "8px" }}>
                Placement Officers
              </h3>
              <p className="text-muted" style={{ fontSize: "0.92rem" }}>
                Verify students and companies, launch placement drives, set eligibility rules,
                coordinate schedules, and track placement statistics.
              </p>
            </div>

            <div className="card">
              <div className="stat-icon" style={{ marginBottom: "14px" }}>
                <Building2 size={20} />
              </div>
              <h3 className="card-title" style={{ marginBottom: "8px" }}>
                Companies
              </h3>
              <p className="text-muted" style={{ fontSize: "0.92rem" }}>
                Publish verified job and internship openings, review eligible applicants, shortlist
                top candidates, and update hiring progress.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
