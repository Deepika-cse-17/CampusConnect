from typing import List, Optional

from fastapi import APIRouter, Depends, Query, status
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.controllers import officer_controller
from app.core.database import get_db
from app.core.dependencies import require_roles
from app.models.company import VerificationStatus
from app.models.student_profile import PlacementStatus
from app.models.user import User, UserRole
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
from app.controllers import placement_controller
from app.views.placement_schema import DriveUpsertRequest, DriveResponse
from app.views.opportunity_schema import OpportunityUpsertRequest, OpportunityResponse, OpportunityStatusRequest
from app.controllers import phase4_controller
from app.views.announcement_schema import (
    AnnouncementCreateRequest,
    AnnouncementDeleteResponse,
    AnnouncementResponse,
)
from app.views.analytics_schema import PlacementAnalyticsResponse
from app.views.application_schema import ApplicationResponse, ApplicationStatusRequest
from app.views.interview_schema import (
    InterviewCreateRequest,
    InterviewResponse,
    InterviewUpdateRequest,
)
from app.controllers import assessment_controller
from app.views.assessment_schema import (
    AssessmentCreateRequest,
    AssessmentDetailResponse,
    AssessmentProgrammingGradeRequest,
    AssessmentRankingEntry,
    AssessmentReviewSubmission,
    AssessmentResponse,
)

router = APIRouter(prefix="/officer", tags=["Placement Officer Portal"])


@router.get("/students", response_model=List[StudentProfileResponse])
def list_students(
    department: Optional[str] = Query(default=None),
    is_verified: Optional[bool] = Query(default=None),
    placement_status: Optional[PlacementStatus] = Query(default=None),
    search: Optional[str] = Query(default=None),
    _current_user: User = Depends(require_roles(UserRole.OFFICER)),
    db: Session = Depends(get_db),
) -> List[StudentProfileResponse]:
    return officer_controller.list_students(
        db=db,
        department=department,
        is_verified=is_verified,
        placement_status=placement_status,
        search=search,
    )


@router.patch("/students/{student_id}/verify", response_model=StudentProfileResponse)
def verify_student(
    student_id: int,
    payload: StudentVerificationRequest,
    _current_user: User = Depends(require_roles(UserRole.OFFICER)),
    db: Session = Depends(get_db),
) -> StudentProfileResponse:
    return officer_controller.verify_student(
        student_id=student_id, payload=payload, db=db
    )


@router.patch("/students/{student_id}/status", response_model=StudentProfileResponse)
def update_student_status(
    student_id: int,
    payload: StudentAccountStatusRequest,
    _current_user: User = Depends(require_roles(UserRole.OFFICER)),
    db: Session = Depends(get_db),
) -> StudentProfileResponse:
    return officer_controller.update_student_account_status(
        student_id=student_id, payload=payload, db=db
    )


@router.get("/companies", response_model=List[CompanyResponse])
def list_companies(
    verification_status: Optional[VerificationStatus] = Query(default=None),
    search: Optional[str] = Query(default=None),
    _current_user: User = Depends(require_roles(UserRole.OFFICER)),
    db: Session = Depends(get_db),
) -> List[CompanyResponse]:
    return officer_controller.list_companies(
        db=db, verification_status=verification_status, search=search
    )


