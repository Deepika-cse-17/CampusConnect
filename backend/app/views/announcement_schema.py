from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

from app.models.announcement import AnnouncementTarget


class AnnouncementCreateRequest(BaseModel):
    title: str = Field(min_length=3, max_length=180)
    content: str = Field(min_length=3, max_length=5000)
    target_role: Literal["ALL", "STUDENT", "COMPANY"] = "ALL"
    drive_id: int | None = None


class AnnouncementResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    content: str
    target_role: AnnouncementTarget
    drive_id: int | None
    created_by: int
    created_at: datetime


class AnnouncementDeleteResponse(BaseModel):
    message: str
