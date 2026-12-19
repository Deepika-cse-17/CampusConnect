import { useEffect, useState } from "react";
import { companyService } from "../../../services/companyService";
import { StatusBadge } from "../../components/StatusBadge";

export function CompanyApplicantsPage() {
  const [items, setItems] = useState([]);
  const [message, setMessage] = useState("");
  const load = () => companyService.listApplicants().then(setItems).catch((error) => setMessage(error.response?.data?.detail || "Could not load applicants."));
  useEffect(() => { load(); }, []);
  async function update(id, status) { try { await companyService.updateApplicationStatus(id, { status, remarks: null }); setMessage(`Application marked ${status}.`); load(); } catch (error) { setMessage(error.response?.data?.detail || "Could not update application."); } }
  return (
    <div><div className="page-header"><div><h1 className="page-title">Eligible Applicants</h1><p className="page-subtitle">Review candidates and update recruitment progress.</p></div></div>{message && <div className="alert alert-info" style={{ marginBottom: "16px" }}>{message}</div>}<div className="card">{items.length === 0 ? <div className="empty-state">No applicants yet.</div> : <div className="table-wrap"><table className="table"><thead><tr><th>Student</th><th>Opportunity</th><th>Status</th><th>Actions</th></tr></thead><tbody>{items.map((item) => <tr key={item.id}><td>{item.student_name}<br/><span className="text-subtle">{item.roll_number}</span></td><td>{item.opportunity_title}</td><td><StatusBadge label={item.status} variant={item.status === "SELECTED" ? "success" : item.status === "REJECTED" ? "danger" : "info"} /></td><td><div className="action-row"><button className="btn btn-outline btn-sm" onClick={() => update(item.id, "SHORTLISTED")}>Shortlist</button><button className="btn btn-success btn-sm" onClick={() => update(item.id, "SELECTED")}>Select</button><button className="btn btn-danger btn-sm" onClick={() => update(item.id, "REJECTED")}>Reject</button></div></td></tr>)}</tbody></table></div>}</div></div>
  );
}
