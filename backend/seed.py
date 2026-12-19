"""Create a repeatable, development-only CampusConnect demo dataset."""

from datetime import date, datetime, timedelta, timezone
from decimal import Decimal
import os
from pathlib import Path

from app.core.config import get_settings
from app.core.database import SessionLocal, init_db
from app.core.security import hash_password
from app.models.announcement import Announcement, AnnouncementTarget
from app.models.application import Application, ApplicationStatus
from app.models.company import Company, VerificationStatus
from app.models.interview import Interview, InterviewMode
from app.models.opportunity import (
    ApprovalStatus,
    Opportunity,
    OpportunityType,
    WorkMode,
)
from app.models.placement_drive import DriveStatus, PlacementDrive
from app.models.resume import Resume
from app.models.student_profile import PlacementStatus, StudentProfile
from app.models.user import User, UserRole

settings = get_settings()
DEMO_PASSWORD = os.getenv("DEMO_PASSWORD", "Campus@123")
OFFICER_EMAIL = os.getenv("OFFICER_EMAIL", "officer@campusconnect.edu").strip().lower()
OFFICER_PASSWORD = os.getenv("OFFICER_PASSWORD", "Officer@123")


def _get_or_create_user(
    db, email: str, full_name: str, role: UserRole, password: str
) -> User:
    user = db.query(User).filter(User.email == email).first()
    if user is not None:
        if user.role != role:
            raise ValueError(f"{email} already exists with role {user.role.value}.")
        return user

    user = User(
        email=email,
        full_name=full_name,
        password_hash=hash_password(password),
        role=role,
        is_active=True,
    )
    db.add(user)
    db.flush()
    return user


def _upsert_student(
    db,
    user: User,
    roll_number: str,
    department: str,
    cgpa: str,
    graduation_year: int,
    backlogs: int,
    verified: bool,
) -> StudentProfile:
    profile = db.query(StudentProfile).filter(StudentProfile.user_id == user.id).first()
    if profile is None:
        conflicting_profile = (
            db.query(StudentProfile)
            .filter(StudentProfile.roll_number == roll_number)
            .first()
        )
        if conflicting_profile is not None:
            raise ValueError(f"Roll number {roll_number} is already assigned.")
        profile = StudentProfile(user_id=user.id, roll_number=roll_number)
        db.add(profile)

    profile.roll_number = roll_number
    profile.department = department
    profile.graduation_year = graduation_year
    profile.cgpa = Decimal(cgpa)
    profile.active_backlogs = backlogs
    profile.skills = ["Python", "SQL", "React"]
    profile.placement_status = profile.placement_status or PlacementStatus.UNPLACED
    profile.is_verified = verified
    return profile


def _upsert_company(
    db,
    user: User,
    name: str,
    industry: str,
    verification_status: VerificationStatus,
    officer_id: int,
) -> Company:
    company = db.query(Company).filter(Company.user_id == user.id).first()
    if company is None:
        company = Company(user_id=user.id, name=name, industry=industry, location="Bengaluru")
        db.add(company)

    company.name = name
    company.industry = industry
    company.website = f"https://www.{name.lower().replace(' ', '')}.example"
    company.location = "Bengaluru"
    company.description = f"{name} is a CampusConnect demo recruiting partner."
    company.hr_name = "Campus Recruiting"
    company.hr_email = user.email
    company.hr_phone = "+91 80000 12345"
    company.verification_status = verification_status
    company.verified_by = officer_id if verification_status == VerificationStatus.VERIFIED else None
    company.verification_remarks = None
    return company


def _pdf_escape(value: str) -> str:
    return value.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)")


def _create_demo_pdf(destination: Path, student_name: str, email: str) -> int:
    destination.parent.mkdir(parents=True, exist_ok=True)
    lines = [
        "CampusConnect Demo Resume",
        student_name,
        email,
        "Education: B.Tech, Computer Science and Engineering",
        "Skills: Python, SQL, React",
        "Projects: Campus placement management application",
    ]
    text_commands = ["BT", "/F1 13 Tf", "50 750 Td"]
    for index, line in enumerate(lines):
        if index:
            text_commands.append("0 -22 Td")
        text_commands.append(f"({_pdf_escape(line)}) Tj")
    text_commands.append("ET")
    stream = "\n".join(text_commands).encode("ascii")
    objects = [
        b"<< /Type /Catalog /Pages 2 0 R >>",
        b"<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
        b"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] "
        b"/Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
        b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
        b"<< /Length " + str(len(stream)).encode("ascii") + b" >>\nstream\n"
        + stream + b"\nendstream",
    ]

    pdf = bytearray(b"%PDF-1.4\n")
    offsets = [0]
    for index, body in enumerate(objects, start=1):
        offsets.append(len(pdf))
        pdf.extend(f"{index} 0 obj\n".encode("ascii"))
        pdf.extend(body)
        pdf.extend(b"\nendobj\n")
    xref_offset = len(pdf)
    pdf.extend(f"xref\n0 {len(offsets)}\n".encode("ascii"))
    pdf.extend(b"0000000000 65535 f \n")
    for offset in offsets[1:]:
        pdf.extend(f"{offset:010d} 00000 n \n".encode("ascii"))
    pdf.extend(
        f"trailer\n<< /Size {len(offsets)} /Root 1 0 R >>\n"
        f"startxref\n{xref_offset}\n%%EOF\n".encode("ascii")
    )
    destination.write_bytes(pdf)
    return len(pdf)


