import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { companyService } from "../../../services/companyService";
import { Modal } from "../../components/Modal";
import { StatusBadge } from "../../components/StatusBadge";

const EMPTY_FORM = {
  title: "",
  opportunity_type: "FULL_TIME",
  description: "",
  location: "",
  work_mode: "ONSITE",
  ctc_lpa: "",
  stipend_monthly: "",
  min_cgpa: "0",
  allowed_departments: "",
  max_backlogs: "0",
  graduation_year: String(new Date().getFullYear() + 1),
  application_deadline: "",
};

function getErrorMessage(error, fallback) {
  const detail = error.response?.data?.detail;
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) {
    return detail.map((item) => {
      const field = item.loc?.slice(1).join(".");
      return field ? `${field}: ${item.msg}` : item.msg;
    }).join("; ");
  }
  return fallback;
}

export function CompanyOpportunitiesPage() {
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [form, setForm] = useState({ ...EMPTY_FORM });

  async function load() {
    try {
      setItems(await companyService.listOpportunities());
      setError("");
    } catch (requestError) {
      setError(getErrorMessage(requestError, "Could not load opportunities."));
    }
  }

  useEffect(() => { load(); }, []);

  async function submit(event) {
    event.preventDefault();
    setError("");
    setNotice("");
    try {
      await companyService.createOpportunity({
        ...form,
        ctc_lpa: form.ctc_lpa ? Number(form.ctc_lpa) : null,
        stipend_monthly: form.stipend_monthly ? Number(form.stipend_monthly) : null,
        min_cgpa: Number(form.min_cgpa),
        max_backlogs: Number(form.max_backlogs),
        graduation_year: Number(form.graduation_year),
        application_deadline: new Date(form.application_deadline).toISOString(),
        allowed_departments: form.allowed_departments
          ? form.allowed_departments.split(",").map((item) => item.trim()).filter(Boolean)
          : [],
      });
      setForm({ ...EMPTY_FORM });
      setOpen(false);
      setNotice("Opportunity submitted for officer approval.");
      await load();
    } catch (requestError) {
      setError(getErrorMessage(requestError, "Could not submit opportunity."));
    }
  }

  function updateField(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Job &amp; Internship Openings</h1>
          <p className="page-subtitle">Submit opportunities with eligibility rules.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setOpen(true)}>
          <Plus size={16} /> New Opportunity
        </button>
      </div>
      {error && <div className="alert alert-danger" style={{ marginBottom: "16px" }}>{error}</div>}
      {notice && <div className="alert alert-success" style={{ marginBottom: "16px" }}>{notice}</div>}

      <div className="grid-2">
        {items.map((item) => (
          <div className="card" key={item.id}>
            <div className="card-header">
              <h2 className="card-title">{item.title}</h2>
              <StatusBadge
                label={item.approval_status}
                variant={item.approval_status === "PUBLISHED" ? "success" : "warning"}
              />
            </div>
            <p>{item.location} · {item.work_mode}</p>
            <p className="text-subtle">
              Min CGPA {item.min_cgpa} · Max Backlogs {item.max_backlogs} · Graduation {item.graduation_year}
            </p>
          </div>
        ))}
        {items.length === 0 && <div className="card">No opportunities submitted yet.</div>}
      </div>

      <Modal isOpen={open} title="Submit Opportunity" onClose={() => setOpen(false)}>
        <form className="form-stack" onSubmit={submit}>
          <div className="form-field">
            <label className="form-label" htmlFor="opportunity-title">Title</label>
            <input id="opportunity-title" name="title" className="form-input" minLength={3} maxLength={160} value={form.title} onChange={updateField} required />
          </div>
          <div className="form-grid-2">
            <div className="form-field">
              <label className="form-label" htmlFor="opportunity-type">Opportunity type</label>
              <select id="opportunity-type" name="opportunity_type" className="form-select" value={form.opportunity_type} onChange={updateField} required>
                <option value="FULL_TIME">Full time</option>
                <option value="INTERNSHIP">Internship</option>
              </select>
            </div>
            <div className="form-field">
              <label className="form-label" htmlFor="work-mode">Work mode</label>
              <select id="work-mode" name="work_mode" className="form-select" value={form.work_mode} onChange={updateField} required>
                <option value="ONSITE">Onsite</option>
                <option value="HYBRID">Hybrid</option>
                <option value="REMOTE">Remote</option>
              </select>
            </div>
          </div>
          <div className="form-field">
            <label className="form-label" htmlFor="opportunity-description">Description (at least 10 characters)</label>
            <textarea id="opportunity-description" name="description" className="form-textarea" minLength={10} maxLength={5000} value={form.description} onChange={updateField} required />
          </div>
          <div className="form-grid-2">
            <div className="form-field">
              <label className="form-label" htmlFor="opportunity-location">Location</label>
              <input id="opportunity-location" name="location" className="form-input" minLength={2} maxLength={120} value={form.location} onChange={updateField} required />
            </div>
            <div className="form-field">
              <label className="form-label" htmlFor="application-deadline">Application deadline</label>
              <input id="application-deadline" name="application_deadline" className="form-input" type="datetime-local" value={form.application_deadline} onChange={updateField} required />
            </div>
            <div className="form-field">
              <label className="form-label" htmlFor="min-cgpa">Minimum CGPA (0–10)</label>
              <input id="min-cgpa" name="min_cgpa" className="form-input" type="number" min="0" max="10" step="0.01" value={form.min_cgpa} onChange={updateField} required />
            </div>
            <div className="form-field">
              <label className="form-label" htmlFor="max-backlogs">Maximum active backlogs</label>
              <input id="max-backlogs" name="max_backlogs" className="form-input" type="number" min="0" step="1" value={form.max_backlogs} onChange={updateField} required />
            </div>
            <div className="form-field">
              <label className="form-label" htmlFor="graduation-year">Graduation year (2020–2035)</label>
              <input id="graduation-year" name="graduation_year" className="form-input" type="number" min="2020" max="2035" step="1" value={form.graduation_year} onChange={updateField} required />
            </div>
            <div className="form-field">
              <label className="form-label" htmlFor="ctc-lpa">CTC (LPA, optional)</label>
              <input id="ctc-lpa" name="ctc_lpa" className="form-input" type="number" min="0" step="0.01" value={form.ctc_lpa} onChange={updateField} />
            </div>
            <div className="form-field">
              <label className="form-label" htmlFor="stipend">Monthly stipend (optional)</label>
              <input id="stipend" name="stipend_monthly" className="form-input" type="number" min="0" step="0.01" value={form.stipend_monthly} onChange={updateField} />
            </div>
            <div className="form-field">
              <label className="form-label" htmlFor="allowed-departments">Allowed departments (comma-separated, optional)</label>
              <input id="allowed-departments" name="allowed_departments" className="form-input" placeholder="Computer Science & Engineering, Information Technology" value={form.allowed_departments} onChange={updateField} />
            </div>
          </div>
          <button className="btn btn-primary">Submit Opportunity</button>
        </form>
      </Modal>
    </div>
  );
}
