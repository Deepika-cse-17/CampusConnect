from pathlib import Path
from typing import List, Optional

from fastapi import status
from fastapi.responses import FileResponse
from sqlalchemy import or_
from sqlalchemy.orm import Session, joinedload

from app.controllers.student_controller import serialize_student_profile
from app.core.exceptions import AppException
from app.models.company import Company, VerificationStatus
from app.models.resume import Resume
from app.models.student_profile import PlacementStatus, StudentProfile
from app.models.user import User
from app.views.company_schema import (
    CompanyProfileUpsertRequest,
    CompanyResponse,
    CompanyVerificationRequest,
)
from app.views.student_schema import (
    StudentAccountStatusRequest,
    StudentProfileResponse,
    StudentVerificationRequest,
)


def list_students(
    db: Session,
    department: Optional[str] = None,
    is_verified: Optional[bool] = None,
    placement_status: Optional[PlacementStatus] = None,
    search: Optional[str] = None,
) -> List[StudentProfileResponse]:
    """List student profiles with optional department, verification, placement, and text filters."""
    query = (
        db.query(StudentProfile)
        .join(StudentProfile.user)
        .options(joinedload(StudentProfile.user), joinedload(StudentProfile.resumes))
    )

    if department:
        query = query.filter(StudentProfile.department == department.strip())
    if is_verified is not None:
        query = query.filter(StudentProfile.is_verified == is_verified)
    if placement_status is not None:
        query = query.filter(StudentProfile.placement_status == placement_status)
    if search:
        pattern = f"%{search.strip()}%"
        query = query.filter(
            or_(
                User.full_name.ilike(pattern),
                User.email.ilike(pattern),
                StudentProfile.roll_number.ilike(pattern),
                StudentProfile.department.ilike(pattern),
            )
        )

    profiles = query.order_by(StudentProfile.created_at.desc()).all()
    return [serialize_student_profile(profile) for profile in profiles]


def verify_student(
    student_id: int, payload: StudentVerificationRequest, db: Session
) -> StudentProfileResponse:
    """Verify or unverify a student's academic profile."""
    profile = (
        db.query(StudentProfile)
        .options(joinedload(StudentProfile.user), joinedload(StudentProfile.resumes))
        .filter(StudentProfile.id == student_id)
        .first()
    )
    if profile is None:
        raise AppException(
            message="Student profile not found.",
            status_code=status.HTTP_404_NOT_FOUND,
        )

    profile.is_verified = payload.is_verified
    db.commit()
    db.refresh(profile)
    return serialize_student_profile(profile)


def update_student_account_status(
    student_id: int, payload: StudentAccountStatusRequest, db: Session
) -> StudentProfileResponse:
    """Activate/deactivate a student account or update placement status."""
    profile = (
        db.query(StudentProfile)
        .options(joinedload(StudentProfile.user), joinedload(StudentProfile.resumes))
        .filter(StudentProfile.id == student_id)
        .first()
    )
    if profile is None:
        raise AppException(
            message="Student profile not found.",
            status_code=status.HTTP_404_NOT_FOUND,
        )

    if payload.is_active is not None:
        profile.user.is_active = payload.is_active
    if payload.placement_status is not None:
        profile.placement_status = payload.placement_status

    db.commit()
    db.refresh(profile)
    return serialize_student_profile(profile)


def list_companies(
    db: Session,
    verification_status: Optional[VerificationStatus] = None,
    search: Optional[str] = None,
) -> List[CompanyResponse]:
    """List companies with optional verification status and search filters."""
    query = db.query(Company)
    if verification_status is not None:
        query = query.filter(Company.verification_status == verification_status)
    if search:
        pattern = f"%{search.strip()}%"
        query = query.filter(
            or_(
                Company.name.ilike(pattern),
                Company.industry.ilike(pattern),
                Company.location.ilike(pattern),
                Company.hr_name.ilike(pattern),
            )
        )

    companies = query.order_by(Company.created_at.desc()).all()
    return [CompanyResponse.model_validate(item) for item in companies]


def create_company_by_officer(
    officer_user: User, payload: CompanyProfileUpsertRequest, db: Session
) -> CompanyResponse:
    """Create a pre-verified company entry directly as a Placement Officer."""
    company = Company(
        user_id=None,
        name=payload.name.strip(),
        industry=payload.industry.strip(),
        website=payload.website.strip() if payload.website else None,
        location=payload.location.strip(),
        description=payload.description.strip() if payload.description else None,
        hr_name=payload.hr_name.strip(),
        hr_email=payload.hr_email.strip().lower(),
        hr_phone=payload.hr_phone.strip() if payload.hr_phone else None,
        verification_status=VerificationStatus.VERIFIED,
        verified_by=officer_user.id,
        verification_remarks="Added and verified by Placement Officer.",
    )
    db.add(company)
    db.commit()
    db.refresh(company)
    return CompanyResponse.model_validate(company)


def verify_company(
    officer_user: User,
    company_id: int,
    payload: CompanyVerificationRequest,
    db: Session,
) -> CompanyResponse:
    """Approve or reject a company's verification status."""
    company = db.query(Company).filter(Company.id == company_id).first()
    if company is None:
        raise AppException(
            message="Company not found.",
            status_code=status.HTTP_404_NOT_FOUND,
        )

    company.verification_status = VerificationStatus(payload.verification_status)
    company.verified_by = officer_user.id
    company.verification_remarks = (
        payload.verification_remarks.strip() if payload.verification_remarks else None
    )

    db.commit()
    db.refresh(company)
    return CompanyResponse.model_validate(company)


def download_student_resume(resume_id: int, db: Session) -> FileResponse:
    """Allow a Placement Officer to download any student's uploaded resume."""
    resume = db.query(Resume).filter(Resume.id == resume_id).first()
    if resume is None or not Path(resume.file_path).is_file():
        raise AppException(
            message="Resume file not found.",
            status_code=status.HTTP_404_NOT_FOUND,
        )
    return FileResponse(
        path=resume.file_path,
        media_type="application/pdf",
        filename=resume.file_name,
    )