@router.post(
    "/companies",
    response_model=CompanyResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_company(
    payload: CompanyProfileUpsertRequest,
    current_user: User = Depends(require_roles(UserRole.OFFICER)),
    db: Session = Depends(get_db),
) -> CompanyResponse:
    return officer_controller.create_company_by_officer(
        officer_user=current_user, payload=payload, db=db
    )


@router.patch("/companies/{company_id}/verify", response_model=CompanyResponse)
def verify_company(
    company_id: int,
    payload: CompanyVerificationRequest,
    current_user: User = Depends(require_roles(UserRole.OFFICER)),
    db: Session = Depends(get_db),
) -> CompanyResponse:
    return officer_controller.verify_company(
        officer_user=current_user, company_id=company_id, payload=payload, db=db
    )


@router.get("/resumes/{resume_id}/download")
def download_student_resume(
    resume_id: int,
    _current_user: User = Depends(require_roles(UserRole.OFFICER)),
    db: Session = Depends(get_db),
) -> FileResponse:
    return officer_controller.download_student_resume(resume_id=resume_id, db=db)


@router.get("/drives", response_model=List[DriveResponse])
def list_drives(_current_user: User = Depends(require_roles(UserRole.OFFICER)), db: Session = Depends(get_db)):
    return placement_controller.list_drives(db)


@router.post("/drives", response_model=DriveResponse, status_code=status.HTTP_201_CREATED)
def create_drive(payload: DriveUpsertRequest, current_user: User = Depends(require_roles(UserRole.OFFICER)), db: Session = Depends(get_db)):
    return placement_controller.create_drive(current_user, payload, db)


@router.get("/opportunities", response_model=List[OpportunityResponse])
def officer_opportunities(_current_user: User = Depends(require_roles(UserRole.OFFICER)), db: Session = Depends(get_db)):
    return placement_controller.list_officer_opportunities(db)


@router.post("/opportunities", response_model=OpportunityResponse, status_code=status.HTTP_201_CREATED)
def create_opportunity(payload: OpportunityUpsertRequest, current_user: User = Depends(require_roles(UserRole.OFFICER)), db: Session = Depends(get_db)):
    return placement_controller.create_officer_opportunity(current_user, payload, db)


@router.patch("/opportunities/{opportunity_id}/status", response_model=OpportunityResponse)
def set_opportunity_status(opportunity_id: int, payload: OpportunityStatusRequest, _current_user: User = Depends(require_roles(UserRole.OFFICER)), db: Session = Depends(get_db)):
    return placement_controller.set_opportunity_status(opportunity_id, payload.approval_status, db)


@router.get("/applications", response_model=List[ApplicationResponse])
def applications(
    _current_user: User = Depends(require_roles(UserRole.OFFICER)),
    db: Session = Depends(get_db),
) -> List[ApplicationResponse]:
    return phase4_controller.list_applications(db)


@router.patch("/applications/{application_id}/status", response_model=ApplicationResponse)
def update_application(
    application_id: int,
    payload: ApplicationStatusRequest,
    _current_user: User = Depends(require_roles(UserRole.OFFICER)),
    db: Session = Depends(get_db),
) -> ApplicationResponse:
    return phase4_controller.update_application(application_id, payload, db)


@router.get("/interviews", response_model=List[InterviewResponse])
def interviews(
    current_user: User = Depends(require_roles(UserRole.OFFICER)),
    db: Session = Depends(get_db),
) -> List[InterviewResponse]:
    return phase4_controller.list_interviews(current_user, db)


@router.post(
    "/interviews",
    response_model=InterviewResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_interview(
    payload: InterviewCreateRequest,
    current_user: User = Depends(require_roles(UserRole.OFFICER)),
    db: Session = Depends(get_db),
) -> InterviewResponse:
    return phase4_controller.create_interview(current_user, payload, db)


@router.patch("/interviews/{interview_id}", response_model=InterviewResponse)
def update_interview(
    interview_id: int,
    payload: InterviewUpdateRequest,
    current_user: User = Depends(require_roles(UserRole.OFFICER)),
    db: Session = Depends(get_db),
) -> InterviewResponse:
    return phase4_controller.update_interview(interview_id, current_user, payload, db)


@router.post(
    "/announcements",
    response_model=AnnouncementResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_announcement(
    payload: AnnouncementCreateRequest,
    current_user: User = Depends(require_roles(UserRole.OFFICER)),
    db: Session = Depends(get_db),
) -> AnnouncementResponse:
    return phase4_controller.create_announcement(current_user, payload, db)


@router.delete(
    "/announcements/{announcement_id}",
    response_model=AnnouncementDeleteResponse,
)
def delete_announcement(
    announcement_id: int,
    _current_user: User = Depends(require_roles(UserRole.OFFICER)),
    db: Session = Depends(get_db),
) -> AnnouncementDeleteResponse:
    phase4_controller.delete_announcement(announcement_id, db)
    return AnnouncementDeleteResponse(message="Announcement deleted.")


@router.get("/analytics/summary", response_model=PlacementAnalyticsResponse)
def analytics(
    _current_user: User = Depends(require_roles(UserRole.OFFICER)),
    db: Session = Depends(get_db),
) -> PlacementAnalyticsResponse:
    return phase4_controller.placement_analytics(db)


@router.get("/assessments", response_model=List[AssessmentResponse])
def list_assessments(
    _current_user: User = Depends(require_roles(UserRole.OFFICER)),
    db: Session = Depends(get_db),
) -> List[AssessmentResponse]:
    return assessment_controller.list_assessments_for_officer(db)


@router.post(
    "/assessments",
    response_model=AssessmentResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_assessment(
    payload: AssessmentCreateRequest,
    current_user: User = Depends(require_roles(UserRole.OFFICER)),
    db: Session = Depends(get_db),
) -> AssessmentResponse:
    return assessment_controller.create_assessment(current_user, payload, db)


@router.get("/assessments/{assessment_id}", response_model=AssessmentDetailResponse)
def assessment_detail(
    assessment_id: int,
    _current_user: User = Depends(require_roles(UserRole.OFFICER)),
    db: Session = Depends(get_db),
) -> AssessmentDetailResponse:
    return assessment_controller.get_assessment_detail(assessment_id, db)


@router.get("/assessments/{assessment_id}/ranking", response_model=List[AssessmentRankingEntry])
def assessment_ranking(
    assessment_id: int,
    _current_user: User = Depends(require_roles(UserRole.OFFICER)),
    db: Session = Depends(get_db),
) -> List[AssessmentRankingEntry]:
    return assessment_controller.ranking(assessment_id, db)


@router.get(
    "/assessments/{assessment_id}/submissions",
    response_model=List[AssessmentReviewSubmission],
)
def assessment_submissions(
    assessment_id: int,
    _current_user: User = Depends(require_roles(UserRole.OFFICER)),
    db: Session = Depends(get_db),
) -> List[AssessmentReviewSubmission]:
    return assessment_controller.list_submissions_for_review(assessment_id, db)


@router.patch(
    "/assessments/{assessment_id}/attempts/{attempt_id}/questions/{question_id}/grade",
    response_model=AssessmentReviewSubmission,
)
def grade_programming_answer(
    assessment_id: int,
    attempt_id: int,
    question_id: int,
    payload: AssessmentProgrammingGradeRequest,
    _current_user: User = Depends(require_roles(UserRole.OFFICER)),
    db: Session = Depends(get_db),
) -> AssessmentReviewSubmission:
    return assessment_controller.grade_programming_answer(
        assessment_id, attempt_id, question_id, payload, db
    )
