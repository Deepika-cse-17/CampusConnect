from datetime import datetime
from typing import Literal
from pydantic import BaseModel, ConfigDict, Field

from app.models.opportunity import ApprovalStatus, OpportunityType, WorkMode


class OpportunityUpsertRequest(BaseModel):
    company_id: int | None = None
    drive_id: int | None = None
    title: str = Field(min_length=3, max_length=160)
    opportunity_type: Literal["FULL_TIME", "INTERNSHIP"]
    description: str = Field(min_length=10, max_length=5000)
    location: str = Field(min_length=2, max_length=120)
    work_mode: Literal["ONSITE", "HYBRID", "REMOTE"] = "ONSITE"
    ctc_lpa: float | None = Field(default=None, ge=0)
    stipend_monthly: float | None = Field(default=None, ge=0)
    min_cgpa: float = Field(default=0, ge=0, le=10)
    allowed_departments: list[str] = Field(default_factory=list)
    max_backlogs: int = Field(default=0, ge=0)
    graduation_year: int = Field(ge=2020, le=2035)
    application_deadline: datetime


class OpportunityResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    company_id: int
    company_name: str
    drive_id: int | None
    title: str
    opportunity_type: OpportunityType
    description: str
    location: str
    work_mode: WorkMode
    ctc_lpa: float | None
    stipend_monthly: float | None
    min_cgpa: float
    allowed_departments: list[str]
    max_backlogs: int
    graduation_year: int
    application_deadline: datetime
    approval_status: ApprovalStatus
    created_at: datetime


class OpportunityStatusRequest(BaseModel):
    approval_status: Literal["PUBLISHED", "REJECTED", "CLOSED"]
