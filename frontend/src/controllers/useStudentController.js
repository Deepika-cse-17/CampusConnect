import { useCallback, useEffect, useState } from "react";
import { EMPTY_STUDENT_PROFILE, extractApiError } from "../models/profileModel";
import { studentService } from "../services/studentService";

function toFormState(profile) {
  if (!profile) return { ...EMPTY_STUDENT_PROFILE };
  return {
    roll_number: profile.roll_number || "",
    department: profile.department || EMPTY_STUDENT_PROFILE.department,
    graduation_year: profile.graduation_year || EMPTY_STUDENT_PROFILE.graduation_year,
    cgpa: profile.cgpa ?? "",
    active_backlogs: profile.active_backlogs ?? 0,
    phone: profile.phone || "",
    skillsText: Array.isArray(profile.skills) ? profile.skills.join(", ") : "",
    linkedin_url: profile.linkedin_url || "",
    github_url: profile.github_url || "",
  };
}

export function useStudentController() {
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState({ ...EMPTY_STUDENT_PROFILE });
  const [resumes, setResumes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [profileData, resumeList] = await Promise.all([
        studentService.getProfile(),
        studentService.listResumes(),
      ]);
      setProfile(profileData);
      setForm(toFormState(profileData));
      setResumes(resumeList || []);
    } catch (err) {
      setError(extractApiError(err, "Failed to load student profile."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function saveProfile(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const skills = form.skillsText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

      const updated = await studentService.upsertProfile({
        roll_number: form.roll_number,
        department: form.department,
        graduation_year: Number(form.graduation_year),
        cgpa: Number(form.cgpa),
        active_backlogs: Number(form.active_backlogs || 0),
        phone: form.phone || null,
        skills,
        linkedin_url: form.linkedin_url || null,
        github_url: form.github_url || null,
      });
      setProfile(updated);
      setForm(toFormState(updated));
      setSuccess("Student profile saved successfully.");
      return true;
    } catch (err) {
      setError(extractApiError(err, "Could not save profile."));
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function uploadResume({ title, isDefault, file }) {
    setUploading(true);
    setError("");
    setSuccess("");
    try {
      await studentService.uploadResume({ title, isDefault, file });
      const refreshed = await studentService.listResumes();
      setResumes(refreshed);
      setSuccess("Resume uploaded successfully.");
      return true;
    } catch (err) {
      setError(extractApiError(err, "Resume upload failed."));
      return false;
    } finally {
      setUploading(false);
    }
  }

  async function makeDefaultResume(resumeId) {
    setError("");
    setSuccess("");
    try {
      await studentService.setDefaultResume(resumeId);
      const refreshed = await studentService.listResumes();
      setResumes(refreshed);
      setSuccess("Default resume updated.");
    } catch (err) {
      setError(extractApiError(err, "Could not update default resume."));
    }
  }

  async function removeResume(resumeId) {
    setError("");
    setSuccess("");
    try {
      await studentService.deleteResume(resumeId);
      const refreshed = await studentService.listResumes();
      setResumes(refreshed);
      setSuccess("Resume removed.");
    } catch (err) {
      setError(extractApiError(err, "Could not delete resume."));
    }
  }

  async function downloadResume(resume) {
    try {
      const blob = await studentService.downloadResumeBlob(resume.id);
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = resume.file_name || "resume.pdf";
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError(extractApiError(err, "Could not download resume."));
    }
  }

  return {
    profile,
    form,
    setForm,
    resumes,
    loading,
    saving,
    uploading,
    error,
    success,
    setError,
    setSuccess,
    saveProfile,
    uploadResume,
    makeDefaultResume,
    removeResume,
    downloadResume,
  };
}
