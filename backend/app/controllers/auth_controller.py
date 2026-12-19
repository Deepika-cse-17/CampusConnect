from fastapi import status
from sqlalchemy.orm import Session

from app.core.exceptions import AppException
from app.core.security import create_access_token, hash_password, verify_password
from app.models.user import User, UserRole
from app.views.auth_schema import AuthTokenResponse, LoginRequest, RegisterRequest, UserResponse


def register_user(payload: RegisterRequest, db: Session) -> AuthTokenResponse:
    """Register a new Student or Company account and issue an initial JWT token."""
    normalized_email = payload.email.strip().lower()
    existing = db.query(User).filter(User.email == normalized_email).first()
    if existing is not None:
        raise AppException(
            message="An account with this email already exists.",
            status_code=status.HTTP_409_CONFLICT,
        )

    user = User(
        full_name=payload.full_name.strip(),
        email=normalized_email,
        password_hash=hash_password(payload.password),
        role=UserRole(payload.role),
        is_active=True,
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    token = create_access_token(subject=str(user.id), role=user.role.value)
    return AuthTokenResponse(
        access_token=token,
        user=UserResponse.model_validate(user),
    )


def login_user(payload: LoginRequest, db: Session) -> AuthTokenResponse:
    """Authenticate an existing user by email and password and issue a JWT token."""
    normalized_email = payload.email.strip().lower()
    user = db.query(User).filter(User.email == normalized_email).first()

    if user is None or not verify_password(payload.password, user.password_hash):
        raise AppException(
            message="Invalid email or password.",
            status_code=status.HTTP_401_UNAUTHORIZED,
        )

    if not user.is_active:
        raise AppException(
            message="Your account has been deactivated. Contact the placement cell.",
            status_code=status.HTTP_403_FORBIDDEN,
        )

    token = create_access_token(subject=str(user.id), role=user.role.value)
    return AuthTokenResponse(
        access_token=token,
        user=UserResponse.model_validate(user),
    )


def get_authenticated_user(current_user: User) -> UserResponse:
    """Serialize the authenticated user model for the profile endpoint."""
    return UserResponse.model_validate(current_user)
