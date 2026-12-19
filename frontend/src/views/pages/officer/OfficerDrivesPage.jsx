import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { officerService } from "../../../services/officerService";
import { Modal } from "../../components/Modal";
import { StatusBadge } from "../../components/StatusBadge";

export function OfficerDrivesPage() {
  const [drives, setDrives] = useState([]);
  const [opportunities, setOpportunities] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [openDrive, setOpenDrive] = useState(false);
  const [openJob, setOpenJob] = useState(false);
  const [message, setMessage] = useState("");
  const [drive, setDrive] = useState({ title: "", academic_year: "2026-27", description: "", start_date: "", end_date: "", status: "UPCOMING" });
  const [job, setJob] = useState({ company_id: "", drive_id: "", title: "", opportunity_type: "FULL_TIME", description: "", location: "", work_mode: "ONSITE", ctc_lpa: "", stipend_monthly: "", min_cgpa: "0", allowed_departments: "", max_backlogs: "0", graduation_year: "2027", application_deadline: "" });

  async function load() {
    try {
      const [driveData, opportunityData, companyData] = await Promise.all([officerService.listDrives(), officerService.listOpportunities(), officerService.listCompanies({ verification_status: "VERIFIED" })]);
      setDrives(driveData); setOpportunities(opportunityData); setCompanies(companyData);
    } catch (error) { setMessage(error.response?.data?.detail || "Could not load placement data."); }
  }
  useEffect(() => { load(); }, []);
  async function createDrive(event) { event.preventDefault(); try { await officerService.createDrive(drive); setOpenDrive(false); setMessage("Placement drive created."); load(); } catch (error) { setMessage(error.response?.data?.detail || "Could not create drive."); } }
  async function createJob(event) { event.preventDefault(); try {
    await officerService.createOpportunity({ ...job, company_id: Number(job.company_id), drive_id: job.drive_id ? Number(job.drive_id) : null, ctc_lpa: job.ctc_lpa ? Number(job.ctc_lpa) : null, stipend_monthly: job.stipend_monthly ? Number(job.stipend_monthly) : null, min_cgpa: Number(job.min_cgpa), max_backlogs: Number(job.max_backlogs), graduation_year: Number(job.graduation_year), allowed_departments: job.allowed_departments ? job.allowed_departments.split(",").map((x) => x.trim()).filter(Boolean) : [] });
    setOpenJob(false); setMessage("Opportunity published."); load();
  } catch (error) { setMessage(error.response?.data?.detail || "Could not publish opportunity."); } }
  async function setStatus(id, status) { try { await officerService.setOpportunityStatus(id, status); setMessage("Opportunity status updated."); load(); } catch (error) { setMessage(error.response?.data?.detail || "Could not update status."); } }

  return (
    <div>
      <div className="page-header"><div><h1 className="page-title">Placement Drives &amp; Opportunities</h1><p className="page-subtitle">Create drives and publish openings.</p></div><div className="action-row"><button className="btn btn-outline" onClick={() => setOpenDrive(true)}><Plus size={16} /> Add Drive</button><button className="btn btn-primary" onClick={() => setOpenJob(true)}><Plus size={16} /> Publish Opportunity</button></div></div>
      {message && <div className="alert alert-info" style={{ marginBottom: "16px" }}>{message}</div>}
      <div className="grid-2"><div className="card"><h2 className="card-title">Drives</h2>{drives.map((item) => <div key={item.id} style={{ padding: "10px 0", borderBottom: "1px solid var(--color-border)" }}><strong>{item.title}</strong> · {item.academic_year}<br/><span className="text-subtle">{item.start_date} to {item.end_date}</span></div>)}</div><div className="card"><h2 className="card-title">Opportunities</h2>{opportunities.map((item) => <div key={item.id} style={{ padding: "10px 0", borderBottom: "1px solid var(--color-border)" }}><strong>{item.title}</strong> — {item.company_name}<br/><StatusBadge label={item.approval_status} variant={item.approval_status === "PUBLISHED" ? "success" : "neutral"} /><button className="btn btn-outline btn-sm" style={{ marginLeft: "8px" }} onClick={() => setStatus(item.id, item.approval_status === "PUBLISHED" ? "CLOSED" : "PUBLISHED")}>{item.approval_status === "PUBLISHED" ? "Close" : "Publish"}</button></div>)}</div></div>
      <Modal isOpen={openDrive} title="Create Placement Drive" onClose={() => setOpenDrive(false)}><form className="form-stack" onSubmit={createDrive}>{["title","academic_year","start_date","end_date"].map((key) => <div className="form-field" key={key}><label className="form-label">{key.replace("_"," ")}</label><input className="form-input" type={key.includes("date") ? "date" : "text"} value={drive[key]} onChange={(e) => setDrive({ ...drive, [key]: e.target.value })} required /></div>)}<div className="form-field"><label className="form-label">Description</label><textarea className="form-textarea" value={drive.description} onChange={(e) => setDrive({ ...drive, description: e.target.value })} /></div><button className="btn btn-primary">Create Drive</button></form></Modal>
      <Modal isOpen={openJob} title="Publish Opportunity" onClose={() => setOpenJob(false)}><form className="form-stack" onSubmit={createJob}><div className="form-grid-2"><div className="form-field"><label className="form-label">Company</label><select className="form-select" value={job.company_id} onChange={(e) => setJob({ ...job, company_id: e.target.value })} required><option value="">Select company</option>{companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div><div className="form-field"><label className="form-label">Drive</label><select className="form-select" value={job.drive_id} onChange={(e) => setJob({ ...job, drive_id: e.target.value })}><option value="">Standalone</option>{drives.map((d) => <option key={d.id} value={d.id}>{d.title}</option>)}</select></div></div><div className="form-field"><label className="form-label">Title</label><input className="form-input" value={job.title} onChange={(e) => setJob({ ...job, title: e.target.value })} required /></div><div className="form-field"><label className="form-label">Description</label><textarea className="form-textarea" value={job.description} onChange={(e) => setJob({ ...job, description: e.target.value })} required /></div><div className="form-grid-2">{["location","min_cgpa","max_backlogs","graduation_year","application_deadline","ctc_lpa","stipend_monthly","allowed_departments"].map((key) => <div className="form-field" key={key}><label className="form-label">{key.replace("_"," ")}</label><input className="form-input" type={key === "application_deadline" ? "datetime-local" : ["min_cgpa","max_backlogs","graduation_year","ctc_lpa","stipend_monthly"].includes(key) ? "number" : "text"} value={job[key]} onChange={(e) => setJob({ ...job, [key]: e.target.value })} placeholder={key === "allowed_departments" ? "CSE, IT" : ""} /></div>)}</div><button className="btn btn-primary">Publish Opportunity</button></form></Modal>
    </div>
  );
}
