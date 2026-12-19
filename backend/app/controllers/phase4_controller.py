from datetime import datetime, timezone

from fastapi import status
from sqlalchemy import func, or_
from sqlalchemy.orm import Session

from app.controllers.placement_controller import serialize_application
from app.core.exceptions import AppException
from app.models.announcement import Announcement, AnnouncementTarget
from app.models.application import Application, ApplicationStatus
from app.models.company import Company
from app.models.interview import Interview, InterviewMode, InterviewStatus
from app.models.opportunity import Opportunity
from app.models.placement_drive import PlacementDrive
from app.models.student_profile import PlacementStatus, StudentProfile
from app.models.user import User, UserRole
from app.views.announcement_schema import AnnouncementCreateRequest, AnnouncementResponse
from app.views.analytics_schema import (
    CompanyPlacementMetric,
    DepartmentPlacementMetric,
    PlacementAnalyticsResponse,
)
from app.views.application_schema import ApplicationResponse, ApplicationStatusRequest
from app.views.interview_schema import (
    InterviewCreateRequest,
    InterviewResponse,
    InterviewUpdateRequest,
)


def _interview_query(db: Session):
    return (
        db.query(Interview, Application, StudentProfile, User, Opportunity, Company)
        .join(Application, Interview.application_id == Application.id)
        .join(StudentProfile, Application.student_id == StudentProfile.id)
        .join(User, StudentProfile.user_id == User.id)
        .join(Opportunity, Application.opportunity_id == Opportunity.id)
        .join(Company, Opportunity.company_id == Company.id)
    )


def _serialize_interview(row) -> InterviewResponse:
    interview, application, profile, user, opportunity, company = row
    return InterviewResponse(
        id=interview.id,
        application_id=application.id,
        student_name=user.full_name,
        roll_number=profile.roll_number,
        company_name=company.name,
        opportunity_title=opportunity.title,
        round_name=interview.round_name,
        interview_mode=interview.interview_mode,
        scheduled_at=(
            interview.scheduled_at.replace(tzinfo=timezone.utc)
            if interview.scheduled_at.tzinfo is None
            else interview.scheduled_at
        ),
        duration_minutes=interview.duration_minutes,
        location_or_link=interview.location_or_link,
        status=interview.status,
        feedback=interview.feedback,
        scheduled_by=interview.scheduled_by,
        created_at=interview.created_at,
    )


def list_interviews(user: User, db: Session) -> list[InterviewResponse]:
    query = _interview_query(db)
    if user.role == UserRole.STUDENT:
        query = query.filter(StudentProfile.user_id == user.id)
    elif user.role == UserRole.COMPANY:
        query = query.filter(Company.user_id == user.id)
    rows = query.order_by(Interview.scheduled_at.asc()).all()
    return [_serialize_interview(row) for row in rows]


def _get_application_for_actor(application_id: int, user: User, db: Session) -> Application:
    application = db.query(Application).filter(Application.id == application_id).first()
    if application is None:
        raise AppException("Application not found.", status.HTTP_404_NOT_FOUND)
    if user.role == UserRole.COMPANY:
        company = db.query(Company).filter(Company.user_id == user.id).first()
        opportunity = db.query(Opportunity).filter(
            Opportunity.id == application.opportunity_id
        ).first()
        if company is None or opportunity is None or opportunity.company_id != company.id:
            raise AppException(
                "You cannot manage interviews for this application.",
                status.HTTP_403_FORBIDDEN,
            )
    if application.status in (
        ApplicationStatus.SELECTED,
        ApplicationStatus.REJECTED,
        ApplicationStatus.WITHDRAWN,
    ):
        raise AppException(
            "Interviews cannot be scheduled for selected, rejected, or withdrawn applications.",
            status.HTTP_400_BAD_REQUEST,
        )
    return application


def create_interview(
    user: User, payload: InterviewCreateRequest, db: Session
) -> InterviewResponse:
    application = _get_application_for_actor(payload.application_id, user, db)
    scheduled_at = payload.scheduled_at
    if scheduled_at.tzinfo is None:
        scheduled_at = scheduled_at.replace(tzinfo=timezone.utc)
    if scheduled_at <= datetime.now(timezone.utc):
        raise AppException("Interview time must be in the future.", status.HTTP_400_BAD_REQUEST)

    interview = Interview(
        application_id=application.id,
        round_name=payload.round_name.strip(),
        interview_mode=InterviewMode(payload.interview_mode),
        scheduled_at=scheduled_at,
        duration_minutes=payload.duration_minutes,
        location_or_link=payload.location_or_link.strip(),
        scheduled_by=user.id,
    )
    db.add(interview)
    application.status = ApplicationStatus.INTERVIEW_SCHEDULED
    db.commit()
    db.refresh(interview)
    row = _interview_query(db).filter(Interview.id == interview.id).first()
    return _serialize_interview(row)


def update_interview(
    interview_id: int, user: User, payload: InterviewUpdateRequest, db: Session
) -> InterviewResponse:
    query = _interview_query(db).filter(Interview.id == interview_id)
    row = query.first()
    if row is None:
        raise AppException("Interview not found.", status.HTTP_404_NOT_FOUND)
    interview = row[0]
    if user.role == UserRole.COMPANY and row[5].user_id != user.id:
        raise AppException("You cannot update this interview.", status.HTTP_403_FORBIDDEN)
    if user.role == UserRole.STUDENT:
        raise AppException("Students cannot update interview details.", status.HTTP_403_FORBIDDEN)
    interview.status = InterviewStatus(payload.status)
    interview.feedback = payload.feedback.strip() if payload.feedback else None
    db.commit()
    db.refresh(interview)
    return _serialize_interview(_interview_query(db).filter(Interview.id == interview.id).first())


