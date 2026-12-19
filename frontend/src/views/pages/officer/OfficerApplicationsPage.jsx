import { useEffect, useState } from "react";
import { officerService } from "../../../services/officerService";
import { announcementService } from "../../../services/announcementService";
import { StatusBadge } from "../../components/StatusBadge";

const EMPTY_SCHEDULE = {
  round_name: "Technical Interview",
  interview_mode: "ONLINE",
  scheduled_at: "",
  duration_minutes: "60",
  location_or_link: "",
};

export function OfficerApplicationsPage() {
  const [applications, setApplications] = useState([]);
  const [interviews, setInterviews] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [scheduleFor, setScheduleFor] = useState(null);
  const [schedule, setSchedule] = useState({ ...EMPTY_SCHEDULE });
  const [announcement, setAnnouncement] = useState({ title: "", content: "", target_role: "ALL" });
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  async function load() {
    try {
      const [applicationData, interviewData, announcementData] = await Promise.all([
        officerService.listApplications(),
        officerService.listInterviews(),
        announcementService.list(),
      ]);
      setApplications(applicationData);
      setInterviews(interviewData);
      setAnnouncements(announcementData);
      setError("");
    } catch (requestError) {
      setError(requestError.response?.data?.detail || "Could not load applications and interviews.");
    }
  }
  useEffect(() => { load(); }, []);

  async function updateApplication(applicationId, status) {
    setBusy(true);
    try {
      await officerService.updateApplicationStatus(applicationId, { status });
      setNotice(`Application updated to ${status}.`);
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.detail || "Could not update application.");
    } finally { setBusy(false); }
  }

  async function createInterview(event) {
    event.preventDefault();
    if (!scheduleFor) return;
    setBusy(true);
    try {
      await officerService.scheduleInterview({
        application_id: scheduleFor,
        ...schedule,
        scheduled_at: new Date(schedule.scheduled_at).toISOString(),
        duration_minutes: Number(schedule.duration_minutes),
      });
      setNotice("Interview scheduled and application stage updated.");
      setScheduleFor(null);
      setSchedule({ ...EMPTY_SCHEDULE });
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.detail || "Could not schedule interview.");
    } finally { setBusy(false); }
  }

  async function updateInterview(interviewId, status) {
    try {
      await officerService.updateInterview(interviewId, { status });
      setNotice(`Interview marked ${status.toLowerCase()}.`);
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.detail || "Could not update interview.");
    }
  }

  async function postAnnouncement(event) {
    event.preventDefault();
    setBusy(true);
    try {
      await officerService.createAnnouncement(announcement);
      setAnnouncement({ title: "", content: "", target_role: "ALL" });
      setNotice("Announcement published.");
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.detail || "Could not publish announcement.");
    } finally { setBusy(false); }
  }

  async function removeAnnouncement(id) {
    try {
      await officerService.deleteAnnouncement(id);
      setNotice("Announcement deleted.");
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.detail || "Could not delete announcement.");
    }
  }

  return (
    <div>
      <div className="page-header"><div><h1 className="page-title">Applications &amp; Interviews</h1><p className="page-subtitle">Manage applicant progress, schedule rounds, and publish announcements.</p></div></div>
      {error && <div className="alert alert-danger" style={{ marginBottom: "12px" }}>{error}</div>}
      {notice && <div className="alert alert-success" style={{ marginBottom: "12px" }}>{notice}</div>}
      <section className="card" style={{ marginBottom: "20px" }}>
        <div className="card-header"><h2 className="card-title">Applications</h2></div>
        {applications.length === 0 ? <div className="empty-state">No applications received.</div> : (
          <div className="table-wrap"><table className="table">
            <thead><tr><th>Student</th><th>Opening</th><th>Status</th><th>Progress</th></tr></thead>
            <tbody>{applications.map((item) => <tr key={item.id}>
              <td>{item.student_name}<br/><span className="text-subtle">{item.roll_number}</span></td>
              <td>{item.opportunity_title}<br/><span className="text-subtle">{item.company_name}</span></td>
              <td><StatusBadge label={item.status} variant={item.status === "SELECTED" ? "success" : item.status === "REJECTED" ? "danger" : "info"} /></td>
              <td><div className="action-row">
                {!["SELECTED", "REJECTED", "WITHDRAWN"].includes(item.status) && <>
                  <button className="btn btn-outline btn-sm" disabled={busy} onClick={() => updateApplication(item.id, "SHORTLISTED")}>Shortlist</button>
                  <button className="btn btn-outline btn-sm" disabled={busy} onClick={() => { setScheduleFor(item.id); setSchedule({ ...EMPTY_SCHEDULE }); }}>Schedule</button>
                  <button className="btn btn-success btn-sm" disabled={busy} onClick={() => updateApplication(item.id, "SELECTED")}>Select</button>
                  <button className="btn btn-danger btn-sm" disabled={busy} onClick={() => updateApplication(item.id, "REJECTED")}>Reject</button>
                </>}
              </div></td>
            </tr>)}</tbody>
          </table></div>
        )}
        {scheduleFor && <form className="form-stack" style={{ marginTop: "18px", padding: "16px", background: "var(--color-bg)", borderRadius: "var(--radius-sm)" }} onSubmit={createInterview}>
          <h3 className="card-title">Schedule interview for application #{scheduleFor}</h3>
          <div className="form-grid-2">
            <div className="form-field"><label className="form-label">Round name</label><input className="form-input" required value={schedule.round_name} onChange={(e) => setSchedule({ ...schedule, round_name: e.target.value })} /></div>
            <div className="form-field"><label className="form-label">Mode</label><select className="form-select" value={schedule.interview_mode} onChange={(e) => setSchedule({ ...schedule, interview_mode: e.target.value })}><option>ONLINE</option><option>OFFLINE</option></select></div>
            <div className="form-field"><label className="form-label">Date &amp; time</label><input className="form-input" type="datetime-local" required value={schedule.scheduled_at} onChange={(e) => setSchedule({ ...schedule, scheduled_at: e.target.value })} /></div>
            <div className="form-field"><label className="form-label">Duration (minutes)</label><input className="form-input" type="number" min="1" max="480" required value={schedule.duration_minutes} onChange={(e) => setSchedule({ ...schedule, duration_minutes: e.target.value })} /></div>
            <div className="form-field"><label className="form-label">Location or meeting link</label><input className="form-input" required value={schedule.location_or_link} onChange={(e) => setSchedule({ ...schedule, location_or_link: e.target.value })} /></div>
          </div>
          <div className="action-row"><button className="btn btn-primary" disabled={busy}>{busy ? "Scheduling..." : "Confirm Schedule"}</button><button type="button" className="btn btn-outline" onClick={() => setScheduleFor(null)}>Cancel</button></div>
        </form>}
      </section>

      <section className="card" style={{ marginBottom: "20px" }}>
        <div className="card-header"><h2 className="card-title">Interview Schedule</h2></div>
        {interviews.length === 0 ? <div className="empty-state">No interviews scheduled.</div> : <div className="table-wrap"><table className="table"><thead><tr><th>When</th><th>Candidate</th><th>Company / Opening</th><th>Round</th><th>Status</th><th>Actions</th></tr></thead><tbody>
          {interviews.map((item) => <tr key={item.id}><td>{new Date(item.scheduled_at).toLocaleString()}</td><td>{item.student_name} ({item.roll_number})</td><td>{item.company_name}<br/><span className="text-subtle">{item.opportunity_title}</span></td><td>{item.round_name}</td><td><StatusBadge label={item.status} variant={item.status === "SCHEDULED" ? "info" : item.status === "COMPLETED" ? "success" : "neutral"} /></td><td>{item.status === "SCHEDULED" && <div className="action-row"><button className="btn btn-outline btn-sm" onClick={() => updateInterview(item.id, "COMPLETED")}>Complete</button><button className="btn btn-danger btn-sm" onClick={() => updateInterview(item.id, "CANCELLED")}>Cancel</button></div>}</td></tr>)}
        </tbody></table></div>}
      </section>

      <section className="grid-2">
        <div className="card"><div className="card-header"><h2 className="card-title">Publish Announcement</h2></div>
          <form className="form-stack" onSubmit={postAnnouncement}>
            <div className="form-field"><label className="form-label">Title</label><input className="form-input" required minLength="3" value={announcement.title} onChange={(e) => setAnnouncement({ ...announcement, title: e.target.value })} /></div>
            <div className="form-field"><label className="form-label">Audience</label><select className="form-select" value={announcement.target_role} onChange={(e) => setAnnouncement({ ...announcement, target_role: e.target.value })}><option value="ALL">Everyone</option><option value="STUDENT">Students</option><option value="COMPANY">Companies</option></select></div>
            <div className="form-field"><label className="form-label">Message</label><textarea className="form-textarea" required minLength="3" value={announcement.content} onChange={(e) => setAnnouncement({ ...announcement, content: e.target.value })} /></div>
            <button className="btn btn-primary" disabled={busy}>{busy ? "Publishing..." : "Publish"}</button>
          </form>
        </div>
        <div className="card"><div className="card-header"><h2 className="card-title">Current Announcements</h2></div>
          {announcements.length === 0 ? <div className="empty-state">No announcements published.</div> : announcements.map((item) => <article key={item.id} style={{ padding: "12px 0", borderTop: "1px solid var(--color-border)" }}><div className="card-header"><strong>{item.title}</strong><button className="btn btn-danger btn-sm" onClick={() => removeAnnouncement(item.id)}>Delete</button></div><p className="text-muted">{item.content}</p><span className="text-subtle">{item.target_role} · {new Date(item.created_at).toLocaleString()}</span></article>)}
        </div>
      </section>
    </div>
  );
}
