from pathlib import Path
from typing import List, Optional

from fastapi import UploadFile, status
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session, joinedload

from app.core.exceptions import AppException
from app.models.resume import Resume
from app.models.student_profile import PlacementStatus, StudentProfile
from app.models.user import User
from app.utils.file_storage import delete_stored_file, save_resume_pdf
from app.views.student_schema import (
    ResumeResponse,
    StudentProfileResponse,
    StudentProfileUpsertRequest,
)


def serialize_student_profile(profile: StudentProfile) -> StudentProfileResponse:
    """Map a StudentProfile ORM object (with joined user & resumes) to a response schema."""
    return StudentProfileResponse(
        id=profile.id,
        user_id=profile.user_id,
        full_name=profile.user.full_name,
        email=profile.user.email,
        is_active=profile.user.is_active,
        roll_number=profile.roll_number,
        department=profile.department,
        graduation_year=profile.graduation_year,
        cgpa=profile.cgpa,
        active_backlogs=profile.active_backlogs,
        phone=profile.phone,
        skills=profile.skills or [],
        linkedin_url=profile.linkedin_url,
        github_url=profile.github_url,
        placement_status=profile.placement_status,
        is_verified=profile.is_verified,
        resume_count=len(profile.resumes) if profile.resumes is not None else 0,
        created_at=profile.created_at,
        updated_at=profile.updated_at,
    )


def _get_profile_or_404(user: User, db: Session) -> StudentProfile:
    profile = (
        db.query(StudentProfile)
        .options(joinedload(StudentProfile.user), joinedload(StudentProfile.resumes))
        .filter(StudentProfile.user_id == user.id)
        .first()
    )
    if profile is None:
        raise AppException(
            message="Please complete and save your student profile first.",
            status_code=status.HTTP_404_NOT_FOUND,
        )
    return profile


def get_my_profile(user: User, db: Session) -> Optional[StudentProfileResponse]:
    """Return the authenticated student's profile if created, otherwise None."""
    profile = (
        db.query(StudentProfile)
        .options(joinedload(StudentProfile.user), joinedload(StudentProfile.resumes))
        .filter(StudentProfile.user_id == user.id)
        .first()
    )
    if profile is None:
        return None
    return serialize_student_profile(profile)


def upsert_my_profile(
    user: User, payload: StudentProfileUpsertRequest, db: Session
) -> StudentProfileResponse:
    """Create or update the authenticated student's academic profile."""
    normalized_roll = payload.roll_number.strip().upper()
    cleaned_skills = [skill.strip() for skill in payload.skills if skill and skill.strip()]

    existing_roll = (
        db.query(StudentProfile)
        .filter(
            StudentProfile.roll_number == normalized_roll,
            StudentProfile.user_id != user.id,
        )
        .first()
    )
    if existing_roll is not None:
        raise AppException(
            message="This roll number is already registered to another student.",
            status_code=status.HTTP_409_CONFLICT,
        )

    profile = (
        db.query(StudentProfile)
        .options(joinedload(StudentProfile.user), joinedload(StudentProfile.resumes))
        .filter(StudentProfile.user_id == user.id)
        .first()
    )

    if profile is None:
        profile = StudentProfile(
            user_id=user.id,
            roll_number=normalized_roll,
            department=payload.department.strip(),
            graduation_year=payload.graduation_year,
            cgpa=payload.cgpa,
            active_backlogs=payload.active_backlogs,
            phone=payload.phone.strip() if payload.phone else None,
            skills=cleaned_skills,
            linkedin_url=payload.linkedin_url.strip() if payload.linkedin_url else None,
            github_url=payload.github_url.strip() if payload.github_url else None,
            placement_status=PlacementStatus.UNPLACED,
            is_verified=False,
        )
        db.add(profile)
    else:
        academic_changed = (
            profile.roll_number != normalized_roll
            or profile.department != payload.department.strip()
            or profile.graduation_year != payload.graduation_year
            or profile.cgpa != payload.cgpa
            or profile.active_backlogs != payload.active_backlogs
        )
        profile.roll_number = normalized_roll
        profile.department = payload.department.strip()
        profile.graduation_year = payload.graduation_year
        profile.cgpa = payload.cgpa
        profile.active_backlogs = payload.active_backlogs
        profile.phone = payload.phone.strip() if payload.phone else None
        profile.skills = cleaned_skills
        profile.linkedin_url = payload.linkedin_url.strip() if payload.linkedin_url else None
        profile.github_url = payload.github_url.strip() if payload.github_url else None
        if academic_changed:
            profile.is_verified = False

    db.commit()
    refreshed = _get_profile_or_404(user, db)
    return serialize_student_profile(refreshed)


