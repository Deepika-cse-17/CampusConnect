from datetime import datetime
from decimal import Decimal
from typing import List, Optional

from pydantic import BaseModel, ConfigDict, EmailStr, Field

from app.models.student_profile import PlacementStatus


class StudentProfileUpsertRequest(BaseModel):
    """Payload to create or update a student's academic profile."""

    roll_number: str = Field(..., min_length=2, max_length=50)
    department: str = Field(..., min_length=2, max_length=80)
    graduation_year: int = Field(..., ge=2020, le=2035)
    cgpa: Decimal = Field(..., ge=Decimal("0.00"), le=Decimal("10.00"))
    active_backlogs: int = Field(default=0, ge=0, le=30)
    phone: Optional[str] = Field(default=None, max_length=25)
    skills: List[str] = Field(default_factory=list)
    linkedin_url: Optional[str] = Field(default=None, max_length=255)
    github_url: Optional[str] = Field(default=None, max_length=255)


class ResumeResponse(BaseModel):
    """Metadata representation for an uploaded resume."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    student_id: int
    title: str
    file_name: str
    file_size: int
    is_default: bool
    uploaded_at: datetime


class StudentProfileResponse(BaseModel):
    """Complete student profile returned to Student and Placement Officer endpoints."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    full_name: str
    email: EmailStr
    is_active: bool
    roll_number: str
    department: str
    graduation_year: int
    cgpa: Decimal
    active_backlogs: int
    phone: Optional[str] = None
    skills: List[str]
    linkedin_url: Optional[str] = None
    github_url: Optional[str] = None
    placement_status: PlacementStatus
    is_verified: bool
    resume_count: int = 0
    created_at: datetime
    updated_at: datetime


class StudentVerificationRequest(BaseModel):
    """Placement Officer request to verify or unverify a student profile."""

    is_verified: bool


class StudentAccountStatusRequest(BaseModel):
    """Placement Officer request to update a student's active status or placement status."""

    is_active: Optional[bool] = None
    placement_status: Optional[PlacementStatus] = None
