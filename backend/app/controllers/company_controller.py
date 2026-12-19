from typing import Optional

from sqlalchemy.orm import Session

from app.models.company import Company, VerificationStatus
from app.models.user import User
from app.views.company_schema import CompanyProfileUpsertRequest, CompanyResponse


def get_my_company_profile(user: User, db: Session) -> Optional[CompanyResponse]:
    """Return the authenticated company user's profile if created, otherwise None."""
    company = db.query(Company).filter(Company.user_id == user.id).first()
    if company is None:
        return None
    return CompanyResponse.model_validate(company)


def upsert_my_company_profile(
    user: User, payload: CompanyProfileUpsertRequest, db: Session
) -> CompanyResponse:
    """Create or update the authenticated company user's organization profile."""
    company = db.query(Company).filter(Company.user_id == user.id).first()

    if company is None:
        company = Company(
            user_id=user.id,
            name=payload.name.strip(),
            industry=payload.industry.strip(),
            website=payload.website.strip() if payload.website else None,
            location=payload.location.strip(),
            description=payload.description.strip() if payload.description else None,
            hr_name=payload.hr_name.strip(),
            hr_email=payload.hr_email.strip().lower(),
            hr_phone=payload.hr_phone.strip() if payload.hr_phone else None,
            verification_status=VerificationStatus.PENDING,
        )
        db.add(company)
    else:
        company.name = payload.name.strip()
        company.industry = payload.industry.strip()
        company.website = payload.website.strip() if payload.website else None
        company.location = payload.location.strip()
        company.description = payload.description.strip() if payload.description else None
        company.hr_name = payload.hr_name.strip()
        company.hr_email = payload.hr_email.strip().lower()
        company.hr_phone = payload.hr_phone.strip() if payload.hr_phone else None
        if company.verification_status == VerificationStatus.REJECTED:
            company.verification_status = VerificationStatus.PENDING
            company.verification_remarks = None

    db.commit()
    db.refresh(company)
    return CompanyResponse.model_validate(company)
