import { useEffect, useState } from "react";
import { studentService } from "../../../services/studentService";
import { StatusBadge } from "../../components/StatusBadge";

export function StudentInterviewsPage() {
  const [interviews, setInterviews] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    studentService.listInterviews()
      .then(setInterviews)
      .catch((requestError) => setError(requestError.response?.data?.detail || "Could not load interview schedule."));
  }, []);

  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Interview Schedule</h1><p className="page-subtitle">Your upcoming and previous interview rounds.</p></div>
      </div>
      {error && <div className="alert alert-danger" style={{ marginBottom: "16px" }}>{error}</div>}
      <div className="card">
        {interviews.length === 0 ? <div className="empty-state">No interviews scheduled yet.</div> : (
          <div className="table-wrap"><table className="table">
            <thead><tr><th>Date &amp; Time</th><th>Company / Opportunity</th><th>Round</th><th>Mode &amp; Location</th><th>Status</th><th>Feedback</th></tr></thead>
            <tbody>{interviews.map((item) => <tr key={item.id}>
              <td>{new Date(item.scheduled_at).toLocaleString()}<br/><span className="text-subtle">{item.duration_minutes} minutes</span></td>
              <td>{item.company_name}<br/><span className="text-subtle">{item.opportunity_title}</span></td>
              <td>{item.round_name}</td>
              <td>{item.interview_mode}<br/><span className="text-subtle">{item.location_or_link}</span></td>
              <td><StatusBadge label={item.status} variant={item.status === "SCHEDULED" ? "info" : item.status === "COMPLETED" ? "success" : "neutral"} /></td>
              <td>{item.feedback || "—"}</td>
            </tr>)}</tbody>
          </table></div>
        )}
      </div>
    </div>
  );
}
