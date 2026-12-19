from datetime import datetime, timezone
from sqlalchemy.orm import Session
from fastapi import status

from app.core.exceptions import AppException
from app.models.company import Company, VerificationStatus
from app.models.placement_drive import PlacementDrive, DriveStatus
from app.models.opportunity import Opportunity, OpportunityType, WorkMode, ApprovalStatus
from app.models.application import Application, ApplicationStatus
from app.models.student_profile import PlacementStatus, StudentProfile
from app.models.resume import Resume
from app.models.user import User
from app.utils.eligibility import evaluate_eligibility
from app.views.placement_schema import DriveUpsertRequest, DriveResponse
from app.views.opportunity_schema import OpportunityUpsertRequest, OpportunityResponse
from app.views.application_schema import ApplyRequest, ApplicationResponse


def serialize_opportunity(item: Opportunity) -> OpportunityResponse:
    company = item.company if hasattr(item, "company") else None
    company_name = company.name if company else ""
    return OpportunityResponse(
        id=item.id, company_id=item.company_id, company_name=company_name, drive_id=item.drive_id,
        title=item.title, opportunity_type=item.opportunity_type, description=item.description,
        location=item.location, work_mode=item.work_mode, ctc_lpa=float(item.ctc_lpa) if item.ctc_lpa is not None else None,
        stipend_monthly=float(item.stipend_monthly) if item.stipend_monthly is not None else None,
        min_cgpa=float(item.min_cgpa), allowed_departments=item.allowed_departments or [],
        max_backlogs=item.max_backlogs, graduation_year=item.graduation_year,
        application_deadline=item.application_deadline, approval_status=item.approval_status,
        created_at=item.created_at,
    )


def list_drives(db: Session) -> list[DriveResponse]:
    return [DriveResponse.model_validate(x) for x in db.query(PlacementDrive).order_by(PlacementDrive.created_at.desc()).all()]


def create_drive(officer: User, payload: DriveUpsertRequest, db: Session) -> DriveResponse:
    if payload.end_date < payload.start_date:
        raise AppException("End date cannot be before start date.", status.HTTP_400_BAD_REQUEST)
    drive = PlacementDrive(**payload.model_dump(), created_by=officer.id)
    db.add(drive); db.commit(); db.refresh(drive)
    return DriveResponse.model_validate(drive)


def list_officer_opportunities(db: Session) -> list[OpportunityResponse]:
    items = db.query(Opportunity).all()
    result = []
    for item in items:
        company = db.query(Company).filter(Company.id == item.company_id).first()
        item.company = company
        result.append(serialize_opportunity(item))
    return result


def create_officer_opportunity(officer: User, payload: OpportunityUpsertRequest, db: Session) -> OpportunityResponse:
    if payload.company_id is None:
        raise AppException("company_id is required.", status.HTTP_400_BAD_REQUEST)
    company = db.query(Company).filter(Company.id == payload.company_id).first()
    if company is None or company.verification_status != VerificationStatus.VERIFIED:
        raise AppException("Opportunity company must exist and be verified.", status.HTTP_400_BAD_REQUEST)
    data = payload.model_dump(exclude={"company_id"})
    opportunity = Opportunity(**data, company_id=company.id, created_by=officer.id,
                             approval_status=ApprovalStatus.PUBLISHED)
    db.add(opportunity); db.commit(); db.refresh(opportunity)
    opportunity.company = company
    return serialize_opportunity(opportunity)


def set_opportunity_status(opportunity_id: int, approval_status: str, db: Session) -> OpportunityResponse:
    item = db.query(Opportunity).filter(Opportunity.id == opportunity_id).first()
    if item is None:
        raise AppException("Opportunity not found.", status.HTTP_404_NOT_FOUND)
    item.approval_status = ApprovalStatus(approval_status)
    db.commit(); db.refresh(item)
    item.company = db.query(Company).filter(Company.id == item.company_id).first()
    return serialize_opportunity(item)


def list_company_opportunities(user: User, db: Session) -> list[OpportunityResponse]:
    company = db.query(Company).filter(Company.user_id == user.id).first()
    if company is None:
        return []
    items = db.query(Opportunity).filter(Opportunity.company_id == company.id).all()
    for item in items: item.company = company
    return [serialize_opportunity(x) for x in items]


def create_company_opportunity(user: User, payload: OpportunityUpsertRequest, db: Session) -> OpportunityResponse:
    company = db.query(Company).filter(Company.user_id == user.id).first()
    if company is None:
        raise AppException("Complete your company profile first.", status.HTTP_400_BAD_REQUEST)
    if company.verification_status != VerificationStatus.VERIFIED:
        raise AppException("Company must be verified before publishing opportunities.", status.HTTP_403_FORBIDDEN)
    data = payload.model_dump(exclude={"company_id", "drive_id"})
    item = Opportunity(**data, company_id=company.id, created_by=user.id,
                       approval_status=ApprovalStatus.PENDING_APPROVAL)
    db.add(item); db.commit(); db.refresh(item); item.company = company
    return serialize_opportunity(item)


def student_opportunities(user: User, db: Session) -> list[dict]:
    profile = db.query(StudentProfile).filter(StudentProfile.user_id == user.id).first()
    if profile is None:
        return []
    result = []
    for item in db.query(Opportunity).filter(Opportunity.approval_status == ApprovalStatus.PUBLISHED).all():
        eligible, reasons = evaluate_eligibility(profile, item)
        company = db.query(Company).filter(Company.id == item.company_id).first()
        item.company = company
        result.append({**serialize_opportunity(item).model_dump(), "is_eligible": eligible,
                       "ineligibility_reasons": reasons})
    return result


