"""
Doctor business logic.
"""

from typing import Optional, List
from uuid import UUID

from sqlalchemy.orm import Session
from sqlalchemy import func
from fastapi import HTTPException, status

from app.modules.doctors.models import Doctor
from app.modules.doctors.schemas import DoctorUpdate


def get_doctor_by_id(db: Session, doctor_id: UUID) -> Optional[Doctor]:
    return db.query(Doctor).filter(Doctor.id == doctor_id).first()


def list_doctors(
    db: Session,
    skip: int = 0,
    limit: int = 20,
    specialty: Optional[str] = None,
    city: Optional[str] = None,
    search: Optional[str] = None,
    status_filter: Optional[str] = None,
    public_only: bool = False,
) -> tuple[List[Doctor], int]:
    query = db.query(Doctor).filter(Doctor.is_active == True)
    if public_only:
        query = query.filter(Doctor.account_role != "hospital")

    if specialty:
        query = query.filter(Doctor.specialty.ilike(f"%{specialty}%"))
    if city:
        query = query.filter(Doctor.city.ilike(f"%{city}%"))
    if search:
        pattern = f"%{search}%"
        query = query.filter(
            (Doctor.first_name.ilike(pattern))
            | (Doctor.last_name.ilike(pattern))
            | (Doctor.specialty.ilike(pattern))
        )
    if status_filter:
        query = query.filter(Doctor.status == status_filter)

    total = query.count()
    doctors = query.order_by(Doctor.created_at.desc()).offset(skip).limit(limit).all()
    return doctors, total


def update_doctor(db: Session, doctor: Doctor, data: DoctorUpdate) -> Doctor:
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(doctor, field, value)
    db.commit()
    db.refresh(doctor)
    return doctor
