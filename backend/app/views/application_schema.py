from datetime import datetime
from typing import Literal
from pydantic import BaseModel, ConfigDict

from app.models.application import ApplicationStatus


class ApplyRequest(BaseModel):
    opportunity_id: int
    resume_id: int


class ApplicationStatusRequest(BaseModel):
    status: Literal["SHORTLISTED", "INTERVIEW_SCHEDULED", "SELECTED", "REJECTED"]
    remarks: str | None = None


class ApplicationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    opportunity_id: int
    student_id: int
    student_name: str
    roll_number: str
    opportunity_title: str
    company_name: str
    resume_id: int
    status: ApplicationStatus
    remarks: str | None
    applied_at: datetime
