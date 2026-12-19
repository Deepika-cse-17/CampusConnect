import { useCallback, useState } from "react";
import { extractApiError } from "../models/profileModel";
import { officerService } from "../services/officerService";

export function useOfficerController() {
  const [students, setStudents] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const fetchStudents = useCallback(async (filters = {}) => {
    setLoading(true);
    setError("");
    try {
      const cleaned = {};
      if (filters.department) cleaned.department = filters.department;
      if (filters.is_verified !== "" && filters.is_verified !== undefined) {
        cleaned.is_verified = filters.is_verified === "true";
      }
      if (filters.placement_status) cleaned.placement_status = filters.placement_status;
      if (filters.search) cleaned.search = filters.search;

      const data = await officerService.listStudents(cleaned);
      setStudents(data);
    } catch (err) {
      setError(extractApiError(err, "Failed to load students."));
    } finally {
      setLoading(false);
    }
  }, []);

  async function toggleStudentVerify(student) {
    setError("");
    setSuccess("");
    try {
      const updated = await officerService.verifyStudent(student.id, !student.is_verified);
      setStudents((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
      setSuccess(
        `${updated.full_name} marked as ${updated.is_verified ? "Verified" : "Unverified"}.`
      );
    } catch (err) {
      setError(extractApiError(err, "Failed to update student verification."));
    }
  }

  async function updateStudentAccount(studentId, payload) {
    setError("");
    setSuccess("");
    try {
      const updated = await officerService.updateStudentStatus(studentId, payload);
      setStudents((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
      setSuccess(`Updated account status for ${updated.full_name}.`);
    } catch (err) {
      setError(extractApiError(err, "Failed to update student status."));
    }
  }

  const fetchCompanies = useCallback(async (filters = {}) => {
    setLoading(true);
    setError("");
    try {
      const cleaned = {};
      if (filters.verification_status) cleaned.verification_status = filters.verification_status;
      if (filters.search) cleaned.search = filters.search;
      const data = await officerService.listCompanies(cleaned);
      setCompanies(data);
    } catch (err) {
      setError(extractApiError(err, "Failed to load companies."));
    } finally {
      setLoading(false);
    }
  }, []);

  async function addVerifiedCompany(payload) {
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const created = await officerService.createCompany(payload);
      setCompanies((prev) => [created, ...prev]);
      setSuccess(`Added verified company "${created.name}".`);
      return true;
    } catch (err) {
      setError(extractApiError(err, "Failed to create company."));
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function decideCompanyVerification(companyId, verificationStatus, remarks = "") {
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const updated = await officerService.verifyCompany(companyId, {
        verification_status: verificationStatus,
        verification_remarks: remarks || null,
      });
      setCompanies((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
      setSuccess(`Company "${updated.name}" marked as ${updated.verification_status}.`);
      return true;
    } catch (err) {
      setError(extractApiError(err, "Failed to update company verification."));
      return false;
    } finally {
      setSaving(false);
    }
  }

  return {
    students,
    companies,
    loading,
    saving,
    error,
    success,
    setError,
    setSuccess,
    fetchStudents,
    toggleStudentVerify,
    updateStudentAccount,
    fetchCompanies,
    addVerifiedCompany,
    decideCompanyVerification,
  };
}
