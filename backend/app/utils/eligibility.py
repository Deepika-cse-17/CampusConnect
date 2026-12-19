from app.models.student_profile import StudentProfile
from app.models.opportunity import Opportunity


def evaluate_eligibility(profile: StudentProfile, opportunity: Opportunity) -> tuple[bool, list[str]]:
    reasons: list[str] = []
    if not profile.is_verified:
        reasons.append("Student profile is not verified")
    if float(profile.cgpa) < float(opportunity.min_cgpa):
        reasons.append(f"CGPA below minimum ({opportunity.min_cgpa})")
    if profile.active_backlogs > opportunity.max_backlogs:
        reasons.append(f"Backlog count exceeds maximum ({opportunity.max_backlogs})")
    if opportunity.allowed_departments and profile.department not in opportunity.allowed_departments:
        reasons.append("Department is not allowed")
    if profile.graduation_year != opportunity.graduation_year:
        reasons.append(f"Graduation year must be {opportunity.graduation_year}")
    return not reasons, reasons