def list_applications(db: Session) -> list[ApplicationResponse]:
    applications = db.query(Application).order_by(Application.applied_at.desc()).all()
    return [serialize_application(application, db) for application in applications]


def update_application(
    application_id: int, payload: ApplicationStatusRequest, db: Session
) -> ApplicationResponse:
    application = db.query(Application).filter(Application.id == application_id).first()
    if application is None:
        raise AppException("Application not found.", status.HTTP_404_NOT_FOUND)
    if application.status == ApplicationStatus.WITHDRAWN:
        raise AppException("Withdrawn applications cannot be updated.", status.HTTP_400_BAD_REQUEST)
    application.status = ApplicationStatus(payload.status)
    application.remarks = payload.remarks.strip() if payload.remarks else None
    profile = db.query(StudentProfile).filter(StudentProfile.id == application.student_id).first()
    if profile is not None and application.status == ApplicationStatus.SELECTED:
        profile.placement_status = PlacementStatus.PLACED
    db.commit()
    db.refresh(application)
    return serialize_application(application, db)


def list_announcements(user: User, db: Session) -> list[AnnouncementResponse]:
    query = db.query(Announcement)
    if user.role != UserRole.OFFICER:
        target = (
            AnnouncementTarget.STUDENT
            if user.role == UserRole.STUDENT
            else AnnouncementTarget.COMPANY
        )
        query = query.filter(
            or_(
                Announcement.target_role == AnnouncementTarget.ALL,
                Announcement.target_role == target,
            )
        )
    return [
        AnnouncementResponse.model_validate(item)
        for item in query.order_by(Announcement.created_at.desc()).all()
    ]


def create_announcement(
    officer: User, payload: AnnouncementCreateRequest, db: Session
) -> AnnouncementResponse:
    if payload.drive_id is not None and not db.query(PlacementDrive).filter(
        PlacementDrive.id == payload.drive_id
    ).first():
        raise AppException("Placement drive not found.", status.HTTP_404_NOT_FOUND)
    announcement = Announcement(
        title=payload.title.strip(),
        content=payload.content.strip(),
        target_role=AnnouncementTarget(payload.target_role),
        drive_id=payload.drive_id,
        created_by=officer.id,
    )
    db.add(announcement)
    db.commit()
    db.refresh(announcement)
    return AnnouncementResponse.model_validate(announcement)


def delete_announcement(announcement_id: int, db: Session) -> None:
    announcement = db.query(Announcement).filter(Announcement.id == announcement_id).first()
    if announcement is None:
        raise AppException("Announcement not found.", status.HTTP_404_NOT_FOUND)
    db.delete(announcement)
    db.commit()


def placement_analytics(db: Session) -> PlacementAnalyticsResponse:
    total_students = db.query(StudentProfile).count()
    verified_students = db.query(StudentProfile).filter(
        StudentProfile.is_verified.is_(True)
    ).count()
    placed_students = db.query(StudentProfile).filter(
        StudentProfile.placement_status == PlacementStatus.PLACED
    ).count()
    total_applications = db.query(Application).count()
    total_offers = db.query(Application).filter(
        Application.status == ApplicationStatus.SELECTED
    ).count()
    average_ctc = (
        db.query(func.avg(Opportunity.ctc_lpa))
        .join(Application, Application.opportunity_id == Opportunity.id)
        .filter(
            Application.status == ApplicationStatus.SELECTED,
            Opportunity.ctc_lpa.is_not(None),
        )
        .scalar()
    )

    department_breakdown = []
    for department, count in db.query(
        StudentProfile.department, func.count(StudentProfile.id)
    ).group_by(StudentProfile.department).all():
        placed = db.query(StudentProfile).filter(
            StudentProfile.department == department,
            StudentProfile.placement_status == PlacementStatus.PLACED,
        ).count()
        department_breakdown.append(
            DepartmentPlacementMetric(
                department=department,
                total_students=count,
                placed_students=placed,
                placement_rate=round(placed * 100 / count, 2) if count else 0,
            )
        )

    company_breakdown = []
    for company in db.query(Company).order_by(Company.name.asc()).all():
        applications_count = (
            db.query(Application)
            .join(Opportunity, Application.opportunity_id == Opportunity.id)
            .filter(Opportunity.company_id == company.id)
            .count()
        )
        offers_count = (
            db.query(Application)
            .join(Opportunity, Application.opportunity_id == Opportunity.id)
            .filter(
                Opportunity.company_id == company.id,
                Application.status == ApplicationStatus.SELECTED,
            )
            .count()
        )
        company_average_ctc = (
            db.query(func.avg(Opportunity.ctc_lpa))
            .join(Application, Application.opportunity_id == Opportunity.id)
            .filter(
                Opportunity.company_id == company.id,
                Application.status == ApplicationStatus.SELECTED,
                Opportunity.ctc_lpa.is_not(None),
            )
            .scalar()
        )
        company_breakdown.append(
            CompanyPlacementMetric(
                company_id=company.id,
                company_name=company.name,
                applications=applications_count,
                offers=offers_count,
                average_ctc_lpa=(
                    round(float(company_average_ctc), 2)
                    if company_average_ctc is not None
                    else None
                ),
            )
        )

    return PlacementAnalyticsResponse(
        total_students=total_students,
        verified_students=verified_students,
        placed_students=placed_students,
        placement_rate=(
            round(placed_students * 100 / total_students, 2) if total_students else 0
        ),
        total_applications=total_applications,
        total_offers=total_offers,
        average_offer_ctc_lpa=round(float(average_ctc), 2) if average_ctc is not None else None,
        department_breakdown=department_breakdown,
        company_breakdown=company_breakdown,
    )