def list_my_resumes(user: User, db: Session) -> List[ResumeResponse]:
    """List all resumes uploaded by the authenticated student."""
    profile = (
        db.query(StudentProfile)
        .options(joinedload(StudentProfile.resumes))
        .filter(StudentProfile.user_id == user.id)
        .first()
    )
    if profile is None:
        return []
    return [ResumeResponse.model_validate(item) for item in profile.resumes]


async def upload_resume(
    user: User,
    title: str,
    file: UploadFile,
    is_default: bool,
    db: Session,
) -> ResumeResponse:
    """Validate and save a new PDF resume for the authenticated student."""
    profile = _get_profile_or_404(user, db)
    cleaned_title = title.strip()
    if len(cleaned_title) < 2:
        raise AppException(
            message="Resume title must be at least 2 characters.",
            status_code=status.HTTP_400_BAD_REQUEST,
        )

    file_name, file_path, file_size = await save_resume_pdf(file, profile.id)
    has_existing = len(profile.resumes) > 0
    should_be_default = is_default or not has_existing

    if should_be_default:
        db.query(Resume).filter(Resume.student_id == profile.id).update({"is_default": False})

    resume = Resume(
        student_id=profile.id,
        title=cleaned_title,
        file_name=file_name,
        file_path=file_path,
        file_size=file_size,
        is_default=should_be_default,
    )
    db.add(resume)
    db.commit()
    db.refresh(resume)
    return ResumeResponse.model_validate(resume)


def set_default_resume(user: User, resume_id: int, db: Session) -> ResumeResponse:
    """Mark one of the student's resumes as the default resume."""
    profile = _get_profile_or_404(user, db)
    target = (
        db.query(Resume)
        .filter(Resume.id == resume_id, Resume.student_id == profile.id)
        .first()
    )
    if target is None:
        raise AppException(
            message="Resume not found.",
            status_code=status.HTTP_404_NOT_FOUND,
        )

    db.query(Resume).filter(Resume.student_id == profile.id).update({"is_default": False})
    target.is_default = True
    db.commit()
    db.refresh(target)
    return ResumeResponse.model_validate(target)


def delete_resume(user: User, resume_id: int, db: Session) -> None:
    """Delete a student's resume from disk and database."""
    profile = _get_profile_or_404(user, db)
    target = (
        db.query(Resume)
        .filter(Resume.id == resume_id, Resume.student_id == profile.id)
        .first()
    )
    if target is None:
        raise AppException(
            message="Resume not found.",
            status_code=status.HTTP_404_NOT_FOUND,
        )

    was_default = target.is_default
    stored_path = target.file_path
    db.delete(target)
    db.flush()

    if was_default:
        latest = (
            db.query(Resume)
            .filter(Resume.student_id == profile.id)
            .order_by(Resume.uploaded_at.desc())
            .first()
        )
        if latest is not None:
            latest.is_default = True

    db.commit()
    delete_stored_file(stored_path)


def download_my_resume(user: User, resume_id: int, db: Session) -> FileResponse:
    """Serve a student's own resume PDF for download."""
    profile = _get_profile_or_404(user, db)
    resume = (
        db.query(Resume)
        .filter(Resume.id == resume_id, Resume.student_id == profile.id)
        .first()
    )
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
