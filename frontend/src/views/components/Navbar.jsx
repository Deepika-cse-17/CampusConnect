import { Link } from "react-router-dom";
import { LogOut, Menu, X } from "lucide-react";
import { ROLE_LABELS, getRoleHomeRoute } from "../../models/authModel";
import { useAuthController } from "../../controllers/useAuthController";

export function Navbar({ onToggleSidebar, sidebarOpen, showSidebarToggle = false }) {
  const { user, isAuthenticated, logout } = useAuthController();

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          {showSidebarToggle && (
            <button
              type="button"
              className="mobile-menu-btn"
              onClick={onToggleSidebar}
              aria-label="Toggle navigation menu"
            >
              {sidebarOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          )}
          <Link to={isAuthenticated ? getRoleHomeRoute(user.role) : "/"} className="brand">
            <img
              src="/campusconnect-logo.png"
              alt="CampusConnect"
              className="brand-logo"
            />
          </Link>
        </div>

        <nav className="navbar-actions">
          {isAuthenticated ? (
            <>
              <span className="badge badge-primary">{ROLE_LABELS[user.role]}</span>
              <span className="text-muted" style={{ fontSize: "0.9rem", fontWeight: 500 }}>
                {user.full_name}
              </span>
              <button type="button" className="btn btn-outline btn-sm" onClick={logout}>
                <LogOut size={15} />
                Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn-ghost btn-sm">
                Sign In
              </Link>
              <Link to="/register" className="btn btn-primary btn-sm">
                Get Started
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
