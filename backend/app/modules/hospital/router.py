"""
Hospital (centre de santé) API — v2 B2B booking of specialist teleconsultations.
"""

from typing import Optional, List, Any
from uuid import UUID
from datetime import datetime, date, timedelta, timezone
import unicodedata
import json

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field
from sqlalchemy import or_, func
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import get_current_user
from app.modules.doctors.models import Doctor
from app.modules.patients.models import Patient
from app.modules.consultations.models import Appointment
from app.modules.consultations.schemas import AppointmentResponse
from app.modules.consultations.availability import AvailabilityIndex, make_slot, suggest_slots
from app.modules.consultations.service import ensure_appointment_video_room
from app.modules.billing.schemas import PaymentInput
from app.modules.billing.service import create_booking_payment, fee_for
from app.modules.ai.router import analyse_appointment
from app.modules.hospital.ai_brief import build_ai_brief
from app.modules.notifications.service import notify_new_hospital_request

router = APIRouter(prefix="/hospital", tags=["Hospital - Centre de santé"])


def _split_list(value: Optional[str]) -> List[str]:
    if not value:
        return []
    return [part.strip() for part in value.replace(";", ",").split(",") if part.strip()]


class EmergencyContactPayload(BaseModel):
    name: Optional[str] = None
    phone: Optional[str] = None
    relation: Optional[str] = None


class VitalSignsPayload(BaseModel):
    blood_pressure: Optional[str] = None
    heart_rate: Optional[str] = None
    temperature: Optional[str] = None
    oxygen_saturation: Optional[str] = None
    weight: Optional[str] = None
    height: Optional[str] = None


class ExamItemPayload(BaseModel):
    exam_type: str
    exam_date: Optional[str] = None
    comment: Optional[str] = None


class HospitalPatientCreate(BaseModel):
    first_name: str = Field(min_length=1, max_length=100)
    last_name: str = Field(min_length=1, max_length=100)
    phone: Optional[str] = None
    gender: Optional[str] = None
    date_of_birth: Optional[datetime] = None
    blood_group: Optional[str] = None
    allergies: Optional[str] = None
    chronic_conditions: Optional[str] = None
    current_medications: Optional[str] = None
    address: Optional[str] = None
    insurance_number: Optional[str] = None
    emergency_contact: Optional[EmergencyContactPayload] = None
    vital_signs: Optional[VitalSignsPayload] = None


class HospitalPatientUpdate(BaseModel):
    phone: Optional[str] = None
    gender: Optional[str] = None
    date_of_birth: Optional[datetime] = None
    blood_group: Optional[str] = None
    allergies: Optional[str] = None
    chronic_conditions: Optional[str] = None
    current_medications: Optional[str] = None
    address: Optional[str] = None
    insurance_number: Optional[str] = None
    emergency_contact: Optional[EmergencyContactPayload] = None
    vital_signs: Optional[VitalSignsPayload] = None
    status: Optional[str] = None


class HospitalPatientResponse(BaseModel):
    id: UUID
    first_name: str
    last_name: str
    phone: Optional[str] = None
    gender: Optional[str] = None
    date_of_birth: Optional[datetime] = None
    blood_group: Optional[str] = None
    allergies: Optional[Any] = None
    chronic_conditions: Optional[Any] = None
    current_medications: Optional[Any] = None
    address: Optional[str] = None
    insurance_number: Optional[str] = None
    emergency_contact: Optional[Any] = None
    vital_signs: Optional[Any] = None
    status: str
    last_visit: Optional[datetime] = None
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class HospitalPatientDetailResponse(BaseModel):
    patient: HospitalPatientResponse
    appointments: List[AppointmentResponse]


class HospitalTeleconsultRequest(BaseModel):
    specialist_id: Optional[UUID] = None
    specialty: Optional[str] = None
    assignment_mode: str = Field(default="manual", pattern="^(auto|manual)$")
    patient_id: Optional[UUID] = None
    patient_name: str
    date: datetime
    start_time: str
    end_time: str
    priority: str = Field(default="medium", pattern="^(low|medium|high|critical)$")
    notes: Optional[str] = None
    gp_observations: Optional[str] = None
    exams_notes: Optional[str] = None
    exams: Optional[List[ExamItemPayload]] = None
    requesting_facility: Optional[str] = None
    # Paiement à la réservation ; absent = facturation mensuelle (en attente).
    payment: Optional[PaymentInput] = None


def _require_hospital(user: Doctor) -> Doctor:
    role = getattr(user, "account_role", None) or "specialist"
    if role != "hospital":
        raise HTTPException(status_code=403, detail="Accès réservé au personnel hospitalier")
    return user


