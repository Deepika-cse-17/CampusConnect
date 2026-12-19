from app.views.auth_schema import (
    AuthTokenResponse,
    LoginRequest,
    MessageResponse,
    RegisterRequest,
    UserResponse,
)
from app.views.company_schema import (
    CompanyProfileUpsertRequest,
    CompanyResponse,
    CompanyVerificationRequest,
)
from app.views.dashboard_schema import (
    CompanyDashboardSummary,
    OfficerDashboardSummary,
    StudentDashboardSummary,
)
from app.views.student_schema import (
    ResumeResponse,
    StudentAccountStatusRequest,
    StudentProfileResponse,
    StudentProfileUpsertRequest,
    StudentVerificationRequest,
)

__all__ = [
    "AuthTokenResponse",
    "CompanyDashboardSummary",
    "CompanyProfileUpsertRequest",
    "CompanyResponse",
    "CompanyVerificationRequest",
    "LoginRequest",
    "MessageResponse",
    "OfficerDashboardSummary",
    "RegisterRequest",
    "ResumeResponse",
    "StudentAccountStatusRequest",
    "StudentDashboardSummary",
    "StudentProfileResponse",
    "StudentProfileUpsertRequest",
    "StudentVerificationRequest",
    "UserResponse",
]
