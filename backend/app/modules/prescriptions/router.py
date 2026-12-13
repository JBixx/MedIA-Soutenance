"""
Ordonnances : rédaction par le spécialiste, envoi à l'établissement (messagerie) et au patient (e-mail).
"""

import secrets
from datetime import datetime, timezone
from typing import List, Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import get_current_user
from app.core.mailer import send_email
from app.modules.consultations.models import Appointment
from app.modules.doctors.models import Doctor
from app.modules.messaging.service import add_message, get_or_create_conversation
from app.modules.notifications.service import notify
from app.modules.patients.models import Patient
from app.modules.prescriptions.document import render_html, render_text
from app.modules.prescriptions.models import Prescription
from app.modules.prescriptions.schemas import (
    PrescriberInfo,
    PrescriptionCreate,
    PrescriptionEmailRequest,
    PrescriptionItem,
    PrescriptionResponse,
)

router = APIRouter(prefix="/prescriptions", tags=["Ordonnances"])


def _role(user: Doctor) -> str:
    return getattr(user, "account_role", None) or "specialist"


def _age(patient: Optional[Patient]) -> Optional[int]:
    if not patient or not patient.date_of_birth:
        return None
    born, today = patient.date_of_birth.date(), datetime.now(timezone.utc).date()
    return today.year - born.year - ((today.month, today.day) < (born.month, born.day))


def _to_response(db: Session, p: Prescription, **extra) -> PrescriptionResponse:
    doctor = db.query(Doctor).filter(Doctor.id == p.doctor_id).first()
    hospital = db.query(Doctor).filter(Doctor.id == p.hospital_id).first() if p.hospital_id else None
    appointment = db.query(Appointment).filter(Appointment.id == p.appointment_id).first()
    address = ", ".join(filter(None, [doctor.hospital if doctor else None, doctor.city if doctor else None]))
    return PrescriptionResponse(
        id=p.id,
        reference=p.reference,
        appointment_id=p.appointment_id,
        patient_name=p.patient_name,
        patient_age=p.patient_age,
        patient_gender=p.patient_gender,
        patient_weight=p.patient_weight,
        items=[PrescriptionItem(**item) for item in (p.items or [])],
        recommendations=p.recommendations,
        is_long_term_condition=p.is_long_term_condition,
        renewals=p.renewals,
        patient_email=p.patient_email,
        emailed_at=p.emailed_at,
        created_at=p.created_at,
        prescriber=PrescriberInfo(
            name=f"Dr. {doctor.first_name} {doctor.last_name}" if doctor else "Médecin",
            specialty=doctor.specialty if doctor else None,
            license_number=doctor.license_number if doctor else None,
            phone=doctor.phone if doctor else None,
            email=doctor.email if doctor else None,
            address=address or None,
        ),
        facility=(appointment.requesting_facility if appointment else None) or (hospital.hospital if hospital else None),
        **extra,
    )


def _accessible(db: Session, user: Doctor, prescription_id: UUID) -> Prescription:
    prescription = db.query(Prescription).filter(Prescription.id == prescription_id).first()
    if not prescription or user.id not in (prescription.doctor_id, prescription.hospital_id):
        raise HTTPException(status_code=404, detail="Ordonnance introuvable")
    return prescription


def _email_patient(db: Session, prescription: Prescription, response: PrescriptionResponse, email: str) -> bool:
    sent = send_email(
        to_email=email,
        subject=f"Votre ordonnance {prescription.reference} — {response.prescriber.name}",
        html_body=render_html(response),
        text_body=render_text(response),
    )
    if sent:
        prescription.patient_email = email
        prescription.emailed_at = datetime.now(timezone.utc)
    return sent


