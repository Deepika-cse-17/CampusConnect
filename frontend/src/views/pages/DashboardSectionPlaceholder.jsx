import { StatusBadge } from "../components/StatusBadge";

export function DashboardSectionPlaceholder({ title, description }) {
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">{title}</h1>
          <p className="page-subtitle">{description}</p>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Module Scheduled</h2>
          <StatusBadge label="Foundation Ready" variant="neutral" />
        </div>
        <p className="text-muted" style={{ fontSize: "0.93rem" }}>
          This route is available with role-based access. API integration and interactive
          tools for <strong>{title}</strong> can be configured here.
        </p>
      </div>
    </div>
  );
}
