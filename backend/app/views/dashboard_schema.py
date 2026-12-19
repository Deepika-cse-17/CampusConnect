from decimal import Decimal
from typing import Optional

from pydantic import BaseModel

from app.models.company import VerificationStatus
from app.models.student_profile import PlacementStatus


class StudentDashboardSummary(BaseModel):
    has_profile: bool
    is_verified: bool
    placement_status: Optional[PlacementStatus] = None
    resume_count: int = 0
    cgpa: Optional[Decimal] = None
    department: Optional[str] = None


class OfficerDashboardSummary(BaseModel):
    total_students: int
    verified_students: int
    placed_students: int
    total_companies: int
    verified_companies: int
    pending_companies: int


class CompanyDashboardSummary(BaseModel):
    has_profile: bool
    company_name: Optional[str] = None
    verification_status: Optional[VerificationStatus] = None
    verification_remarks: Optional[str] = None
