from datetime import date, datetime
from typing import Literal
from pydantic import BaseModel, ConfigDict, Field

from app.models.placement_drive import DriveStatus


class DriveUpsertRequest(BaseModel):
    title: str = Field(min_length=3, max_length=160)
    academic_year: str = Field(min_length=4, max_length=20)
    description: str | None = Field(default=None, max_length=3000)
    start_date: date
    end_date: date
    status: Literal["UPCOMING", "ACTIVE", "COMPLETED"] = "UPCOMING"


class DriveResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    title: str
    academic_year: str
    description: str | None
    start_date: date
    end_date: date
    status: DriveStatus
    created_by: int
    created_at: datetime
