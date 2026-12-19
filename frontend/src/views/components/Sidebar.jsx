import { NavLink } from "react-router-dom";
import {
  BarChart3,
  Briefcase,
  Building2,
  CalendarClock,
  FileCheck2,
  GraduationCap,
  LayoutDashboard,
  UserCheck,
  Users,
} from "lucide-react";
import { ROLE_LABELS, SIDEBAR_MENU_BY_ROLE } from "../../models/authModel";
import { useAuth } from "../../controllers/AuthContext";

const ICON_MAP = {
  LayoutDashboard,
  UserCheck,
  Briefcase,
  FileCheck2,
  CalendarClock,
  GraduationCap,
  Building2,
  BarChart3,
  Users,
};

export function Sidebar({ isOpen, onClose }) {
  const { user } = useAuth();
  const menuItems = SIDEBAR_MENU_BY_ROLE[user?.role] || [];

  return (
    <aside className={`sidebar ${isOpen ? "open" : ""}`}>
      <div>
        <div className="sidebar-section-label">
          {ROLE_LABELS[user?.role] || "Workspace"} Menu
        </div>
        <nav className="sidebar-nav">
          {menuItems.map((item) => {
            const Icon = ICON_MAP[item.icon] || LayoutDashboard;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={onClose}
                className={({ isActive }) => `sidebar-link ${isActive ? "active" : ""}`}
              >
                <Icon size={17} />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>

      <div className="sidebar-footer">
        <img
          src="/campusconnect-logo.png"
          alt="CampusConnect"
          className="sidebar-brand-logo"
        />
        <div className="text-subtle">
          Placement &amp; Internship Portal
        </div>
      </div>
    </aside>
  );
}