def _join_list(value: Any) -> str:
    if not value:
        return ""
    if isinstance(value, list):
        parts = []
        for item in value:
            if isinstance(item, dict):
                parts.append(str(item.get("name") or item.get("medication") or item))
            else:
                parts.append(str(item))
        return ", ".join([p for p in parts if p])
    return str(value)


def _vitals_text(value: Any) -> str:
    if not value or not isinstance(value, dict):
        return ""
    labels = {
        "blood_pressure": "TA",
        "heart_rate": "FC",
        "temperature": "T°",
        "oxygen_saturation": "SpO2",
        "weight": "Poids",
        "height": "Taille",
    }
    parts = []
    for key, label in labels.items():
        val = value.get(key)
        if val:
            parts.append(f"{label} {val}")
    return " · ".join(parts)


def _owned_patient(db: Session, user: Doctor, patient_id: UUID) -> Patient:
    patient = (
        db.query(Patient)
        .filter(Patient.id == patient_id, Patient.doctor_id == user.id)
        .first()
    )
    if not patient:
        raise HTTPException(status_code=404, detail="Patient introuvable")
    return patient


def _find_duplicate(db: Session, user: Doctor, data: HospitalPatientCreate) -> Optional[Patient]:
    q = db.query(Patient).filter(Patient.doctor_id == user.id)
    matches = q.filter(
        func.lower(Patient.first_name) == data.first_name.strip().lower(),
        func.lower(Patient.last_name) == data.last_name.strip().lower(),
    ).all()
    if data.date_of_birth:
        dob = data.date_of_birth.date()
        for row in matches:
            if row.date_of_birth and row.date_of_birth.date() == dob:
                return row
    if data.phone:
        phone = data.phone.strip()
        by_phone = q.filter(Patient.phone == phone).first()
        if by_phone:
            return by_phone
    if data.insurance_number:
        by_file = q.filter(Patient.insurance_number == data.insurance_number.strip()).first()
        if by_file:
            return by_file
    return None


def _apply_patient_fields(patient: Patient, data: BaseModel, *, creating: bool = False) -> None:
    payload = data.model_dump(exclude_unset=not creating)
    list_keys = ("allergies", "chronic_conditions", "current_medications")
    for key in list_keys:
        if key in payload and payload[key] is not None:
            setattr(patient, key, _split_list(payload[key]) if isinstance(payload[key], str) else payload[key])
    scalar_keys = ("phone", "gender", "date_of_birth", "blood_group", "address", "insurance_number", "status")
    for key in scalar_keys:
        if key in payload and payload[key] is not None:
            setattr(patient, key, payload[key])
    if "emergency_contact" in payload and payload["emergency_contact"] is not None:
        contact = payload["emergency_contact"]
        patient.emergency_contact = contact if isinstance(contact, dict) else contact.model_dump() if hasattr(contact, "model_dump") else contact
    if "vital_signs" in payload and payload["vital_signs"] is not None:
        vitals = payload["vital_signs"]
        patient.vital_signs = vitals if isinstance(vitals, dict) else vitals.model_dump() if hasattr(vitals, "model_dump") else vitals


def _normalize(value: Optional[str]) -> str:
    text = unicodedata.normalize("NFD", (value or "").lower())
    return "".join(c for c in text if unicodedata.category(c) != "Mn").strip()


def _matches_specialty(doctor_specialty: Optional[str], wanted: Optional[str]) -> bool:
    """« Cardiologie » ↔ « cardiologue », « Médecine générale » ↔ « Medecine Generale » :
    comparaison sans accents sur la racine du premier mot."""
    if not wanted:
        return True
    have, want = _normalize(doctor_specialty), _normalize(wanted)
    if not have:
        return False
    if want in have or have in want:
        return True
    stem_have, stem_want = have.split()[0][:6], want.split()[0][:6]
    return len(stem_want) >= 4 and stem_have == stem_want


def _validated_specialists(db: Session, specialty: Optional[str] = None) -> List[Doctor]:
    doctors = (
        db.query(Doctor)
        .filter(
            Doctor.is_active == True,  # noqa: E712
            Doctor.status == "validated",
            Doctor.account_role != "hospital",
        )
        .order_by(Doctor.last_name.asc())
        .limit(300)
        .all()
    )
    return [d for d in doctors if _matches_specialty(d.specialty, specialty)]


