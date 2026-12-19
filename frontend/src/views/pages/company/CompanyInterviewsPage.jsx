import { useEffect, useState } from "react";
import { companyService } from "../../../services/companyService";
import { StatusBadge } from "../../components/StatusBadge";

const EMPTY_FORM = {
  round_name: "Interview Round",
  interview_mode: "ONLINE",
  scheduled_at: "",
  duration_minutes: "60",
  location_or_link: "",
};

export function CompanyInterviewsPage() {
  const [interviews, setInterviews] = useState([]);
  const [applications, setApplications] = useState([]);
  const [selectedApplication, setSelectedApplication] = useState("");
  const [form, setForm] = useState({ ...EMPTY_FORM });
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function load() {
    try {
      const [interviewData, applicantData] = await Promise.all([
        companyService.listInterviews(),
        companyService.listApplicants(),
      ]);
      setInterviews(interviewData);
      setApplications(applicantData.filter((app) => !["REJECTED", "WITHDRAWN"].includes(app.status)));
      setError("");
    } catch (requestError) {
      setError(requestError.response?.data?.detail || "Could not load interview data.");
    }
  }
  useEffect(() => { load(); }, []);

  async function schedule(event) {
    event.preventDefault();
    try {
      await companyService.scheduleInterview({
        application_id: Number(selectedApplication),
        ...form,
        scheduled_at: new Date(form.scheduled_at).toISOString(),
        duration_minutes: Number(form.duration_minutes),
      });
      setNotice("Interview scheduled.");
      setSelectedApplication("");
      setForm({ ...EMPTY_FORM });
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.detail || "Could not schedule interview.");
    }
  }

  async function updateInterview(id, status) {
    try {
      await companyService.updateInterview(id, { status });
      setNotice(`Interview marked ${status.toLowerCase()}.`);
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.detail || "Could not update interview.");
    }
  }

  return (
    <div>
      <div className="page-header"><div><h1 className="page-title">Interview Schedule</h1><p className="page-subtitle">Coordinate interview rounds with your applicants.</p></div></div>
      {error && <div className="alert alert-danger" style={{ marginBottom: "12px" }}>{error}</div>}
      {notice && <div className="alert alert-success" style={{ marginBottom: "12px" }}>{notice}</div>}
      <section className="card" style={{ marginBottom: "20px" }}>
        <div className="card-header"><h2 className="card-title">Schedule a Round</h2></div>
        <form className="form-stack" onSubmit={schedule}>
          <div className="form-field"><label className="form-label">Applicant</label><select className="form-select" required value={selectedApplication} onChange={(e) => setSelectedApplication(e.target.value)}><option value="">Select an application</option>{applications.map((app) => <option key={app.id} value={app.id}>{app.student_name} ({app.roll_number}) — {app.opportunity_title}</option>)}</select></div>
          <div className="form-grid-2">
            <div className="form-field"><label className="form-label">Round name</label><input className="form-input" required value={form.round_name} onChange={(e) => setForm({ ...form, round_name: e.target.value })} /></div>
            <div className="form-field"><label className="form-label">Mode</label><select className="form-select" value={form.interview_mode} onChange={(e) => setForm({ ...form, interview_mode: e.target.value })}><option>ONLINE</option><option>OFFLINE</option></select></div>
            <div className="form-field"><label className="form-label">Date &amp; time</label><input className="form-input" type="datetime-local" required value={form.scheduled_at} onChange={(e) => setForm({ ...form, scheduled_at: e.target.value })} /></div>
            <div className="form-field"><label className="form-label">Duration (minutes)</label><input className="form-input" type="number" min="1" max="480" required value={form.duration_minutes} onChange={(e) => setForm({ ...form, duration_minutes: e.target.value })} /></div>
            <div className="form-field"><label className="form-label">Location or meeting link</label><input className="form-input" required value={form.location_or_link} onChange={(e) => setForm({ ...form, location_or_link: e.target.value })} /></div>
          </div>
          <button className="btn btn-primary" disabled={applications.length === 0}>Schedule Interview</button>
          {applications.length === 0 && <span className="text-subtle">No active applicants available to schedule.</span>}
        </form>
      </section>
      <section className="card">
        <div className="card-header"><h2 className="card-title">Scheduled Interviews</h2></div>
        {interviews.length === 0 ? <div className="empty-state">No interviews scheduled.</div> : <div className="table-wrap"><table className="table"><thead><tr><th>When</th><th>Candidate</th><th>Opening</th><th>Round</th><th>Mode / Location</th><th>Status</th><th>Actions</th></tr></thead><tbody>
          {interviews.map((item) => <tr key={item.id}><td>{new Date(item.scheduled_at).toLocaleString()}<br/><span className="text-subtle">{item.duration_minutes} min</span></td><td>{item.student_name} ({item.roll_number})</td><td>{item.opportunity_title}</td><td>{item.round_name}</td><td>{item.interview_mode}<br/><span className="text-subtle">{item.location_or_link}</span></td><td><StatusBadge label={item.status} variant={item.status === "SCHEDULED" ? "info" : item.status === "COMPLETED" ? "success" : "neutral"} /></td><td>{item.status === "SCHEDULED" && <div className="action-row"><button className="btn btn-outline btn-sm" onClick={() => updateInterview(item.id, "COMPLETED")}>Complete</button><button className="btn btn-danger btn-sm" onClick={() => updateInterview(item.id, "CANCELLED")}>Cancel</button></div>}</td></tr>)}
        </tbody></table></div>}
      </section>
    </div>
  );
}