def apply_to_opportunity(user: User, payload: ApplyRequest, db: Session) -> ApplicationResponse:
    profile = db.query(StudentProfile).filter(StudentProfile.user_id == user.id).first()
    if profile is None:
        raise AppException("Complete your student profile first.", status.HTTP_400_BAD_REQUEST)
    opportunity = db.query(Opportunity).filter(Opportunity.id == payload.opportunity_id).first()
    if opportunity is None:
        raise AppException("Opportunity not found.", status.HTTP_404_NOT_FOUND)
    if opportunity.approval_status != ApprovalStatus.PUBLISHED:
        raise AppException("Opportunity is not open for applications.", status.HTTP_400_BAD_REQUEST)
    if opportunity.application_deadline.tzinfo is None:
        deadline = opportunity.application_deadline.replace(tzinfo=timezone.utc)
    else:
        deadline = opportunity.application_deadline
    if datetime.now(timezone.utc) > deadline:
        raise AppException("Application deadline has passed.", status.HTTP_400_BAD_REQUEST)
    eligible, reasons = evaluate_eligibility(profile, opportunity)
    if not eligible:
        raise AppException("You are not eligible: " + "; ".join(reasons), status.HTTP_403_FORBIDDEN)
    resume = db.query(Resume).filter(Resume.id == payload.resume_id, Resume.student_id == profile.id).first()
    if resume is None:
        raise AppException("Resume not found.", status.HTTP_404_NOT_FOUND)
    existing = db.query(Application).filter(Application.opportunity_id == opportunity.id,
                                              Application.student_id == profile.id).first()
    if existing:
        raise AppException("You have already applied.", status.HTTP_409_CONFLICT)
    application = Application(opportunity_id=opportunity.id, student_id=profile.id, resume_id=resume.id)
    db.add(application); db.commit(); db.refresh(application)
    return serialize_application(application, db)


def serialize_application(item: Application, db: Session) -> ApplicationResponse:
    opportunity = db.query(Opportunity).filter(Opportunity.id == item.opportunity_id).first()
    company = db.query(Company).filter(Company.id == opportunity.company_id).first()
    profile = db.query(StudentProfile).filter(StudentProfile.id == item.student_id).first()
    return ApplicationResponse(
        id=item.id, opportunity_id=item.opportunity_id, student_id=item.student_id,
        student_name=profile.user.full_name if profile and profile.user else "",
        roll_number=profile.roll_number if profile else "",
        opportunity_title=opportunity.title if opportunity else "", company_name=company.name if company else "",
        resume_id=item.resume_id, status=item.status, remarks=item.remarks, applied_at=item.applied_at,
    )


def student_applications(user: User, db: Session) -> list[ApplicationResponse]:
    profile = db.query(StudentProfile).filter(StudentProfile.user_id == user.id).first()
    if profile is None:
        return []
    return [serialize_application(x, db) for x in db.query(Application).filter(Application.student_id == profile.id).all()]


def withdraw_application(user: User, application_id: int, db: Session) -> ApplicationResponse:
    profile = db.query(StudentProfile).filter(StudentProfile.user_id == user.id).first()
    item = db.query(Application).filter(Application.id == application_id,
                                         Application.student_id == profile.id if profile else False).first()
    if item is None:
        raise AppException("Application not found.", status.HTTP_404_NOT_FOUND)
    if item.status in (ApplicationStatus.SELECTED, ApplicationStatus.REJECTED):
        raise AppException("Final applications cannot be withdrawn.", status.HTTP_400_BAD_REQUEST)
    item.status = ApplicationStatus.WITHDRAWN
    db.commit(); db.refresh(item)
    return serialize_application(item, db)


def company_applications(user: User, db: Session) -> list[ApplicationResponse]:
    company = db.query(Company).filter(Company.user_id == user.id).first()
    if company is None:
        return []
    opportunity_ids = [x.id for x in db.query(Opportunity).filter(Opportunity.company_id == company.id).all()]
    if not opportunity_ids:
        return []
    items = db.query(Application).filter(Application.opportunity_id.in_(opportunity_ids)).all()
    return [serialize_application(x, db) for x in items]


def update_application_status(user: User, application_id: int, status_value: str,
                              remarks: str | None, db: Session) -> ApplicationResponse:
    company = db.query(Company).filter(Company.user_id == user.id).first()
    if company is None:
        raise AppException("Company profile not found.", status.HTTP_404_NOT_FOUND)
    item = db.query(Application).filter(Application.id == application_id).first()
    if item is None:
        raise AppException("Application not found.", status.HTTP_404_NOT_FOUND)
    opportunity = db.query(Opportunity).filter(Opportunity.id == item.opportunity_id).first()
    if opportunity is None or opportunity.company_id != company.id:
        raise AppException("You cannot update this application.", status.HTTP_403_FORBIDDEN)
    item.status = ApplicationStatus(status_value)
    item.remarks = remarks
    if item.status == ApplicationStatus.SELECTED:
        profile = db.query(StudentProfile).filter(StudentProfile.id == item.student_id).first()
        if profile is not None:
            profile.placement_status = PlacementStatus.PLACED
    db.commit(); db.refresh(item)
    return serialize_application(item, db)
