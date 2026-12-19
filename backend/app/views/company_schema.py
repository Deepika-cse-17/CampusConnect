from datetime import datetime
from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict, EmailStr, Field

from app.models.company import VerificationStatus


class CompanyProfileUpsertRequest(BaseModel):
    """Payload to create or update a company profile."""

    name: str = Field(..., min_length=2, max_length=160)
    industry: str = Field(..., min_length=2, max_length=100)
    website: Optional[str] = Field(default=None, max_length=255)
    location: str = Field(..., min_length=2, max_length=120)
    description: Optional[str] = Field(default=None, max_length=3000)
    hr_name: str = Field(..., min_length=2, max_length=120)
    hr_email: EmailStr
    hr_phone: Optional[str] = Field(default=None, max_length=25)


class CompanyResponse(BaseModel):
    """Company representation returned by API endpoints."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: Optional[int] = None
    name: str
    industry: str
    website: Optional[str] = None
    location: str
    description: Optional[str] = None
    hr_name: str
    hr_email: EmailStr
    hr_phone: Optional[str] = None
    verification_status: VerificationStatus
    verified_by: Optional[int] = None
    verification_remarks: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class CompanyVerificationRequest(BaseModel):
    """Placement Officer decision on a company's verification status."""

    verification_status: Literal["VERIFIED", "REJECTED"]
    verification_remarks: Optional[str] = Field(default=None, max_length=500)
