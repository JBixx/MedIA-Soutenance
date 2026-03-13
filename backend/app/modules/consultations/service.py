"""
Consultation & Appointment business logic.
"""

from typing import Optional, List
from uuid import UUID
from datetime import datetime, timezone
import uuid

from sqlalchemy.orm import Session
from sqlalchemy import func

from app.modules.consultations.models import Consultation, Appointment


def create_consultation(db: Session, doctor_id: UUID, patient_id: UUID, data: dict) -> Consultation:
    consultation = Consultation(doctor_id=doctor_id, patient_id=patient_id, **data)
    db.add(consultation)
    db.commit()
    db.refresh(consultation)
    return consultation


def get_consultation(db: Session, consultation_id: UUID) -> Optional[Consultation]:
    return db.query(Consultation).filter(Consultation.id == consultation_id).first()


def list_consultations(
    db: Session,
    doctor_id: UUID,
    skip: int = 0,
    limit: int = 20,
    status_filter: Optional[str] = None,
    type_filter: Optional[str] = None,
    patient_search: Optional[str] = None,
    date_from: Optional[str] = None,
    date_to: Optional[str] = None,
) -> tuple[List[Consultation], int]:
    query = db.query(Consultation).filter(Consultation.doctor_id == doctor_id)

    if status_filter and status_filter != "all":
        query = query.filter(Consultation.status == status_filter)
    if type_filter and type_filter != "all":
        query = query.filter(Consultation.type == type_filter)
    if date_from:
        query = query.filter(Consultation.date >= date_from)
    if date_to:
        query = query.filter(Consultation.date <= date_to)

    total = query.count()
    results = query.order_by(Consultation.date.desc()).offset(skip).limit(limit).all()
    return results, total


def update_consultation(db: Session, consultation: Consultation, data: dict) -> Consultation:
    for field, value in data.items():
        if value is not None:
            setattr(consultation, field, value)
    db.commit()
    db.refresh(consultation)
    return consultation


def start_consultation_session(db: Session, consultation: Consultation) -> Consultation:
    consultation.status = "in_progress"
    if not consultation.video_room_id:
        consultation.video_room_id = f"room-{uuid.uuid4().hex[:10]}"
    db.commit()
    db.refresh(consultation)
    return consultation


def complete_consultation_session(db: Session, consultation: Consultation) -> Consultation:
    consultation.status = "completed"
    if not consultation.recording_url and consultation.video_room_id:
        consultation.recording_url = f"/recordings/{consultation.video_room_id}.mp4"
    consultation.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(consultation)
    return consultation


# ── Appointments ──

def create_appointment(db: Session, doctor_id: UUID, data: dict) -> Appointment:
    appointment = Appointment(doctor_id=doctor_id, **data)
    db.add(appointment)
    db.commit()
    db.refresh(appointment)
    return appointment


def get_appointment(db: Session, appointment_id: UUID) -> Optional[Appointment]:
    return db.query(Appointment).filter(Appointment.id == appointment_id).first()


def list_appointments(
    db: Session,
    doctor_id: UUID,
    date_from: Optional[str] = None,
    date_to: Optional[str] = None,
) -> List[Appointment]:
    query = db.query(Appointment).filter(Appointment.doctor_id == doctor_id)
    if date_from:
        query = query.filter(Appointment.date >= date_from)
    if date_to:
        query = query.filter(Appointment.date <= date_to)
    return query.order_by(Appointment.date.asc()).all()


def update_appointment(db: Session, appointment: Appointment, data: dict) -> Appointment:
    for field, value in data.items():
        if value is not None:
            setattr(appointment, field, value)
    db.commit()
    db.refresh(appointment)
    return appointment


def delete_appointment(db: Session, appointment: Appointment) -> None:
    db.delete(appointment)
    db.commit()
