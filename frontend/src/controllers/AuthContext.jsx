import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { AUTH_STORAGE_KEYS } from "../models/authModel";
import { authService } from "../services/authService";

const AuthContext = createContext(null);

function readStoredUser() {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEYS.USER);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(AUTH_STORAGE_KEYS.TOKEN));
  const [user, setUser] = useState(readStoredUser);
  const [initializing, setInitializing] = useState(() => Boolean(localStorage.getItem(AUTH_STORAGE_KEYS.TOKEN)));

  const persistSession = useCallback((authPayload) => {
    localStorage.setItem(AUTH_STORAGE_KEYS.TOKEN, authPayload.access_token);
    localStorage.setItem(AUTH_STORAGE_KEYS.USER, JSON.stringify(authPayload.user));
    setToken(authPayload.access_token);
    setUser(authPayload.user);
  }, []);

  const clearSession = useCallback(() => {
    localStorage.removeItem(AUTH_STORAGE_KEYS.TOKEN);
    localStorage.removeItem(AUTH_STORAGE_KEYS.USER);
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    let active = true;

    async function hydrateUser() {
      if (!token) {
        if (active) setInitializing(false);
        return;
      }
      try {
        const freshUser = await authService.getMe();
        if (active) {
          setUser(freshUser);
          localStorage.setItem(AUTH_STORAGE_KEYS.USER, JSON.stringify(freshUser));
        }
      } catch {
        if (active) clearSession();
      } finally {
        if (active) setInitializing(false);
      }
    }

    hydrateUser();

    const handleUnauthorized = () => clearSession();
    window.addEventListener("campusconnect:unauthorized", handleUnauthorized);
    return () => {
      active = false;
      window.removeEventListener("campusconnect:unauthorized", handleUnauthorized);
    };
  }, [token, clearSession]);

  const value = useMemo(
    () => ({
      token,
      user,
      isAuthenticated: Boolean(token && user),
      initializing,
      persistSession,
      clearSession,
    }),
    [token, user, initializing, persistSession, clearSession]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside an AuthProvider");
  }
  return context;
}
