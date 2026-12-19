import { useState } from "react";
import { Download, FileText, Star, Trash2, Upload } from "lucide-react";
import {
  DEPARTMENTS,
  PLACEMENT_BADGE_MAP,
  formatFileSize,
} from "../../../models/profileModel";
import { useStudentController } from "../../../controllers/useStudentController";
import { StatusBadge } from "../../components/StatusBadge";

export function StudentProfilePage() {
  const {
    profile,
    form,
    setForm,
    resumes,
    loading,
    saving,
    uploading,
    error,
    success,
    saveProfile,
    uploadResume,
    makeDefaultResume,
    removeResume,
    downloadResume,
  } = useStudentController();

  const [resumeTitle, setResumeTitle] = useState("");
  const [resumeFile, setResumeFile] = useState(null);
  const [isDefault, setIsDefault] = useState(false);

  async function handleResumeSubmit(event) {
    event.preventDefault();
    if (!resumeFile) return;
    const ok = await uploadResume({
      title: resumeTitle,
      isDefault,
      file: resumeFile,
    });
    if (ok) {
      setResumeTitle("");
      setResumeFile(null);
      setIsDefault(false);
      event.target.reset();
    }
  }

  if (loading) {
    return <div className="card">Loading student profile...</div>;
  }

  const parsedSkills = form.skillsText
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  const placementBadge = profile
    ? PLACEMENT_BADGE_MAP[profile.placement_status] || {
        label: profile.placement_status,
        variant: "neutral",
      }
    : null;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Student Profile &amp; Resumes</h1>
          <p className="page-subtitle">
            Maintain accurate academic credentials and upload PDF resumes for campus drives.
          </p>
        </div>
        <div className="action-row">
          {profile ? (
            <>
              <StatusBadge
                label={profile.is_verified ? "Verified by Placement Cell" : "Pending Verification"}
                variant={profile.is_verified ? "success" : "warning"}
              />
              {placementBadge && (
                <StatusBadge label={placementBadge.label} variant={placementBadge.variant} />
              )}
            </>
          ) : (
            <StatusBadge label="Profile Incomplete" variant="warning" />
          )}
        </div>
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

      <div className="grid-2" style={{ alignItems: "start" }}>
        {/* Academic Profile Form */}
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Academic &amp; Contact Information</h2>
          </div>
          <form className="form-stack" onSubmit={saveProfile}>
            <div className="form-grid-2">
              <div className="form-field">
                <label className="form-label" htmlFor="roll_number">
                  Roll Number
                </label>
                <input
                  id="roll_number"
                  className="form-input"
                  placeholder="e.g., 21CS045"
                  value={form.roll_number}
                  onChange={(e) => setForm({ ...form, roll_number: e.target.value })}
                  required
                />
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="department">
                  Department
                </label>
                <select
                  id="department"
                  className="form-select"
                  value={form.department}
                  onChange={(e) => setForm({ ...form, department: e.target.value })}
                  required
                >
                  {DEPARTMENTS.map((dept) => (
                    <option key={dept} value={dept}>
                      {dept}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="form-grid-2">
              <div className="form-field">
                <label className="form-label" htmlFor="graduation_year">
                  Graduation Year
                </label>
                <input
                  id="graduation_year"
                  type="number"
                  min="2020"
                  max="2035"
                  className="form-input"
                  value={form.graduation_year}
                  onChange={(e) => setForm({ ...form, graduation_year: e.target.value })}
                  required
                />
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="cgpa">
                  CGPA (0.00 – 10.00)
                </label>
                <input
                  id="cgpa"
                  type="number"
                  step="0.01"
                  min="0"
                  max="10"
                  className="form-input"
                  placeholder="8.65"
                  value={form.cgpa}
                  onChange={(e) => setForm({ ...form, cgpa: e.target.value })}
                  required
                />
              </div>
            </div>

            <div className="form-grid-2">
              <div className="form-field">
                <label className="form-label" htmlFor="active_backlogs">
                  Active Backlogs
                </label>
                <input
                  id="active_backlogs"
                  type="number"
                  min="0"
                  max="30"
                  className="form-input"
                  value={form.active_backlogs}
                  onChange={(e) => setForm({ ...form, active_backlogs: e.target.value })}
                  required
                />
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="phone">
                  Phone Number
                </label>
                <input
                  id="phone"
                  className="form-input"
                  placeholder="+91 9876543210"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                />
              </div>
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="skillsText">
                Skills (comma-separated)
              </label>
              <input
                id="skillsText"
                className="form-input"
                placeholder="React, Python, FastAPI, SQL"
                value={form.skillsText}
                onChange={(e) => setForm({ ...form, skillsText: e.target.value })}
              />
              {parsedSkills.length > 0 && (
                <div className="skill-tags">
                  {parsedSkills.map((skill, idx) => (
                    <span key={`${skill}-${idx}`} className="skill-chip">
                      {skill}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="form-grid-2">
              <div className="form-field">
                <label className="form-label" htmlFor="linkedin_url">
                  LinkedIn URL
                </label>
                <input
                  id="linkedin_url"
                  type="url"
                  className="form-input"
                  placeholder="https://linkedin.com/in/username"
                  value={form.linkedin_url}
                  onChange={(e) => setForm({ ...form, linkedin_url: e.target.value })}
                />
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="github_url">
                  GitHub URL
                </label>
                <input
                  id="github_url"
                  type="url"
                  className="form-input"
                  placeholder="https://github.com/username"
                  value={form.github_url}
                  onChange={(e) => setForm({ ...form, github_url: e.target.value })}
                />
              </div>
            </div>

            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? "Saving..." : "Save Student Profile"}
            </button>
          </form>
        </div>

        {/* Resume Manager */}
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Resume Manager (PDF)</h2>
            <StatusBadge label={`${resumes.length} Uploaded`} variant="info" />
          </div>

          {!profile ? (
            <div className="alert alert-warning">
              Save your academic profile on the left before uploading your resume.
            </div>
          ) : (
            <div className="form-stack">
              <form className="form-stack" onSubmit={handleResumeSubmit}>
                <div className="form-field">
                  <label className="form-label" htmlFor="resume_title">
                    Resume Title
                  </label>
                  <input
                    id="resume_title"
                    className="form-input"
                    placeholder="e.g., Full Stack Resume 2026"
                    value={resumeTitle}
                    onChange={(e) => setResumeTitle(e.target.value)}
                    minLength={2}
                    required
                  />
                </div>

                <div className="form-field">
                  <label className="form-label" htmlFor="resume_file">
                    PDF File (max 5 MB)
                  </label>
                  <input
                    id="resume_file"
                    type="file"
                    accept="application/pdf,.pdf"
                    className="form-input"
                    onChange={(e) => setResumeFile(e.target.files?.[0] || null)}
                    required
                  />
                </div>

                <label
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                    fontSize: "0.9rem",
                    cursor: "pointer",
                  }}
                >
                  <input
                    type="checkbox"
                    checked={isDefault}
                    onChange={(e) => setIsDefault(e.target.checked)}
                  />
                  Set as default resume for job applications
                </label>

                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={uploading || !resumeFile}
                >
                  <Upload size={16} />
                  {uploading ? "Uploading..." : "Upload Resume"}
                </button>
              </form>

              <hr style={{ border: "none", borderTop: "1px solid var(--color-border)" }} />

              {resumes.length === 0 ? (
                <div className="empty-state">No resumes uploaded yet.</div>
              ) : (
                <div className="resume-list">
                  {resumes.map((resume) => (
                    <div key={resume.id} className="resume-item">
                      <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                        <FileText size={20} color="var(--color-primary)" />
                        <div>
                          <div style={{ fontWeight: 600, fontSize: "0.94rem" }}>
                            {resume.title}{" "}
                            {resume.is_default && (
                              <StatusBadge label="Default" variant="success" />
                            )}
                          </div>
                          <div className="text-subtle" style={{ fontSize: "0.8rem" }}>
                            {resume.file_name} • {formatFileSize(resume.file_size)}
                          </div>
                        </div>
                      </div>

                      <div className="action-row">
                        {!resume.is_default && (
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => makeDefaultResume(resume.id)}
                          >
                            <Star size={14} />
                            Set Default
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => downloadResume(resume)}
                        >
                          <Download size={14} />
                          Download
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => removeResume(resume.id)}
                          aria-label={`Delete ${resume.title}`}
                        >
                          <Trash2 size={14} color="var(--color-danger)" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
