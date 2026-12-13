"""
Consultation & Appointment business logic.
"""

from typing import Optional, List
from uuid import UUID
from datetime import datetime, timezone
import re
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


def _extract_room_id(location: Optional[str]) -> Optional[str]:
    if not location:
        return None
    trimmed = location.strip()
    if trimmed.startswith("room-"):
        return trimmed
    match = re.search(r"room-[a-zA-Z0-9-]+", trimmed)
    return match.group(0) if match else None


def ensure_appointment_video_room(appointment: Appointment) -> str:
    """Garantit une salle WebRTC partagée médecin/patient dans appointment.location."""
    existing = _extract_room_id(appointment.location)
    if existing:
        return existing
    room_id = f"room-{uuid.uuid4().hex[:10]}"
    appointment.location = room_id
    return room_id


def _is_teleconsultation(appointment: Appointment) -> bool:
    appt_type = (appointment.type or "").lower()
    return "tele" in appt_type or appt_type == "teleconsultation"


def update_appointment(db: Session, appointment: Appointment, data: dict) -> Appointment:
    for field, value in data.items():
        if value is not None:
            setattr(appointment, field, value)

    # À la confirmation d'une téléconsultation, allouer une salle unique.
    if appointment.status == "confirmed" and _is_teleconsultation(appointment):
        ensure_appointment_video_room(appointment)
        title = appointment.title or ""
        if "à confirmer" in title.lower():
            appointment.title = title.replace(" (à confirmer)", "").replace("(à confirmer)", "").strip()

    db.commit()
    db.refresh(appointment)
    return appointment


def delete_appointment(db: Session, appointment: Appointment) -> None:
    db.delete(appointment)
    db.commit()


# ── Créneaux : chevauchements et disponibilités ──

PLATFORM_TZ = "Africa/Brazzaville"
_INACTIVE_STATUSES = {"cancelled", "completed"}


def _platform_tz():
    try:
        from zoneinfo import ZoneInfo

        return ZoneInfo(PLATFORM_TZ)
    except Exception:  # noqa: BLE001 — base tz absente : UTC+1 (heure du Congo)
        from datetime import timedelta

        return timezone(timedelta(hours=1))


def _minutes(hhmm: Optional[str]) -> Optional[int]:
    try:
        hours, minutes = (hhmm or "").split(":")[:2]
        return int(hours) * 60 + int(minutes)
    except ValueError:
        return None


def slot_bounds(start: datetime, start_time: str, end_time: str) -> tuple:
    """Début/fin absolus d'un créneau : `start` porte l'instant de début, la durée vient des heures."""
    from datetime import timedelta

    if start.tzinfo is None:
        start = start.replace(tzinfo=timezone.utc)
    begin, end = _minutes(start_time), _minutes(end_time)
    duration = (end - begin) if begin is not None and end is not None and end > begin else 30
    return start, start + timedelta(minutes=duration)


def find_conflict(
    db: Session,
    doctor_id: UUID,
    start: datetime,
    start_time: str,
    end_time: str,
    exclude_id: Optional[UUID] = None,
) -> Optional[Appointment]:
    """Rendez-vous actif du médecin qui chevauche le créneau demandé (les créneaux de
    disponibilité ne comptent pas comme occupés)."""
    from datetime import timedelta

    begin, end = slot_bounds(start, start_time, end_time)
    candidates = (
        db.query(Appointment)
        .filter(
            Appointment.doctor_id == doctor_id,
            Appointment.date >= begin - timedelta(days=1),
            Appointment.date <= end + timedelta(days=1),
        )
        .all()
    )
    for other in candidates:
        if exclude_id and other.id == exclude_id:
            continue
        if other.status in _INACTIVE_STATUSES or (other.type or "") == "availability":
            continue
        other_begin, other_end = slot_bounds(other.date, other.start_time, other.end_time)
        if begin < other_end and other_begin < end:
            return other
    return None



def conflict_message(other: Appointment) -> str:
    return (
        f"Créneau déjà occupé ({other.start_time}–{other.end_time} · "
        f"{other.patient_name or other.title}). Choisissez un autre horaire."
    )
