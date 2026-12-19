import { useCallback, useEffect, useState } from "react";
import { EMPTY_COMPANY_PROFILE, extractApiError } from "../models/profileModel";
import { companyService } from "../services/companyService";

function toFormState(company) {
  if (!company) return { ...EMPTY_COMPANY_PROFILE };
  return {
    name: company.name || "",
    industry: company.industry || "",
    website: company.website || "",
    location: company.location || "",
    description: company.description || "",
    hr_name: company.hr_name || "",
    hr_email: company.hr_email || "",
    hr_phone: company.hr_phone || "",
  };
}

export function useCompanyController() {
  const [company, setCompany] = useState(null);
  const [form, setForm] = useState({ ...EMPTY_COMPANY_PROFILE });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadProfile = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await companyService.getProfile();
      setCompany(data);
      setForm(toFormState(data));
    } catch (err) {
      setError(extractApiError(err, "Failed to load company profile."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  async function saveProfile(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const updated = await companyService.upsertProfile({
        name: form.name,
        industry: form.industry,
        website: form.website || null,
        location: form.location,
        description: form.description || null,
        hr_name: form.hr_name,
        hr_email: form.hr_email,
        hr_phone: form.hr_phone || null,
      });
      setCompany(updated);
      setForm(toFormState(updated));
      setSuccess("Company profile saved successfully.");
      return true;
    } catch (err) {
      setError(extractApiError(err, "Could not save company profile."));
      return false;
    } finally {
      setSaving(false);
    }
  }

  return {
    company,
    form,
    setForm,
    loading,
    saving,
    error,
    success,
    setError,
    setSuccess,
    saveProfile,
  };
}
