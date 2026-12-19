import os
import uuid
from pathlib import Path
from typing import Tuple

from fastapi import UploadFile, status

from app.core.config import get_settings
from app.core.exceptions import AppException

settings = get_settings()

ALLOWED_PDF_MIME_TYPES = {"application/pdf", "application/x-pdf", "application/octet-stream"}


def get_upload_root() -> Path:
    """Ensure the resume upload directory exists and return its Path."""
    upload_path = Path(settings.UPLOAD_DIR)
    upload_path.mkdir(parents=True, exist_ok=True)
    return upload_path


async def save_resume_pdf(upload_file: UploadFile, student_id: int) -> Tuple[str, str, int]:
    """Validate and persist a PDF resume file on disk, returning (file_name, file_path, file_size)."""
    original_name = Path(upload_file.filename or "resume.pdf").name
    if not original_name.lower().endswith(".pdf"):
        raise AppException(
            message="Only PDF resume files (.pdf) are allowed.",
            status_code=status.HTTP_400_BAD_REQUEST,
        )

    if upload_file.content_type and upload_file.content_type.lower() not in ALLOWED_PDF_MIME_TYPES:
        raise AppException(
            message="Invalid file type. Please upload a valid PDF document.",
            status_code=status.HTTP_400_BAD_REQUEST,
        )

    content = await upload_file.read()
    file_size = len(content)
    max_bytes = settings.MAX_RESUME_SIZE_MB * 1024 * 1024

    if file_size == 0:
        raise AppException(
            message="Uploaded PDF file is empty.",
            status_code=status.HTTP_400_BAD_REQUEST,
        )

    if file_size > max_bytes:
        raise AppException(
            message=f"Resume exceeds maximum allowed size of {settings.MAX_RESUME_SIZE_MB} MB.",
            status_code=status.HTTP_400_BAD_REQUEST,
        )

    if not content.startswith(b"%PDF-"):
        raise AppException(
            message="File content is not a valid PDF document.",
            status_code=status.HTTP_400_BAD_REQUEST,
        )

    student_dir = get_upload_root() / f"student_{student_id}"
    student_dir.mkdir(parents=True, exist_ok=True)

    stored_name = f"{uuid.uuid4().hex}_{original_name}"
    destination = student_dir / stored_name
    destination.write_bytes(content)

    return original_name, str(destination), file_size


def delete_stored_file(file_path: str) -> None:
    """Safely remove a stored resume file from disk if it exists."""
    try:
        path = Path(file_path)
        if path.is_file():
            os.remove(path)
    except OSError:
        pass
