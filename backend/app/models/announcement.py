import enum
from datetime import datetime

from sqlalchemy import DateTime, Enum, ForeignKey, Integer, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


class AnnouncementTarget(str, enum.Enum):
    ALL = "ALL"
    STUDENT = "STUDENT"
    COMPANY = "COMPANY"


class Announcement(Base):
    __tablename__ = "announcements"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    title: Mapped[str] = mapped_column(String(180), nullable=False)
    content: Mapped[str] = mapped_column(Text, nullable=False)
    target_role: Mapped[AnnouncementTarget] = mapped_column(
        Enum(AnnouncementTarget), nullable=False, default=AnnouncementTarget.ALL
    )
    drive_id: Mapped[int | None] = mapped_column(
        Integer, ForeignKey("placement_drives.id", ondelete="SET NULL"), nullable=True
    )
    created_by: Mapped[int] = mapped_column(Integer, ForeignKey("users.id"), nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
