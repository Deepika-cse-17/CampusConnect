import { VERIFICATION_BADGE_MAP } from "../../../models/profileModel";
import { useCompanyController } from "../../../controllers/useCompanyController";
import { StatusBadge } from "../../components/StatusBadge";

export function CompanyProfilePage() {
  const { company, form, setForm, loading, saving, error, success, saveProfile } =
    useCompanyController();

  if (loading) {
    return <div className="card">Loading company profile...</div>;
  }

  const badge = company
    ? VERIFICATION_BADGE_MAP[company.verification_status] || {
        label: company.verification_status,
        variant: "neutral",
      }
    : { label: "Not Submitted", variant: "warning" };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Company Profile</h1>
          <p className="page-subtitle">
            Complete your organization profile for Placement Cell verification.
          </p>
        </div>
        <StatusBadge label={badge.label} variant={badge.variant} />
      </div>

      {company?.verification_status === "REJECTED" && (
        <div className="alert alert-danger" style={{ marginBottom: "16px" }}>
          <strong>Verification Rejected:</strong>{" "}
          {company.verification_remarks || "Please update your profile details and resubmit."}
        </div>
      )}

      {company?.verification_status === "PENDING" && (
        <div className="alert alert-warning" style={{ marginBottom: "16px" }}>
          Your company profile is awaiting review by the Placement Officer.
        </div>
      )}

      {error && (
        <div className="alert alert-danger" style={{ marginBottom: "16px" }}>
          {error}
        </div>
      )}
      {success && (
        <div className="alert alert-success" style={{ marginBottom: "16px" }}>
          {success}
        </div>
      )}

      <div className="card" style={{ maxWidth: "780px" }}>
        <div className="card-header">
          <h2 className="card-title">Organization &amp; HR Contact Details</h2>
        </div>

        <form className="form-stack" onSubmit={saveProfile}>
          <div className="form-grid-2">
            <div className="form-field">
              <label className="form-label" htmlFor="company_name">
                Company Name
              </label>
              <input
                id="company_name"
                className="form-input"
                placeholder="e.g., Acme Cloud Systems"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
              />
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="industry">
                Industry
              </label>
              <input
                id="industry"
                className="form-input"
                placeholder="e.g., Software & Cloud"
                value={form.industry}
                onChange={(e) => setForm({ ...form, industry: e.target.value })}
                required
              />
            </div>
          </div>

          <div className="form-grid-2">
            <div className="form-field">
              <label className="form-label" htmlFor="location">
                Headquarters / Hiring Location
              </label>
              <input
                id="location"
                className="form-input"
                placeholder="e.g., Bengaluru, India"
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                required
              />
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="website">
                Company Website
              </label>
              <input
                id="website"
                type="url"
                className="form-input"
                placeholder="https://company.com"
                value={form.website}
                onChange={(e) => setForm({ ...form, website: e.target.value })}
              />
            </div>
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="description">
              About the Company
            </label>
            <textarea
              id="description"
              className="form-textarea"
              placeholder="Overview of products, culture, and campus hiring focus..."
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>

          <div className="form-grid-2">
            <div className="form-field">
              <label className="form-label" htmlFor="hr_name">
                HR Contact Name
              </label>
              <input
                id="hr_name"
                className="form-input"
                placeholder="e.g., Priya Nair"
                value={form.hr_name}
                onChange={(e) => setForm({ ...form, hr_name: e.target.value })}
                required
              />
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="hr_email">
                HR Email
              </label>
              <input
                id="hr_email"
                type="email"
                className="form-input"
                placeholder="campus-hiring@company.com"
                value={form.hr_email}
                onChange={(e) => setForm({ ...form, hr_email: e.target.value })}
                required
              />
            </div>
          </div>

          <div className="form-field" style={{ maxWidth: "340px" }}>
            <label className="form-label" htmlFor="hr_phone">
              HR Phone
            </label>
            <input
              id="hr_phone"
              className="form-input"
              placeholder="+91 9876543210"
              value={form.hr_phone}
              onChange={(e) => setForm({ ...form, hr_phone: e.target.value })}
            />
          </div>

          <div>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? "Saving..." : "Save Company Profile"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
