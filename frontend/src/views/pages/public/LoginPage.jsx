import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuthController } from "../../../controllers/useAuthController";

export function LoginPage() {
  const { login, loading, error, setError } = useAuthController();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    await login({ email, password });
  }

  return (
    <div className="auth-page">
      <div className="card auth-card">
        <div style={{ marginBottom: "20px" }}>
          <h1 style={{ fontSize: "1.45rem", fontWeight: 800 }}>Sign in to CampusConnect</h1>
          <p className="text-muted" style={{ marginTop: "4px", fontSize: "0.92rem" }}>
            Access your Student, Placement Officer, or Company portal.
          </p>
        </div>

        {error && (
          <div className="alert alert-danger" style={{ marginBottom: "16px" }}>
            {error}
          </div>
        )}

        <form className="form-stack" onSubmit={handleSubmit}>
          <div className="form-field">
            <label className="form-label" htmlFor="login-email">
              Email Address
            </label>
            <input
              id="login-email"
              type="email"
              className="form-input"
              placeholder="name@college.edu"
              value={email}
              onChange={(e) => {
                setError("");
                setEmail(e.target.value);
              }}
              required
            />
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="login-password">
              Password
            </label>
            <input
              id="login-password"
              type="password"
              className="form-input"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => {
                setError("");
                setPassword(e.target.value);
              }}
              required
            />
          </div>

          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? "Signing in..." : "Sign In"}
          </button>
        </form>

        <p
          className="text-muted"
          style={{ marginTop: "18px", fontSize: "0.9rem", textAlign: "center" }}
        >
          New to CampusConnect?{" "}
          <Link to="/register" style={{ color: "var(--color-primary)", fontWeight: 600 }}>
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
