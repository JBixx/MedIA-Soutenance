"""Seed a demo hospital staff account for v2 B2B workflow."""

from sqlalchemy.orm import Session

from app.core.security import hash_password
from app.modules.doctors.models import Doctor

HOSPITAL_EMAIL = "hopital.demo@media-care.cg"
HOSPITAL_PASSWORD = "HopitalDemo2026!"


def ensure_hospital_demo_account(db: Session) -> bool:
    existing = db.query(Doctor).filter(Doctor.email == HOSPITAL_EMAIL).first()
    if existing:
        changed = False
        if getattr(existing, "account_role", None) != "hospital":
            existing.account_role = "hospital"
            changed = True
        if existing.status != "validated":
            existing.status = "validated"
            changed = True
        if not existing.is_active:
            existing.is_active = True
            changed = True
        existing.hashed_password = hash_password(HOSPITAL_PASSWORD)
        existing.must_change_password = False
        db.commit()
        return False

    hospital = Doctor(
        email=HOSPITAL_EMAIL,
        hashed_password=hash_password(HOSPITAL_PASSWORD),
        first_name="Centre",
        last_name="Santé Rural",
        phone="+242060000001",
        specialty="Médecine générale",
        hospital="Centre de Santé de Dolisie",
        city="Dolisie",
        account_role="hospital",
        status="validated",
        is_active=True,
        must_change_password=False,
        experience_years=5,
        consultation_fee=0,
    )
    db.add(hospital)
    db.commit()
    return True
