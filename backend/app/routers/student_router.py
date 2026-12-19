from typing import List, Optional

from fastapi import APIRouter, Depends, File, Form, UploadFile, status
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.controllers import student_controller
from app.core.database import get_db
from app.core.dependencies import require_roles
from app.models.user import User, UserRole
from app.views.auth_schema import MessageResponse
from app.views.student_schema import (
    ResumeResponse,
    StudentProfileResponse,
    StudentProfileUpsertRequest,
)
from app.controllers import placement_controller
from app.views.opportunity_schema import OpportunityResponse
from app.views.application_schema import ApplyRequest, ApplicationResponse
from app.controllers import phase4_controller
from app.views.interview_schema import InterviewResponse
from app.controllers import assessment_controller
from app.views.assessment_schema import (
    AssessmentAttemptResponse,
    AssessmentDetailResponse,
    AssessmentResponse,
    AssessmentSubmitRequest,
)

router = APIRouter(prefix="/student", tags=["Student Portal"])


@router.get("/profile", response_model=Optional[StudentProfileResponse])
def get_profile(
    current_user: User = Depends(require_roles(UserRole.STUDENT)),
    db: Session = Depends(get_db),
) -> Optional[StudentProfileResponse]:
    return student_controller.get_my_profile(user=current_user, db=db)


@router.put("/profile", response_model=StudentProfileResponse)
def upsert_profile(
    payload: StudentProfileUpsertRequest,
    current_user: User = Depends(require_roles(UserRole.STUDENT)),
    db: Session = Depends(get_db),
) -> StudentProfileResponse:
    return student_controller.upsert_my_profile(user=current_user, payload=payload, db=db)


@router.get("/resumes", response_model=List[ResumeResponse])
def list_resumes(
    current_user: User = Depends(require_roles(UserRole.STUDENT)),
    db: Session = Depends(get_db),
) -> List[ResumeResponse]:
    return student_controller.list_my_resumes(user=current_user, db=db)


@router.post(
    "/resumes",
    response_model=ResumeResponse,
    status_code=status.HTTP_201_CREATED,
)
async def upload_resume(
    title: str = Form(..., min_length=2, max_length=120),
    is_default: bool = Form(default=False),
    file: UploadFile = File(...),
    current_user: User = Depends(require_roles(UserRole.STUDENT)),
    db: Session = Depends(get_db),
) -> ResumeResponse:
    return await student_controller.upload_resume(
        user=current_user,
        title=title,
        file=file,
        is_default=is_default,
        db=db,
    )


@router.patch("/resumes/{resume_id}/default", response_model=ResumeResponse)
def set_default_resume(
    resume_id: int,
    current_user: User = Depends(require_roles(UserRole.STUDENT)),
    db: Session = Depends(get_db),
) -> ResumeResponse:
    return student_controller.set_default_resume(
        user=current_user, resume_id=resume_id, db=db
    )


@router.delete("/resumes/{resume_id}", response_model=MessageResponse)
def delete_resume(
    resume_id: int,
    current_user: User = Depends(require_roles(UserRole.STUDENT)),
    db: Session = Depends(get_db),
) -> MessageResponse:
    student_controller.delete_resume(user=current_user, resume_id=resume_id, db=db)
    return MessageResponse(message="Resume deleted successfully.")


@router.get("/resumes/{resume_id}/download")
def download_resume(
    resume_id: int,
    current_user: User = Depends(require_roles(UserRole.STUDENT)),
    db: Session = Depends(get_db),
) -> FileResponse:
    return student_controller.download_my_resume(
        user=current_user, resume_id=resume_id, db=db
    )


@router.get("/opportunities", response_model=List[dict])
def opportunities(current_user: User = Depends(require_roles(UserRole.STUDENT)), db: Session = Depends(get_db)):
    return placement_controller.student_opportunities(current_user, db)


@router.post("/applications", response_model=ApplicationResponse, status_code=status.HTTP_201_CREATED)
def apply(payload: ApplyRequest, current_user: User = Depends(require_roles(UserRole.STUDENT)), db: Session = Depends(get_db)):
    return placement_controller.apply_to_opportunity(current_user, payload, db)


@router.get("/applications", response_model=List[ApplicationResponse])
def applications(current_user: User = Depends(require_roles(UserRole.STUDENT)), db: Session = Depends(get_db)):
    return placement_controller.student_applications(current_user, db)


@router.patch("/applications/{application_id}/withdraw", response_model=ApplicationResponse)
def withdraw(application_id: int, current_user: User = Depends(require_roles(UserRole.STUDENT)), db: Session = Depends(get_db)):
    return placement_controller.withdraw_application(current_user, application_id, db)


@router.get("/interviews", response_model=List[InterviewResponse])
def interviews(
    current_user: User = Depends(require_roles(UserRole.STUDENT)),
    db: Session = Depends(get_db),
) -> List[InterviewResponse]:
    return phase4_controller.list_interviews(current_user, db)


@router.get("/assessments", response_model=List[AssessmentResponse])
def assessments(
    current_user: User = Depends(require_roles(UserRole.STUDENT)),
    db: Session = Depends(get_db),
) -> List[AssessmentResponse]:
    return assessment_controller.list_assessments_for_student(current_user, db)


@router.get("/assessments/{assessment_id}", response_model=AssessmentDetailResponse)
def assessment_detail(
    assessment_id: int,
    current_user: User = Depends(require_roles(UserRole.STUDENT)),
    db: Session = Depends(get_db),
) -> AssessmentDetailResponse:
    assessment_controller.list_assessments_for_student(current_user, db)
    return assessment_controller.get_assessment_detail(assessment_id, db)


@router.post("/assessments/{assessment_id}/start", response_model=AssessmentAttemptResponse)
def start_assessment(
    assessment_id: int,
    current_user: User = Depends(require_roles(UserRole.STUDENT)),
    db: Session = Depends(get_db),
) -> AssessmentAttemptResponse:
    return assessment_controller.start_assessment(current_user, assessment_id, db)


@router.post("/assessments/{assessment_id}/submit", response_model=AssessmentAttemptResponse)
def submit_assessment(
    assessment_id: int,
    payload: AssessmentSubmitRequest,
    current_user: User = Depends(require_roles(UserRole.STUDENT)),
    db: Session = Depends(get_db),
) -> AssessmentAttemptResponse:
    return assessment_controller.submit_assessment(current_user, assessment_id, payload, db)


@router.get("/assessment-attempts", response_model=List[AssessmentAttemptResponse])
def assessment_attempts(
    current_user: User = Depends(require_roles(UserRole.STUDENT)),
    db: Session = Depends(get_db),
) -> List[AssessmentAttemptResponse]:
    return assessment_controller.list_attempts_for_student(current_user, db)


@router.get("/assessment-attempts/{attempt_id}", response_model=AssessmentAttemptResponse)
def assessment_attempt_result(
    attempt_id: int,
    current_user: User = Depends(require_roles(UserRole.STUDENT)),
    db: Session = Depends(get_db),
) -> AssessmentAttemptResponse:
    return assessment_controller.get_attempt_result(current_user, attempt_id, db)
