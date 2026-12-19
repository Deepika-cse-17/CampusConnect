import { useEffect, useState } from "react";
import { studentService } from "../../../services/studentService";
import { StatusBadge } from "../../components/StatusBadge";

export function StudentApplicationsPage() {
  const [items, setItems] = useState([]);
  const [message, setMessage] = useState("");
  const load = () => studentService.listApplications().then(setItems).catch((error) => setMessage(error.response?.data?.detail || "Could not load applications."));
  useEffect(() => { load(); }, []);
  async function withdraw(id) {
    try { await studentService.withdrawApplication(id); setMessage("Application withdrawn."); load(); }
    catch (error) { setMessage(error.response?.data?.detail || "Could not withdraw application."); }
  }
  return (
    <div>
      <div className="page-header"><div><h1 className="page-title">My Applications</h1><p className="page-subtitle">Track recruitment stages.</p></div></div>
      {message && <div className="alert alert-info" style={{ marginBottom: "16px" }}>{message}</div>}
      <div className="card">
        {items.length === 0 ? <div className="empty-state">No applications yet.</div> : (
          <div className="table-wrap"><table className="table"><thead><tr><th>Opportunity</th><th>Company</th><th>Status</th><th>Remarks</th><th>Action</th></tr></thead><tbody>
            {items.map((item) => <tr key={item.id}><td>{item.opportunity_title}</td><td>{item.company_name}</td><td><StatusBadge label={item.status} variant={item.status === "SELECTED" ? "success" : item.status === "REJECTED" ? "danger" : "info"} /></td><td>{item.remarks || "-"}</td><td>{!["SELECTED", "REJECTED", "WITHDRAWN"].includes(item.status) && <button className="btn btn-outline btn-sm" onClick={() => withdraw(item.id)}>Withdraw</button>}</td></tr>)}
          </tbody></table></div>
        )}
      </div>
    </div>
  );
}
