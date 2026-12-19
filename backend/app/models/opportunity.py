import enum
from datetime import datetime
from sqlalchemy import DateTime, Enum, ForeignKey, Integer, Numeric, String, Text, JSON, func
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


class OpportunityType(str, enum.Enum):
    FULL_TIME = "FULL_TIME"
    INTERNSHIP = "INTERNSHIP"


class WorkMode(str, enum.Enum):
    ONSITE = "ONSITE"
    HYBRID = "HYBRID"
    REMOTE = "REMOTE"


class ApprovalStatus(str, enum.Enum):
    PENDING_APPROVAL = "PENDING_APPROVAL"
    PUBLISHED = "PUBLISHED"
    REJECTED = "REJECTED"
    CLOSED = "CLOSED"


class Opportunity(Base):
    __tablename__ = "opportunities"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    company_id: Mapped[int] = mapped_column(Integer, ForeignKey("companies.id"), nullable=False)
    drive_id: Mapped[int | None] = mapped_column(Integer, ForeignKey("placement_drives.id"), nullable=True)
    created_by: Mapped[int] = mapped_column(Integer, ForeignKey("users.id"), nullable=False)
    title: Mapped[str] = mapped_column(String(160), nullable=False)
    opportunity_type: Mapped[OpportunityType] = mapped_column(Enum(OpportunityType), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    location: Mapped[str] = mapped_column(String(120), nullable=False)
    work_mode: Mapped[WorkMode] = mapped_column(Enum(WorkMode), default=WorkMode.ONSITE)
    ctc_lpa: Mapped[float | None] = mapped_column(Numeric(10, 2), nullable=True)
    stipend_monthly: Mapped[float | None] = mapped_column(Numeric(10, 2), nullable=True)
    min_cgpa: Mapped[float] = mapped_column(Numeric(4, 2), default=0)
    allowed_departments: Mapped[list] = mapped_column(JSON, default=list)
    max_backlogs: Mapped[int] = mapped_column(Integer, default=0)
    graduation_year: Mapped[int] = mapped_column(Integer, nullable=False)
    application_deadline: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    approval_status: Mapped[ApprovalStatus] = mapped_column(
        Enum(ApprovalStatus), default=ApprovalStatus.PENDING_APPROVAL
    )
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())
