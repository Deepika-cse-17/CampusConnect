from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.controllers import auth_controller
from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.models.user import User
from app.views.auth_schema import AuthTokenResponse, LoginRequest, RegisterRequest, UserResponse

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post(
    "/register",
    response_model=AuthTokenResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Register a new Student or Company account",
)
def register(payload: RegisterRequest, db: Session = Depends(get_db)) -> AuthTokenResponse:
    return auth_controller.register_user(payload=payload, db=db)


@router.post(
    "/login",
    response_model=AuthTokenResponse,
    summary="Log in with email and password to receive a JWT token",
)
def login(payload: LoginRequest, db: Session = Depends(get_db)) -> AuthTokenResponse:
    return auth_controller.login_user(payload=payload, db=db)


@router.get(
    "/me",
    response_model=UserResponse,
    summary="Get the currently authenticated user's account details",
)
def get_me(current_user: User = Depends(get_current_user)) -> UserResponse:
    return auth_controller.get_authenticated_user(current_user=current_user)
