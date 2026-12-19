import { useState } from "react";
import { Link } from "react-router-dom";
import { USER_ROLES } from "../../../models/authModel";
import { useAuthController } from "../../../controllers/useAuthController";

export function RegisterPage() {
  const { register, loading, error, setError } = useAuthController();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState(USER_ROLES.STUDENT);

  async function handleSubmit(event) {
    event.preventDefault();
    await register({
      full_name: fullName,
      email,
      password,
      role,
    });
  }

  return (
    <div className="auth-page">
      <div className="card auth-card">
        <div style={{ marginBottom: "20px" }}>
          <h1 style={{ fontSize: "1.45rem", fontWeight: 800 }}>Create Your Account</h1>
          <p className="text-muted" style={{ marginTop: "4px", fontSize: "0.92rem" }}>
            Join CampusConnect as a student or hiring company.
          </p>
        </div>

        {error && (
          <div className="alert alert-danger" style={{ marginBottom: "16px" }}>
            {error}
          </div>
        )}

        <form className="form-stack" onSubmit={handleSubmit}>
          <div className="form-field">
            <span className="form-label">I am registering as</span>
            <div className="role-toggle">
              <button
                type="button"
                className={`role-option ${role === USER_ROLES.STUDENT ? "selected" : ""}`}
                onClick={() => setRole(USER_ROLES.STUDENT)}
              >
                Student
              </button>
              <button
                type="button"
                className={`role-option ${role === USER_ROLES.COMPANY ? "selected" : ""}`}
                onClick={() => setRole(USER_ROLES.COMPANY)}
              >
                Company
              </button>
            </div>
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="reg-name">
              {role === USER_ROLES.COMPANY ? "Recruiter / Contact Name" : "Full Name"}
            </label>
            <input
              id="reg-name"
              type="text"
              className="form-input"
              placeholder={role === USER_ROLES.COMPANY ? "e.g., Priya Nair" : "e.g., Aarav Sharma"}
              value={fullName}
              onChange={(e) => {
                setError("");
                setFullName(e.target.value);
              }}
              minLength={2}
              required
            />
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="reg-email">
              Email Address
            </label>
            <input
              id="reg-email"
              type="email"
              className="form-input"
              placeholder={role === USER_ROLES.COMPANY ? "hr@company.com" : "student@college.edu"}
              value={email}
              onChange={(e) => {
                setError("");
                setEmail(e.target.value);
              }}
              required
            />
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="reg-password">
              Password
            </label>
            <input
              id="reg-password"
              type="password"
              className="form-input"
              placeholder="Minimum 8 characters"
              value={password}
              onChange={(e) => {
                setError("");
                setPassword(e.target.value);
              }}
              minLength={8}
              maxLength={72}
              required
            />
          </div>

          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? "Creating account..." : "Create Account"}
          </button>
        </form>

        <p
          className="text-muted"
          style={{ marginTop: "18px", fontSize: "0.9rem", textAlign: "center" }}
        >
          Already have an account?{" "}
          <Link to="/login" style={{ color: "var(--color-primary)", fontWeight: 600 }}>
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