def _ensure_resume(db, profile: StudentProfile, user: User) -> Resume:
    resume = (
        db.query(Resume)
        .filter(Resume.student_id == profile.id, Resume.title == "Demo Resume")
        .first()
    )
    upload_root = Path(settings.UPLOAD_DIR)
    if not upload_root.is_absolute():
        upload_root = Path(__file__).resolve().parent / upload_root
    destination = upload_root / f"student_{profile.id}" / "campusconnect_demo_resume.pdf"
    if resume is None:
        resume = Resume(
            student_id=profile.id,
            title="Demo Resume",
            file_name="campusconnect_demo_resume.pdf",
            file_path=str(destination),
            file_size=0,
            is_default=True,
        )
        db.add(resume)
        db.flush()

    if not destination.is_file():
        resume.file_size = _create_demo_pdf(destination, user.full_name, user.email)
    elif resume.file_size == 0:
        resume.file_size = destination.stat().st_size
    resume.file_name = destination.name
    resume.file_path = str(destination)
    resume.is_default = True
    return resume


def _upsert_opportunity(
    db,
    company: Company,
    drive: PlacementDrive,
    officer: User,
    title: str,
    opportunity_type: OpportunityType,
    status_value: ApprovalStatus,
    departments: list[str],
    min_cgpa: str,
    ctc_lpa: str | None,
    stipend: str | None,
    graduation_year: int,
    deadline: datetime,
) -> Opportunity:
    opportunity = (
        db.query(Opportunity)
        .filter(Opportunity.company_id == company.id, Opportunity.title == title)
        .first()
    )
    if opportunity is None:
        opportunity = Opportunity(
            company_id=company.id,
            title=title,
            created_by=officer.id,
        )
        db.add(opportunity)

    opportunity.drive_id = drive.id
    opportunity.created_by = officer.id
    opportunity.opportunity_type = opportunity_type
    opportunity.description = (
        "Join the campus recruitment program and work with an experienced product team. "
        "Applicants should share project work and be ready for technical interviews."
    )
    opportunity.location = "Bengaluru"
    opportunity.work_mode = WorkMode.HYBRID
    opportunity.ctc_lpa = Decimal(ctc_lpa) if ctc_lpa else None
    opportunity.stipend_monthly = Decimal(stipend) if stipend else None
    opportunity.min_cgpa = Decimal(min_cgpa)
    opportunity.allowed_departments = departments
    opportunity.max_backlogs = 0
    opportunity.graduation_year = graduation_year
    opportunity.application_deadline = deadline
    opportunity.approval_status = status_value
    return opportunity


def _upsert_announcement(
    db,
    officer: User,
    drive: PlacementDrive,
    title: str,
    content: str,
    target: AnnouncementTarget,
) -> Announcement:
    announcement = db.query(Announcement).filter(Announcement.title == title).first()
    if announcement is None:
        announcement = Announcement(title=title, created_by=officer.id)
        db.add(announcement)
    announcement.content = content
    announcement.target_role = target
    announcement.drive_id = drive.id
    announcement.created_by = officer.id
    return announcement