def _slot_duration(start_time: str, end_time: str) -> int:
    slot = make_slot(datetime.now(timezone.utc), start_time, end_time)
    return max(15, int((slot.end - slot.start).total_seconds() // 60))


def _unavailable(message: str, code: str, suggestions: list, alternatives: Optional[list] = None) -> HTTPException:
    """409 structuré : message lisible + créneaux proposés (et confrères libres le cas échéant)."""
    return HTTPException(
        status_code=409,
        detail={
            "code": code,
            "message": message,
            "suggestions": suggestions,
            "alternatives": alternatives or [],
        },
    )


def _pick_specialist(
    db: Session,
    specialty: Optional[str],
    specialist_id: Optional[UUID],
    mode: str,
    slot: tuple,
) -> Doctor:
    """`slot` = (début, heure de début, heure de fin).
    - Manuel : le spécialiste choisi doit être disponible, sinon refus avec alternatives.
    - Automatique : le spécialiste disponible le moins chargé ce jour-là ; sinon refus avec créneaux proposés."""
    start, start_time, end_time = slot
    requested = make_slot(start, start_time, end_time)
    duration = _slot_duration(start_time, end_time)

    if mode == "manual":
        if not specialist_id:
            raise HTTPException(status_code=400, detail="Choisissez un spécialiste ou passez en assignation automatique.")
        specialist = next((d for d in _validated_specialists(db) if d.id == specialist_id), None)
        if not specialist:
            raise HTTPException(status_code=404, detail="Spécialiste introuvable")
        index = AvailabilityIndex(db, [specialist], requested.start, requested.end)
        status = index.status(specialist, requested)
        if status == "available":
            return specialist
        peers = _validated_specialists(db, specialty or specialist.specialty)
        peers_index = AvailabilityIndex(db, peers, requested.start, requested.end)
        alternatives = [
            {"id": str(d.id), "name": f"Dr. {d.first_name} {d.last_name}", "specialty": d.specialty}
            for d in peers_index.available_doctors(requested)
            if d.id != specialist.id
        ][:5]
        reason = "a déjà une consultation sur ce créneau" if status == "busy" else "n'est pas disponible sur ce créneau (hors de son planning)"
        raise _unavailable(
            f"Dr. {specialist.first_name} {specialist.last_name} {reason}. Veuillez choisir un autre spécialiste, "
            "un autre horaire ou l'assignation automatique.",
            "specialist_unavailable",
            suggest_slots(db, [specialist], start, duration, limit=4),
            alternatives,
        )

    candidates = _validated_specialists(db, specialty)
    if not candidates:
        raise HTTPException(status_code=404, detail="Aucun spécialiste validé pour cette spécialité.")
    day_start = requested.start - timedelta(hours=12)
    index = AvailabilityIndex(db, candidates, day_start, requested.end + timedelta(hours=12))
    available = index.available_doctors(requested)
    if not available:
        raise _unavailable(
            "Aucun spécialiste n'est disponible sur ce créneau. Choisissez l'un des créneaux proposés.",
            "no_specialist_available",
            suggest_slots(db, candidates, start, duration),
        )
    # Répartition équitable : le moins chargé autour de cette journée.
    return min(available, key=lambda d: len(index.busy.get(d.id, [])))


@router.get("/specialists", response_model=List[dict])
def list_specialists(
    specialty: Optional[str] = None,
    search: Optional[str] = None,
    start: Optional[datetime] = None,
    start_time: Optional[str] = Query(None, pattern=r"^\d{2}:\d{2}$"),
    end_time: Optional[str] = Query(None, pattern=r"^\d{2}:\d{2}$"),
    current_user: Doctor = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Avec `start`/`start_time`/`end_time`, chaque spécialiste indique sa disponibilité sur ce créneau :
    `availability` = available | busy (consultation déjà prévue) | off (hors de son planning)."""
    _require_hospital(current_user)
    doctors = _validated_specialists(db, specialty)
    if search:
        needle = _normalize(search)
        doctors = [
            d for d in doctors
            if needle in _normalize(f"{d.first_name} {d.last_name} {d.specialty or ''}")
        ]
    doctors = doctors[:100]
    slot = make_slot(start, start_time, end_time) if start and start_time and end_time else None
    index = AvailabilityIndex(db, doctors, slot.start, slot.end) if slot else None

    def availability_fields(d: Doctor) -> dict:
        if not slot or not index:
            return {}
        status = index.status(d, slot)
        return {"availability": status, "busy": status == "busy", "in_hours": status == "available"}

    return [
        {
            "id": str(d.id),
            "first_name": d.first_name,
            "last_name": d.last_name,
            "specialty": d.specialty,
            "hospital": d.hospital,
            "city": d.city,
            "avatar": d.avatar,
            "consultation_fee": fee_for(d),
            "available_days": d.available_days,
            "start_time": d.start_time,
            "end_time": d.end_time,
            **availability_fields(d),
        }
        for d in doctors
    ]


@router.get("/availability")
def slot_availability(
    start: datetime,
    start_time: str = Query(..., pattern=r"^\d{2}:\d{2}$"),
    end_time: str = Query(..., pattern=r"^\d{2}:\d{2}$"),
    specialty: Optional[str] = None,
    specialist_id: Optional[UUID] = None,
    current_user: Doctor = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Disponibilité d'un créneau pour le formulaire de réservation :
    nombre de spécialistes libres, statut du spécialiste choisi, et créneaux proposés si besoin."""
    _require_hospital(current_user)
    if end_time <= start_time:
        raise HTTPException(status_code=422, detail="L'heure de fin doit être après l'heure de début.")
    slot = make_slot(start, start_time, end_time)
    duration = _slot_duration(start_time, end_time)
    candidates = _validated_specialists(db, specialty)
    index = AvailabilityIndex(db, candidates, slot.start, slot.end)
    free = index.available_doctors(slot)

    chosen = None
    if specialist_id:
        doctor = next((d for d in _validated_specialists(db) if d.id == specialist_id), None)
        if doctor:
            chosen_index = index if doctor in candidates else AvailabilityIndex(db, [doctor], slot.start, slot.end)
            chosen = {"id": str(doctor.id), "status": chosen_index.status(doctor, slot)}

    needs_suggestions = (chosen and chosen["status"] != "available") or (not chosen and not free)
    suggestion_pool = (
        [d for d in _validated_specialists(db) if specialist_id and d.id == specialist_id] if chosen else candidates
    )
    return {
        "available_count": len(free),
        "available": [
            {"id": str(d.id), "name": f"Dr. {d.first_name} {d.last_name}", "specialty": d.specialty}
            for d in free[:8]
        ],
        "specialist": chosen,
        "suggestions": suggest_slots(db, suggestion_pool, start, duration, limit=6) if needs_suggestions else [],
    }


@router.get("/patients", response_model=List[HospitalPatientResponse])
def list_patients(
    search: Optional[str] = None,
    first_name: Optional[str] = None,
    last_name: Optional[str] = None,
    phone: Optional[str] = None,
    insurance_number: Optional[str] = None,
    date_of_birth: Optional[date] = Query(None),
    current_user: Doctor = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _require_hospital(current_user)
    q = db.query(Patient).filter(Patient.doctor_id == current_user.id)
    if search:
        like = f"%{search.strip()}%"
        q = q.filter(
            or_(
                Patient.first_name.ilike(like),
                Patient.last_name.ilike(like),
                Patient.phone.ilike(like),
                Patient.insurance_number.ilike(like),
            )
        )
    if first_name:
        q = q.filter(Patient.first_name.ilike(f"%{first_name.strip()}%"))
    if last_name:
        q = q.filter(Patient.last_name.ilike(f"%{last_name.strip()}%"))
    if phone:
        q = q.filter(Patient.phone.ilike(f"%{phone.strip()}%"))
    if insurance_number:
        q = q.filter(Patient.insurance_number.ilike(f"%{insurance_number.strip()}%"))
    if date_of_birth:
        q = q.filter(func.date(Patient.date_of_birth) == date_of_birth)
    rows = q.order_by(Patient.created_at.desc()).limit(200).all()
    return rows


@router.get("/patients/{patient_id}", response_model=HospitalPatientDetailResponse)
def get_patient_detail(
    patient_id: UUID,
    current_user: Doctor = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _require_hospital(current_user)
    patient = _owned_patient(db, current_user, patient_id)
    appointments = (
        db.query(Appointment)
        .filter(
            Appointment.requesting_doctor_id == current_user.id,
            Appointment.patient_id == patient.id,
        )
        .order_by(Appointment.date.desc())
        .limit(50)
        .all()
    )
    return HospitalPatientDetailResponse(patient=patient, appointments=appointments)


@router.post("/patients", response_model=HospitalPatientResponse, status_code=201)
def create_patient(
    data: HospitalPatientCreate,
    current_user: Doctor = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _require_hospital(current_user)
    duplicate = _find_duplicate(db, current_user, data)
    if duplicate:
        raise HTTPException(
            status_code=409,
            detail="Un dossier existe déjà pour ce patient. Ouvrez la fiche existante plutôt que d’en créer une nouvelle.",
        )

    patient = Patient(
        doctor_id=current_user.id,
        first_name=data.first_name.strip(),
        last_name=data.last_name.strip(),
        status="active",
        allergies=[],
        chronic_conditions=[],
        current_medications=[],
    )
    _apply_patient_fields(patient, data, creating=True)
    db.add(patient)
    db.commit()
    db.refresh(patient)
    return patient


@router.patch("/patients/{patient_id}", response_model=HospitalPatientResponse)
def update_patient(
    patient_id: UUID,
    data: HospitalPatientUpdate,
    current_user: Doctor = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _require_hospital(current_user)
    patient = _owned_patient(db, current_user, patient_id)
    _apply_patient_fields(patient, data)
    db.add(patient)
    db.commit()
    db.refresh(patient)
    return patient


@router.post("/teleconsultations", response_model=AppointmentResponse, status_code=201)
def book_specialist_teleconsult(
    data: HospitalTeleconsultRequest,
    current_user: Doctor = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _require_hospital(current_user)
    if data.end_time <= data.start_time:
        raise HTTPException(status_code=422, detail="L'heure de fin doit être après l'heure de début.")
    specialist = _pick_specialist(
        db, data.specialty, data.specialist_id, data.assignment_mode, (data.date, data.start_time, data.end_time)
    )

    patient = None
    if data.patient_id:
        patient = _owned_patient(db, current_user, data.patient_id)
        patient.last_visit = datetime.now(timezone.utc)

    facility = data.requesting_facility or current_user.hospital or "Centre de santé"
    exams_notes = data.exams_notes
    if data.exams:
        exams_notes = json.dumps(
            [item.model_dump() for item in data.exams],
            ensure_ascii=False,
        )

    notes_parts = [part for part in [data.notes, data.gp_observations] if part]
    notes = "\n\n".join(notes_parts) if notes_parts else None

    ai_summary, ai_pre = build_ai_brief(
        patient_name=data.patient_name,
        notes=data.notes,
        exams_notes=exams_notes,
        priority=data.priority,
        specialty=data.specialty or specialist.specialty,
        allergies=_join_list(getattr(patient, "allergies", None)) if patient else None,
        treatments=_join_list(getattr(patient, "current_medications", None)) if patient else None,
        vitals=_vitals_text(getattr(patient, "vital_signs", None)) if patient else None,
        observations=data.gp_observations,
    )

    spec_label = data.specialty or specialist.specialty or "spécialiste"
    appointment = Appointment(
        doctor_id=specialist.id,
        patient_id=data.patient_id,
        title=f"Téléc. {facility} → {spec_label} [{data.priority}]",
        patient_name=data.patient_name,
        date=data.date,
        start_time=data.start_time,
        end_time=data.end_time,
        type="teleconsultation",
        notes=notes,
        status="scheduled",
        priority=data.priority,
        requesting_facility=facility,
        requesting_doctor_id=current_user.id,
        ai_summary=ai_summary,
        ai_prediagnosis=ai_pre,
        exams_notes=exams_notes,
    )
    ensure_appointment_video_room(appointment)
    db.add(appointment)
    db.flush()  # attribue appointment.id avant l'analyse, le paiement et la notification
    analyse_appointment(db, appointment)
    create_booking_payment(db, appointment, current_user, specialist, data.payment or PaymentInput(method="invoice"))
    notify_new_hospital_request(db, appointment)
    db.commit()
    db.refresh(appointment)
    return appointment


@router.get("/teleconsultations", response_model=List[AppointmentResponse])
def my_hospital_requests(
    current_user: Doctor = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _require_hospital(current_user)
    rows = (
        db.query(Appointment)
        .filter(Appointment.requesting_doctor_id == current_user.id)
        .order_by(Appointment.date.desc())
        .limit(100)
        .all()
    )
    return rows


@router.get("/incoming", response_model=List[AppointmentResponse])
def specialist_incoming(
    priority: Optional[str] = None,
    current_user: Doctor = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Demandes hospitalières destinées au spécialiste connecté."""
    role = getattr(current_user, "account_role", None) or "specialist"
    if role == "hospital":
        raise HTTPException(status_code=403, detail="Réservé aux spécialistes")
    q = db.query(Appointment).filter(
        Appointment.doctor_id == current_user.id,
        Appointment.requesting_facility.isnot(None),
    )
    if priority:
        q = q.filter(Appointment.priority == priority)
    return q.order_by(Appointment.date.asc()).limit(100).all()
