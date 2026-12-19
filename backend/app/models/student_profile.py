import enum
from datetime import datetime
from decimal import Decimal
from typing import List, Optional

from sqlalchemy import (
    JSON,
    Boolean,
    DateTime,
    Enum,
    ForeignKey,
    Integer,
    Numeric,
    String,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


class PlacementStatus(str, enum.Enum):
    """Student placement tracking status."""

    UNPLACED = "UNPLACED"
    PLACED = "PLACED"


class StudentProfile(Base):
    """Academic and placement profile linked 1:1 with a Student user."""

    __tablename__ = "student_profiles"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    user_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False
    )
    roll_number: Mapped[str] = mapped_column(String(50), unique=True, index=True, nullable=False)
    department: Mapped[str] = mapped_column(String(80), index=True, nullable=False)
    graduation_year: Mapped[int] = mapped_column(Integer, index=True, nullable=False)
    cgpa: Mapped[Decimal] = mapped_column(Numeric(4, 2), nullable=False)
    active_backlogs: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    phone: Mapped[Optional[str]] = mapped_column(String(25), nullable=True)
    skills: Mapped[List[str]] = mapped_column(JSON, nullable=False, default=list)
    linkedin_url: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    github_url: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    placement_status: Mapped[PlacementStatus] = mapped_column(
        Enum(PlacementStatus, name="placement_status_enum"),
        nullable=False,
        default=PlacementStatus.UNPLACED,
    )
    is_verified: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )

    user = relationship("User", back_populates="student_profile")
    resumes = relationship(
        "Resume",
        back_populates="student",
        cascade="all, delete-orphan",
        order_by="desc(Resume.uploaded_at)",
    )