@router.post("", response_model=PrescriptionResponse, status_code=201)
def create_prescription(
    data: PrescriptionCreate,
    current_user: Doctor = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if _role(current_user) == "hospital":
        raise HTTPException(status_code=403, detail="Seul le spécialiste peut rédiger une ordonnance.")
    appointment = db.query(Appointment).filter(Appointment.id == data.appointment_id).first()
    if not appointment or appointment.doctor_id != current_user.id:
        raise HTTPException(status_code=404, detail="Téléconsultation introuvable")
    if appointment.status == "cancelled":
        raise HTTPException(status_code=409, detail="Cette téléconsultation a été annulée.")

    patient = db.query(Patient).filter(Patient.id == appointment.patient_id).first() if appointment.patient_id else None
    weight = data.patient_weight or ((patient.vital_signs or {}).get("weight") if patient and isinstance(patient.vital_signs, dict) else None)
    prescription = Prescription(
        reference=f"ORD-{datetime.now(timezone.utc):%y%m%d}-{secrets.token_hex(3).upper()}",
        appointment_id=appointment.id,
        doctor_id=current_user.id,
        hospital_id=appointment.requesting_doctor_id,
        patient_id=appointment.patient_id,
        patient_name=appointment.patient_name or (f"{patient.first_name} {patient.last_name}" if patient else "Patient"),
        patient_age=_age(patient),
        patient_gender=patient.gender if patient else None,
        patient_weight=weight,
        items=[item.model_dump() for item in data.items],
        recommendations=(data.recommendations or "").strip() or None,
        is_long_term_condition=data.is_long_term_condition,
        renewals=data.renewals,
        patient_email=str(data.patient_email) if data.patient_email else None,
    )
    db.add(prescription)
    db.flush()

    # 1. Envoi à l'établissement demandeur : message dans la messagerie + notification.
    sent_to_hospital = False
    hospital = db.query(Doctor).filter(Doctor.id == appointment.requesting_doctor_id).first() if appointment.requesting_doctor_id else None
    if hospital:
        conversation = get_or_create_conversation(db, current_user, hospital)
        add_message(
            db,
            conversation,
            current_user,
            f"📄 Ordonnance {prescription.reference} — {prescription.patient_name} ({len(data.items)} médicament(s))",
            prescription_id=prescription.id,
            commit=False,
        )
        notify(
            db,
            recipient_id=hospital.id,
            type="prescription",
            title=f"Nouvelle ordonnance de Dr. {current_user.first_name} {current_user.last_name}",
            body=f"{prescription.patient_name} · réf. {prescription.reference}",
            link="/hospital/messages",
            appointment_id=appointment.id,
        )
        sent_to_hospital = True
    db.commit()
    db.refresh(prescription)

    # 2. Envoi au patient par e-mail (si une adresse est connue).
    email_sent = None
    if data.send_email and prescription.patient_email:
        email_sent = _email_patient(db, prescription, _to_response(db, prescription), prescription.patient_email)
        db.commit()
        db.refresh(prescription)

    return _to_response(db, prescription, sent_to_hospital=sent_to_hospital, email_sent=email_sent)


@router.get("", response_model=List[PrescriptionResponse])
def list_prescriptions(
    appointment_id: UUID,
    current_user: Doctor = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rows = (
        db.query(Prescription)
        .filter(Prescription.appointment_id == appointment_id)
        .order_by(Prescription.created_at.desc())
        .all()
    )
    return [_to_response(db, p) for p in rows if current_user.id in (p.doctor_id, p.hospital_id)]


@router.get("/{prescription_id}", response_model=PrescriptionResponse)
def get_prescription(
    prescription_id: UUID,
    current_user: Doctor = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return _to_response(db, _accessible(db, current_user, prescription_id))


@router.post("/{prescription_id}/email", response_model=PrescriptionResponse)
def email_prescription(
    prescription_id: UUID,
    data: PrescriptionEmailRequest,
    current_user: Doctor = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """(Ré)envoie l'ordonnance au patient — par le prescripteur ou l'établissement."""
    prescription = _accessible(db, current_user, prescription_id)
    sent = _email_patient(db, prescription, _to_response(db, prescription), str(data.email))
    if not sent:
        raise HTTPException(status_code=502, detail="L’e-mail n’a pas pu être envoyé (service de messagerie indisponible).")
    db.commit()
    db.refresh(prescription)
    return _to_response(db, prescription, email_sent=True)
