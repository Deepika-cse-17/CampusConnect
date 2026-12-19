import { useEffect, useState } from "react";
import { CheckCircle2, Plus, Search, XCircle } from "lucide-react";
import { EMPTY_COMPANY_PROFILE, VERIFICATION_BADGE_MAP } from "../../../models/profileModel";
import { useOfficerController } from "../../../controllers/useOfficerController";
import { Modal } from "../../components/Modal";
import { StatusBadge } from "../../components/StatusBadge";

export function OfficerCompaniesPage() {
  const {
    companies,
    loading,
    saving,
    error,
    success,
    fetchCompanies,
    addVerifiedCompany,
    decideCompanyVerification,
  } = useOfficerController();

  const [filters, setFilters] = useState({ search: "", verification_status: "" });
  const [showAddModal, setShowAddModal] = useState(false);
  const [newCompany, setNewCompany] = useState({ ...EMPTY_COMPANY_PROFILE });

  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectRemarks, setRejectRemarks] = useState("");

  useEffect(() => {
    fetchCompanies(filters);
  }, [fetchCompanies]);

  function handleFilterSubmit(event) {
    event.preventDefault();
    fetchCompanies(filters);
  }

  async function handleCreateCompany(event) {
    event.preventDefault();
    const ok = await addVerifiedCompany({
      name: newCompany.name,
      industry: newCompany.industry,
      website: newCompany.website || null,
      location: newCompany.location,
      description: newCompany.description || null,
      hr_name: newCompany.hr_name,
      hr_email: newCompany.hr_email,
      hr_phone: newCompany.hr_phone || null,
    });
    if (ok) {
      setNewCompany({ ...EMPTY_COMPANY_PROFILE });
      setShowAddModal(false);
    }
  }

  async function handleRejectSubmit(event) {
    event.preventDefault();
    if (!rejectTarget) return;
    const ok = await decideCompanyVerification(rejectTarget.id, "REJECTED", rejectRemarks);
    if (ok) {
      setRejectTarget(null);
      setRejectRemarks("");
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Company Directory &amp; Verification</h1>
          <p className="page-subtitle">
            Verify registered hiring partners or onboard verified companies directly.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => setShowAddModal(true)}
        >
          <Plus size={16} />
          Add Verified Company
        </button>
      </div>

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

      <div className="card">
        <form className="filter-bar" onSubmit={handleFilterSubmit}>
          <input
            className="form-input"
            placeholder="Search company, industry, HR..."
            value={filters.search}
            onChange={(e) => setFilters({ ...filters, search: e.target.value })}
          />
          <select
            className="form-select"
            value={filters.verification_status}
            onChange={(e) =>
              setFilters({ ...filters, verification_status: e.target.value })
            }
          >
            <option value="">All Statuses</option>
            <option value="PENDING">Pending Review</option>
            <option value="VERIFIED">Verified</option>
            <option value="REJECTED">Rejected</option>
          </select>
          <button type="submit" className="btn btn-primary btn-sm">
            <Search size={15} />
            Filter
          </button>
        </form>

        {loading ? (
          <div className="empty-state">Loading companies...</div>
        ) : companies.length === 0 ? (
          <div className="empty-state">No companies found matching your filters.</div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Company</th>
                  <th>Industry &amp; Location</th>
                  <th>HR Contact</th>
                  <th>Verification</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {companies.map((company) => {
                  const badge = VERIFICATION_BADGE_MAP[company.verification_status] || {
                    label: company.verification_status,
                    variant: "neutral",
                  };

                  return (
                    <tr key={company.id}>
                      <td>
                        <div style={{ fontWeight: 600 }}>{company.name}</div>
                        {company.website && (
                          <a
                            href={company.website}
                            target="_blank"
                            rel="noreferrer"
                            className="text-subtle"
                            style={{ fontSize: "0.8rem", textDecoration: "underline" }}
                          >
                            {company.website}
                          </a>
                        )}
                      </td>
                      <td>
                        <div>{company.industry}</div>
                        <div className="text-subtle" style={{ fontSize: "0.8rem" }}>
                          {company.location}
                        </div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 500 }}>{company.hr_name}</div>
                        <div className="text-subtle" style={{ fontSize: "0.8rem" }}>
                          {company.hr_email}
                        </div>
                      </td>
                      <td>
                        <StatusBadge label={badge.label} variant={badge.variant} />
                        {company.verification_remarks && (
                          <div className="text-subtle" style={{ fontSize: "0.78rem", marginTop: "4px" }}>
                            {company.verification_remarks}
                          </div>
                        )}
                      </td>
                      <td>
                        <div className="action-row">
                          {company.verification_status !== "VERIFIED" && (
                            <button
                              type="button"
                              className="btn btn-success btn-sm"
                              onClick={() =>
                                decideCompanyVerification(
                                  company.id,
                                  "VERIFIED",
                                  "Verified by Placement Cell."
                                )
                              }
                            >
                              <CheckCircle2 size={14} />
                              Approve
                            </button>
                          )}
                          {company.verification_status !== "REJECTED" && (
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              onClick={() => {
                                setRejectTarget(company);
                                setRejectRemarks("");
                              }}
                            >
                              <XCircle size={14} />
                              Reject
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add Verified Company Modal */}
      <Modal
        isOpen={showAddModal}
        title="Add Verified Company"
        onClose={() => setShowAddModal(false)}
      >
        <form className="form-stack" onSubmit={handleCreateCompany}>
          <div className="form-grid-2">
            <div className="form-field">
              <label className="form-label">Company Name</label>
              <input
                className="form-input"
                value={newCompany.name}
                onChange={(e) => setNewCompany({ ...newCompany, name: e.target.value })}
                required
              />
            </div>
            <div className="form-field">
              <label className="form-label">Industry</label>
              <input
                className="form-input"
                value={newCompany.industry}
                onChange={(e) => setNewCompany({ ...newCompany, industry: e.target.value })}
                required
              />
            </div>
          </div>

          <div className="form-grid-2">
            <div className="form-field">
              <label className="form-label">Location</label>
              <input
                className="form-input"
                value={newCompany.location}
                onChange={(e) => setNewCompany({ ...newCompany, location: e.target.value })}
                required
              />
            </div>
            <div className="form-field">
              <label className="form-label">Website</label>
              <input
                type="url"
                className="form-input"
                placeholder="https://company.com"
                value={newCompany.website}
                onChange={(e) => setNewCompany({ ...newCompany, website: e.target.value })}
              />
            </div>
          </div>

          <div className="form-grid-2">
            <div className="form-field">
              <label className="form-label">HR Name</label>
              <input
                className="form-input"
                value={newCompany.hr_name}
                onChange={(e) => setNewCompany({ ...newCompany, hr_name: e.target.value })}
                required
              />
            </div>
            <div className="form-field">
              <label className="form-label">HR Email</label>
              <input
                type="email"
                className="form-input"
                value={newCompany.hr_email}
                onChange={(e) => setNewCompany({ ...newCompany, hr_email: e.target.value })}
                required
              />
            </div>
          </div>

          <div className="form-field">
            <label className="form-label">HR Phone</label>
            <input
              className="form-input"
              value={newCompany.hr_phone}
              onChange={(e) => setNewCompany({ ...newCompany, hr_phone: e.target.value })}
            />
          </div>

          <div className="form-field">
            <label className="form-label">Description</label>
            <textarea
              className="form-textarea"
              value={newCompany.description}
              onChange={(e) => setNewCompany({ ...newCompany, description: e.target.value })}
            />
          </div>

          <div className="action-row" style={{ justifyContent: "flex-end" }}>
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => setShowAddModal(false)}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? "Creating..." : "Create & Verify"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Reject Reason Modal */}
      <Modal
        isOpen={Boolean(rejectTarget)}
        title={`Reject ${rejectTarget?.name || "Company"}`}
        onClose={() => setRejectTarget(null)}
      >
        <form className="form-stack" onSubmit={handleRejectSubmit}>
          <div className="form-field">
            <label className="form-label">Reason / Remarks</label>
            <textarea
              className="form-textarea"
              placeholder="Explain what needs correction before verification..."
              value={rejectRemarks}
              onChange={(e) => setRejectRemarks(e.target.value)}
              required
            />
          </div>
          <div className="action-row" style={{ justifyContent: "flex-end" }}>
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => setRejectTarget(null)}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-danger" disabled={saving}>
              {saving ? "Rejecting..." : "Confirm Rejection"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
