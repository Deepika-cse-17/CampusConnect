from typing import Optional

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.controllers import company_controller
from app.core.database import get_db
from app.core.dependencies import require_roles
from app.models.user import User, UserRole
from app.views.company_schema import CompanyProfileUpsertRequest, CompanyResponse
from app.controllers import placement_controller
from app.views.opportunity_schema import OpportunityUpsertRequest, OpportunityResponse
from app.views.application_schema import ApplicationStatusRequest, ApplicationResponse
from app.controllers import phase4_controller
from app.views.interview_schema import (
    InterviewCreateRequest,
    InterviewResponse,
    InterviewUpdateRequest,
)

router = APIRouter(prefix="/company", tags=["Company Portal"])


@router.get("/profile", response_model=Optional[CompanyResponse])
def get_profile(
    current_user: User = Depends(require_roles(UserRole.COMPANY)),
    db: Session = Depends(get_db),
) -> Optional[CompanyResponse]:
    return company_controller.get_my_company_profile(user=current_user, db=db)


@router.put("/profile", response_model=CompanyResponse)
def upsert_profile(
    payload: CompanyProfileUpsertRequest,
    current_user: User = Depends(require_roles(UserRole.COMPANY)),
    db: Session = Depends(get_db),
) -> CompanyResponse:
    return company_controller.upsert_my_company_profile(
        user=current_user, payload=payload, db=db
    )


@router.get("/opportunities", response_model=list[OpportunityResponse])
def opportunities(current_user: User = Depends(require_roles(UserRole.COMPANY)), db: Session = Depends(get_db)):
    return placement_controller.list_company_opportunities(current_user, db)


@router.post("/opportunities", response_model=OpportunityResponse, status_code=201)
def create_opportunity(payload: OpportunityUpsertRequest, current_user: User = Depends(require_roles(UserRole.COMPANY)), db: Session = Depends(get_db)):
    return placement_controller.create_company_opportunity(current_user, payload, db)


@router.get("/applications", response_model=list[ApplicationResponse])
@router.get("/opportunities/applicants", response_model=list[ApplicationResponse])
def applicants(current_user: User = Depends(require_roles(UserRole.COMPANY)), db: Session = Depends(get_db)):
    return placement_controller.company_applications(current_user, db)


@router.patch("/applications/{application_id}/status", response_model=ApplicationResponse)
def update_application(application_id: int, payload: ApplicationStatusRequest, current_user: User = Depends(require_roles(UserRole.COMPANY)), db: Session = Depends(get_db)):
    return placement_controller.update_application_status(
        current_user, application_id, payload.status, payload.remarks, db
    )


@router.get("/interviews", response_model=list[InterviewResponse])
def interviews(
    current_user: User = Depends(require_roles(UserRole.COMPANY)),
    db: Session = Depends(get_db),
) -> list[InterviewResponse]:
    return phase4_controller.list_interviews(current_user, db)


@router.post("/interviews", response_model=InterviewResponse, status_code=201)
def create_interview(
    payload: InterviewCreateRequest,
    current_user: User = Depends(require_roles(UserRole.COMPANY)),
    db: Session = Depends(get_db),
) -> InterviewResponse:
    return phase4_controller.create_interview(current_user, payload, db)


@router.patch("/interviews/{interview_id}", response_model=InterviewResponse)
def update_interview(
    interview_id: int,
    payload: InterviewUpdateRequest,
    current_user: User = Depends(require_roles(UserRole.COMPANY)),
    db: Session = Depends(get_db),
) -> InterviewResponse:
    return phase4_controller.update_interview(interview_id, current_user, payload, db)
