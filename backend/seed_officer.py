"""Seed an initial Placement Officer account for Phase 1 testing."""

import os
import sys

from app.core.database import SessionLocal, init_db
from app.core.security import hash_password
from app.models.user import User, UserRole


def seed_officer() -> None:
    init_db()
    email = os.getenv("OFFICER_EMAIL", "officer@campusconnect.edu").strip().lower()
    password = os.getenv("OFFICER_PASSWORD", "Officer@123")
    full_name = os.getenv("OFFICER_NAME", "Dr. Placement Officer")

    db = SessionLocal()
    try:
        existing = db.query(User).filter(User.email == email).first()
        if existing:
            print(f"Placement Officer already exists: {email}")
            return

        officer = User(
            full_name=full_name,
            email=email,
            password_hash=hash_password(password),
            role=UserRole.OFFICER,
            is_active=True,
        )
        db.add(officer)
        db.commit()
        print(f"Created Placement Officer account -> Email: {email} | Password: {password}")
    finally:
        db.close()


if __name__ == "__main__":
    try:
        seed_officer()
    except Exception as exc:
        print(f"Failed to seed officer (ensure MySQL is running and .env is configured): {exc}")
        sys.exit(1)
