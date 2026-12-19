from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session, joinedload

from app.core.database import get_db
from app.core.dependencies import require_roles
from app.models.company import Company, VerificationStatus
from app.models.student_profile import PlacementStatus, StudentProfile
from app.models.user import User, UserRole
from app.views.dashboard_schema import (
    CompanyDashboardSummary,
    OfficerDashboardSummary,
    StudentDashboardSummary,
)

router = APIRouter(prefix="/dashboard", tags=["Role Dashboards"])


@router.get("/student", response_model=StudentDashboardSummary)
def student_dashboard_overview(
    current_user: User = Depends(require_roles(UserRole.STUDENT)),
    db: Session = Depends(get_db),
) -> StudentDashboardSummary:
    profile = (
        db.query(StudentProfile)
        .options(joinedload(StudentProfile.resumes))
        .filter(StudentProfile.user_id == current_user.id)
        .first()
    )
    if profile is None:
        return StudentDashboardSummary(
            has_profile=False,
            is_verified=False,
            resume_count=0,
        )
    return StudentDashboardSummary(
        has_profile=True,
        is_verified=profile.is_verified,
        placement_status=profile.placement_status,
        resume_count=len(profile.resumes),
        cgpa=profile.cgpa,
        department=profile.department,
    )


@router.get("/officer", response_model=OfficerDashboardSummary)
def officer_dashboard_overview(
    _current_user: User = Depends(require_roles(UserRole.OFFICER)),
    db: Session = Depends(get_db),
) -> OfficerDashboardSummary:
    total_students = db.query(StudentProfile).count()
    verified_students = (
        db.query(StudentProfile).filter(StudentProfile.is_verified.is_(True)).count()
    )
    placed_students = (
        db.query(StudentProfile)
        .filter(StudentProfile.placement_status == PlacementStatus.PLACED)
        .count()
    )
    total_companies = db.query(Company).count()
    verified_companies = (
        db.query(Company)
        .filter(Company.verification_status == VerificationStatus.VERIFIED)
        .count()
    )
    pending_companies = (
        db.query(Company)
        .filter(Company.verification_status == VerificationStatus.PENDING)
        .count()
    )

    return OfficerDashboardSummary(
        total_students=total_students,
        verified_students=verified_students,
        placed_students=placed_students,
        total_companies=total_companies,
        verified_companies=verified_companies,
        pending_companies=pending_companies,
    )


@router.get("/company", response_model=CompanyDashboardSummary)
def company_dashboard_overview(
    current_user: User = Depends(require_roles(UserRole.COMPANY)),
    db: Session = Depends(get_db),
) -> CompanyDashboardSummary:
    company = db.query(Company).filter(Company.user_id == current_user.id).first()
    if company is None:
        return CompanyDashboardSummary(has_profile=False)
    return CompanyDashboardSummary(
        has_profile=True,
        company_name=company.name,
        verification_status=company.verification_status,
        verification_remarks=company.verification_remarks,
    )
