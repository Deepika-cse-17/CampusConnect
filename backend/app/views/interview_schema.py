from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

from app.models.interview import InterviewMode, InterviewStatus


class InterviewCreateRequest(BaseModel):
    application_id: int
    round_name: str = Field(min_length=2, max_length=120)
    interview_mode: Literal["ONLINE", "OFFLINE"]
    scheduled_at: datetime
    duration_minutes: int = Field(ge=1, le=480)
    location_or_link: str = Field(min_length=2, max_length=500)


class InterviewUpdateRequest(BaseModel):
    status: Literal["SCHEDULED", "COMPLETED", "CANCELLED"]
    feedback: str | None = Field(default=None, max_length=3000)


class InterviewResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    application_id: int
    student_name: str
    roll_number: str
    company_name: str
    opportunity_title: str
    round_name: str
    interview_mode: InterviewMode
    scheduled_at: datetime
    duration_minutes: int
    location_or_link: str
    status: InterviewStatus
    feedback: str | None
    scheduled_by: int
    created_at: datetime
