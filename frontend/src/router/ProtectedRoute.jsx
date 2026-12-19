import { Navigate, Outlet } from "react-router-dom";
import { getRoleHomeRoute } from "../models/authModel";
import { useAuth } from "../controllers/AuthContext";

export function ProtectedRoute({ allowedRoles }) {
  const { isAuthenticated, user, initializing } = useAuth();

  if (initializing) {
    return (
      <div className="auth-page">
        <div className="card" style={{ padding: "24px 32px" }}>
          Verifying your session...
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={getRoleHomeRoute(user.role)} replace />;
  }

  return <Outlet />;
}

export function GuestOnlyRoute() {
  const { isAuthenticated, user, initializing } = useAuth();

  if (initializing) {
    return null;
  }

  if (isAuthenticated) {
    return <Navigate to={getRoleHomeRoute(user.role)} replace />;
  }

  return <Outlet />;
}
