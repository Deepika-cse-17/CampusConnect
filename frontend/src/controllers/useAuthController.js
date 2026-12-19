import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { getRoleHomeRoute } from "../models/authModel";
import { authService } from "../services/authService";
import { useAuth } from "./AuthContext";

function extractErrorMessage(err, fallback) {
  const detail = err?.response?.data?.detail;
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail) && detail.length > 0) {
    return detail[0]?.msg || fallback;
  }
  return fallback;
}

export function useAuthController() {
  const navigate = useNavigate();
  const { persistSession, clearSession, user, isAuthenticated } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function login(credentials) {
    setLoading(true);
    setError("");
    try {
      const data = await authService.login(credentials);
      persistSession(data);
      navigate(getRoleHomeRoute(data.user.role), { replace: true });
      return true;
    } catch (err) {
      setError(extractErrorMessage(err, "Unable to sign in. Check your credentials."));
      return false;
    } finally {
      setLoading(false);
    }
  }

  async function register(payload) {
    setLoading(true);
    setError("");
    try {
      const data = await authService.register(payload);
      persistSession(data);
      navigate(getRoleHomeRoute(data.user.role), { replace: true });
      return true;
    } catch (err) {
      setError(extractErrorMessage(err, "Registration failed. Please try again."));
      return false;
    } finally {
      setLoading(false);
    }
  }

  function logout() {
    clearSession();
    navigate("/login", { replace: true });
  }

  return {
    user,
    isAuthenticated,
    loading,
    error,
    setError,
    login,
    register,
    logout,
  };
}