def seed_demo_data() -> None:
    if settings.APP_ENV.lower() != "development":
        raise RuntimeError("Demo seeding is allowed only when APP_ENV=development.")
    if len(DEMO_PASSWORD) < 8:
        raise ValueError("DEMO_PASSWORD must contain at least 8 characters.")

    init_db()
    db = SessionLocal()
    try:
        officer = _get_or_create_user(
            db, OFFICER_EMAIL, "Dr. Placement Officer", UserRole.OFFICER, OFFICER_PASSWORD
        )
        company_user = _get_or_create_user(
            db, "recruiter@novacode.example", "NovaCode Recruiter",
            UserRole.COMPANY, DEMO_PASSWORD,
        )
        pending_company_user = _get_or_create_user(
            db, "recruiter@techforge.example", "TechForge Recruiter",
            UserRole.COMPANY, DEMO_PASSWORD,
        )
        asha_user = _get_or_create_user(
            db, "asha.sharma@campusconnect.edu", "Asha Sharma",
            UserRole.STUDENT, DEMO_PASSWORD,
        )
        rohan_user = _get_or_create_user(
            db, "rohan.mehta@campusconnect.edu", "Rohan Mehta",
            UserRole.STUDENT, DEMO_PASSWORD,
        )
        nisha_user = _get_or_create_user(
            db, "nisha.rao@campusconnect.edu", "Nisha Rao",
            UserRole.STUDENT, DEMO_PASSWORD,
        )
        db.flush()

        graduation_year = date.today().year + 1
        asha = _upsert_student(
            db, asha_user, "CC-DEMO-001", "Computer Science & Engineering",
            "8.60", graduation_year, 0, True,
        )
        rohan = _upsert_student(
            db, rohan_user, "CC-DEMO-002", "Information Technology",
            "7.80", graduation_year, 0, True,
        )
        _upsert_student(
            db, nisha_user, "CC-DEMO-003", "Mechanical Engineering",
            "6.40", graduation_year, 2, False,
        )
        db.flush()

        verified_company = _upsert_company(
            db, company_user, "NovaCode", "Software & Technology",
            VerificationStatus.VERIFIED, officer.id,
        )
        _upsert_company(
            db, pending_company_user, "TechForge", "Manufacturing Technology",
            VerificationStatus.PENDING, officer.id,
        )
        db.flush()

        today = date.today()
        drive_title = f"CampusConnect Demo Drive {today.year}"
        drive = db.query(PlacementDrive).filter(PlacementDrive.title == drive_title).first()
        if drive is None:
            drive = PlacementDrive(title=drive_title, created_by=officer.id)
            db.add(drive)
        drive.academic_year = f"{today.year}-{str(today.year + 1)[-2:]}"
        drive.description = "Demo campus recruitment drive for testing the full placement workflow."
        drive.start_date = today
        drive.end_date = today + timedelta(days=90)
        drive.status = DriveStatus.ACTIVE
        drive.created_by = officer.id
        db.flush()

        deadline = datetime.now(timezone.utc) + timedelta(days=30)
        software_role = _upsert_opportunity(
            db, verified_company, drive, officer, "Graduate Software Engineer",
            OpportunityType.FULL_TIME, ApprovalStatus.PUBLISHED,
            ["Computer Science & Engineering", "Information Technology"],
            "7.00", "12.00", None, graduation_year, deadline,
        )
        _upsert_opportunity(
            db, verified_company, drive, officer, "Software Engineering Intern",
            OpportunityType.INTERNSHIP, ApprovalStatus.PENDING_APPROVAL,
            ["Computer Science & Engineering"], "7.50", None, "30000",
            graduation_year, deadline,
        )
        db.flush()

        asha_resume = _ensure_resume(db, asha, asha_user)
        rohan_resume = _ensure_resume(db, rohan, rohan_user)
        db.flush()

        asha_application = (
            db.query(Application)
            .filter(
                Application.opportunity_id == software_role.id,
                Application.student_id == asha.id,
            )
            .first()
        )
        if asha_application is None:
            asha_application = Application(
                opportunity_id=software_role.id,
                student_id=asha.id,
                resume_id=asha_resume.id,
                status=ApplicationStatus.INTERVIEW_SCHEDULED,
            )
            db.add(asha_application)
            db.flush()
        elif not db.query(Interview).filter(
            Interview.application_id == asha_application.id
        ).first():
            asha_application.status = ApplicationStatus.INTERVIEW_SCHEDULED

        rohan_application = (
            db.query(Application)
            .filter(
                Application.opportunity_id == software_role.id,
                Application.student_id == rohan.id,
            )
            .first()
        )
        if rohan_application is None:
            rohan_application = Application(
                opportunity_id=software_role.id,
                student_id=rohan.id,
                resume_id=rohan_resume.id,
                status=ApplicationStatus.SHORTLISTED,
            )
            db.add(rohan_application)
            db.flush()

        if not db.query(Interview).filter(
            Interview.application_id == asha_application.id,
            Interview.round_name == "Technical Interview",
        ).first():
            db.add(
                Interview(
                    application_id=asha_application.id,
                    round_name="Technical Interview",
                    interview_mode=InterviewMode.ONLINE,
                    scheduled_at=datetime.now(timezone.utc) + timedelta(days=7),
                    duration_minutes=60,
                    location_or_link="https://meet.example.com/campusconnect-demo",
                    scheduled_by=officer.id,
                )
            )

        _upsert_announcement(
            db, officer, drive, "Welcome to CampusConnect Demo Drive",
            "Browse verified openings, review eligibility, and keep your profile and resume current.",
            AnnouncementTarget.ALL,
        )
        _upsert_announcement(
            db, officer, drive, "Demo technical interview reminder",
            "A sample technical interview is scheduled for the demo student next week.",
            AnnouncementTarget.STUDENT,
        )

        db.commit()
        print("CampusConnect demo dataset is ready (safe to run again).")
        print(f"Officer account: {OFFICER_EMAIL}")
        print("Company accounts: recruiter@novacode.example, recruiter@techforge.example")
        print("Student accounts: asha.sharma@campusconnect.edu, rohan.mehta@campusconnect.edu, nisha.rao@campusconnect.edu")
        if os.getenv("DEMO_PASSWORD") is None:
            print("New demo student/company accounts use password: Campus@123")
        else:
            print("New demo student/company accounts use the configured DEMO_PASSWORD.")
        if os.getenv("OFFICER_PASSWORD") is None:
            print("A newly created officer account uses password: Officer@123")
        else:
            print("A newly created officer account uses the configured OFFICER_PASSWORD.")
        print("Existing account passwords are not changed.")
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()


if __name__ == "__main__":
    seed_demo_data()
