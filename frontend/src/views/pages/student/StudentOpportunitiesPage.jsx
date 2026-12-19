import { useEffect, useState } from "react";
import { studentService } from "../../../services/studentService";
import { StatusBadge } from "../../components/StatusBadge";

export function StudentOpportunitiesPage() {
  const [items, setItems] = useState([]);
  const [resumes, setResumes] = useState([]);
  const [resumeId, setResumeId] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    Promise.all([studentService.listOpportunities(), studentService.listResumes()])
      .then(([opportunities, resumeList]) => {
        setItems(opportunities);
        setResumes(resumeList);
        const defaultResume = resumeList.find((resume) => resume.is_default);
        setResumeId(String(defaultResume?.id || resumeList[0]?.id || ""));
      })
      .catch((error) => setMessage(error.response?.data?.detail || "Could not load opportunities."));
  }, []);

  async function apply(opportunityId) {
    if (!resumeId) {
      setMessage("Upload a resume before applying.");
      return;
    }
    try {
      await studentService.apply({ opportunity_id: opportunityId, resume_id: Number(resumeId) });
      setMessage("Application submitted successfully.");
    } catch (error) {
      setMessage(error.response?.data?.detail || "Could not submit application.");
    }
  }

  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Jobs &amp; Internships</h1><p className="page-subtitle">Published opportunities with server-verified eligibility.</p></div>
        <select className="form-select" style={{ maxWidth: "260px" }} value={resumeId} onChange={(event) => setResumeId(event.target.value)}>
          <option value="">Select resume</option>
          {resumes.map((resume) => <option key={resume.id} value={resume.id}>{resume.title}</option>)}
        </select>
      </div>
      {message && <div className="alert alert-info" style={{ marginBottom: "16px" }}>{message}</div>}
      <div className="grid-2">
        {items.map((item) => (
          <div className="card" key={item.id}>
            <div className="card-header"><h2 className="card-title">{item.title}</h2><StatusBadge label={item.approval_status} variant="success" /></div>
            <p><strong>{item.company_name}</strong> · {item.location} · {item.work_mode}</p>
            <p className="text-subtle">{item.description}</p>
            <div className="action-row">
              <StatusBadge label={item.is_eligible ? "Eligible" : "Not Eligible"} variant={item.is_eligible ? "success" : "danger"} />
              {item.ctc_lpa && <span>CTC: {item.ctc_lpa} LPA</span>}
              {item.stipend_monthly && <span>Stipend: ₹{item.stipend_monthly}/month</span>}
            </div>
            {!item.is_eligible && item.ineligibility_reasons?.length > 0 && (
              <ul>{item.ineligibility_reasons.map((reason) => <li key={reason} className="text-subtle">{reason}</li>)}</ul>
            )}
            <button className="btn btn-primary" disabled={!item.is_eligible} onClick={() => apply(item.id)}>Apply Now</button>
          </div>
        ))}
        {items.length === 0 && <div className="card">No published opportunities are available.</div>}
      </div>
    </div>
  );
}
