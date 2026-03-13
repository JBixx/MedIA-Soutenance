"""
Business logic for Patient operations.
"""

from typing import Optional, List
from uuid import UUID

from sqlalchemy.orm import Session
from fastapi import HTTPException

from app.modules.patients.models import Patient
from app.modules.patients.schemas import PatientCreate, PatientUpdate


def get_patient_by_id(db: Session, patient_id: UUID) -> Optional[Patient]:
    return db.query(Patient).filter(Patient.id == patient_id).first()


def list_patients_for_doctor(
    db: Session,
    doctor_id: UUID,
    skip: int = 0,
    limit: int = 50,
    status_filter: Optional[str] = None,
    search: Optional[str] = None,
) -> List[Patient]:
    query = db.query(Patient).filter(Patient.doctor_id == doctor_id)

    if status_filter and status_filter != "all":
        query = query.filter(Patient.status == status_filter)
    if search:
        pattern = f"%{search}%"
        query = query.filter(
            (Patient.first_name.ilike(pattern))
            | (Patient.last_name.ilike(pattern))
        )

    return query.order_by(Patient.updated_at.desc()).offset(skip).limit(limit).all()


def count_patients_for_doctor(
    db: Session,
    doctor_id: UUID,
    status_filter: Optional[str] = None,
) -> int:
    query = db.query(Patient).filter(Patient.doctor_id == doctor_id)
    if status_filter and status_filter != "all":
        query = query.filter(Patient.status == status_filter)
    return query.count()


def create_patient(db: Session, doctor_id: UUID, data: PatientCreate) -> Patient:
    patient = Patient(
        doctor_id=doctor_id,
        **data.model_dump(),
    )
    db.add(patient)
    db.commit()
    db.refresh(patient)
    return patient


def update_patient(
    db: Session, patient: Patient, data: PatientUpdate
) -> Patient:
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(patient, field, value)

    db.commit()
    db.refresh(patient)
    return patient


def delete_patient(db: Session, patient: Patient) -> None:
    patient.status = "archived"
    db.commit()
