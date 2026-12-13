from datetime import datetime, timezone
import os
import shutil
from typing import Optional
from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.security import hash_password, verify_password
from app.modules.admin.models import Admin
from app.modules.admin.schemas import AdminProfileUpdateRequest, AdminDoctorUpdateRequest
from app.modules.auth.service import (
    generate_temporary_password,
    send_doctor_approval_email_with_temporary_password,
)
from app.modules.doctors.models import Doctor
from app.modules.patients.models import Patient
from app.modules.consultations.models import Consultation
from app.modules.admin.schemas import AdminPlatformStats, AdminTeleconsultationOverview, TeleconsultationItem


def get_platform_stats(db: Session) -> AdminPlatformStats:
    now = datetime.now(timezone.utc)
    month_start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)

    total_doctors = db.query(func.count(Doctor.id)).scalar() or 0
    pending_doctors = db.query(func.count(Doctor.id)).filter(Doctor.status == "pending").scalar() or 0
    validated_doctors = db.query(func.count(Doctor.id)).filter(Doctor.status == "validated").scalar() or 0
    rejected_doctors = db.query(func.count(Doctor.id)).filter(Doctor.status == "rejected").scalar() or 0

    total_patients = db.query(func.count(Patient.id)).scalar() or 0
    total_consultations = db.query(func.count(Consultation.id)).scalar() or 0
    new_doctors_this_month = db.query(func.count(Doctor.id)).filter(Doctor.created_at >= month_start).scalar() or 0

    return AdminPlatformStats(
        total_doctors=total_doctors,
        pending_doctors=pending_doctors,
        validated_doctors=validated_doctors,
        rejected_doctors=rejected_doctors,
        total_patients=total_patients,
        total_consultations=total_consultations,
        new_doctors_this_month=new_doctors_this_month,
    )


def get_admin_teleconsultation_overview(db: Session) -> AdminTeleconsultationOverview:
    now = datetime.now(timezone.utc)
    today_start = now.replace(hour=0, minute=0, second=0, microsecond=0)

    total_consultations = db.query(func.count(Consultation.id)).scalar() or 0

    tele_query = db.query(Consultation).filter(
        (Consultation.type == "teleconsultation") | (Consultation.video_room_id.isnot(None))
    )
    teleconsultations_total = tele_query.count()
    teleconsultations_today = tele_query.filter(Consultation.date >= today_start).count()
    in_progress_count = tele_query.filter(Consultation.status == "in_progress").count()
    completed_count = tele_query.filter(Consultation.status == "completed").count()
    cancelled_count = tele_query.filter(Consultation.status == "cancelled").count()

    avg_duration_value = db.query(func.avg(Consultation.duration)).filter(
        (Consultation.type == "teleconsultation") | (Consultation.video_room_id.isnot(None))
    ).scalar()
    avg_duration_minutes = float(avg_duration_value or 0.0)

    upcoming_rows = (
        db.query(Consultation, Doctor, Patient)
        .join(Doctor, Doctor.id == Consultation.doctor_id)
        .join(Patient, Patient.id == Consultation.patient_id)
        .filter(Consultation.date >= now)
        .filter((Consultation.type == "teleconsultation") | (Consultation.video_room_id.isnot(None)))
        .order_by(Consultation.date.asc())
        .limit(8)
        .all()
    )

    upcoming = [
        TeleconsultationItem(
            id=consultation.id,
            doctor_name=f"Dr. {doctor.first_name} {doctor.last_name}",
            patient_name=f"{patient.first_name} {patient.last_name}",
            date=consultation.date,
            status=consultation.status,
            type=consultation.type,
            duration=consultation.duration,
            video_room_id=consultation.video_room_id,
        )
        for consultation, doctor, patient in upcoming_rows
    ]

    return AdminTeleconsultationOverview(
        total_consultations=total_consultations,
        teleconsultations_total=teleconsultations_total,
        teleconsultations_today=teleconsultations_today,
        in_progress_count=in_progress_count,
        completed_count=completed_count,
        cancelled_count=cancelled_count,
        avg_duration_minutes=round(avg_duration_minutes, 1),
        upcoming=upcoming,
    )


def list_doctor_candidates(db: Session, status_filter: Optional[str] = None) -> list[Doctor]:
    query = db.query(Doctor).order_by(Doctor.created_at.desc())
    if status_filter:
        query = query.filter(Doctor.status == status_filter)
    return query.all()


def list_doctor_accounts(
    db: Session,
    status_filter: Optional[str] = None,
    is_active: Optional[bool] = None,
    specialty: Optional[str] = None,
    search: Optional[str] = None,
) -> list[Doctor]:
    query = db.query(Doctor)
    if status_filter:
        query = query.filter(Doctor.status == status_filter)
    if is_active is not None:
        query = query.filter(Doctor.is_active == is_active)
    if specialty:
        query = query.filter(Doctor.specialty.ilike(f"%{specialty}%"))
    if search:
        pattern = f"%{search}%"
        query = query.filter(
            (Doctor.first_name.ilike(pattern))
            | (Doctor.last_name.ilike(pattern))
            | (Doctor.email.ilike(pattern))
            | (Doctor.specialty.ilike(pattern))
        )
    return query.order_by(Doctor.created_at.desc()).all()


def get_doctor_or_404(db: Session, doctor_id: UUID) -> Doctor:
    doctor = db.query(Doctor).filter(Doctor.id == doctor_id).first()
    if not doctor:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Médecin introuvable")
    return doctor


def update_doctor_status(db: Session, doctor_id: UUID, status_value: str) -> Doctor:
    if status_value not in {"pending", "validated", "rejected"}:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Statut invalide. Valeurs autorisées: pending, validated, rejected",
        )

    doctor = get_doctor_or_404(db, doctor_id)
    previous_status = doctor.status

    doctor.status = status_value

    temporary_password: Optional[str] = None
    if previous_status != "validated" and status_value == "validated":
        temporary_password = generate_temporary_password()
        doctor.hashed_password = hash_password(temporary_password)
        doctor.must_change_password = True
        if doctor.contract_status != "approved" or not doctor.contract_path:
            doctor.contract_status = "none"

    db.commit()
    db.refresh(doctor)
    _deliver_credentials(doctor, temporary_password)
    return doctor


def _deliver_credentials(doctor: Doctor, temporary_password: Optional[str]) -> None:
    """
    Envoie les identifiants par e-mail. En cas d'échec SMTP, le mot de passe temporaire est
    rendu à l'administrateur (une seule fois, dans la réponse) pour qu'il le transmette lui-même.
    """
    doctor.approval_email_sent = None
    doctor.temporary_password = None
    if not temporary_password:
        return
    sent = send_doctor_approval_email_with_temporary_password(doctor, temporary_password)
    doctor.approval_email_sent = sent
    if not sent:
        doctor.temporary_password = temporary_password


def update_doctor_account(
    db: Session,
    doctor_id: UUID,
    payload: AdminDoctorUpdateRequest,
) -> Doctor:
    doctor = get_doctor_or_404(db, doctor_id)
    previous_status = doctor.status

    if payload.email and payload.email != doctor.email:
        exists = db.query(Doctor).filter(Doctor.email == payload.email).first()
        if exists:
            raise HTTPException(status_code=409, detail="Email déjà utilisé par un autre médecin")
        doctor.email = payload.email

    if payload.status:
        if payload.status not in {"pending", "validated", "rejected"}:
            raise HTTPException(status_code=400, detail="Statut invalide")
        doctor.status = payload.status

    temporary_password: Optional[str] = None
    if previous_status != "validated" and doctor.status == "validated":
        temporary_password = generate_temporary_password()
        doctor.hashed_password = hash_password(temporary_password)
        doctor.must_change_password = True
        if doctor.contract_status != "approved" or not doctor.contract_path:
            doctor.contract_status = "none"

    for field in ("first_name", "last_name", "phone", "city", "specialty", "hospital", "is_active"):
        value = getattr(payload, field)
        if value is not None:
            setattr(doctor, field, value)

    db.commit()
    db.refresh(doctor)
    _deliver_credentials(doctor, temporary_password)
    return doctor


def delete_doctor_account(db: Session, doctor_id: UUID) -> None:
    doctor = get_doctor_or_404(db, doctor_id)
    db.delete(doctor)
    db.commit()
    # Contrat signé (données personnelles) : supprimé avec le compte.
    shutil.rmtree(os.path.join(settings.PRIVATE_UPLOAD_DIR, "contracts", str(doctor_id)), ignore_errors=True)


def to_upload_url(path: Optional[str]) -> Optional[str]:
    if not path:
        return None
    normalized = path.replace("\\", "/")
    marker = "/uploads/"
    if marker in normalized:
        return normalized[normalized.index(marker):]
    if normalized.startswith("uploads/"):
        return f"/{normalized}"
    base_name = os.path.basename(normalized)
    return f"/uploads/{base_name}"


def update_admin_profile(db: Session, admin: Admin, payload: AdminProfileUpdateRequest) -> Admin:
    if payload.email and payload.email != admin.email:
        existing = db.query(Admin).filter(Admin.email == payload.email).first()
        if existing:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Un compte administrateur existe déjà avec cet email",
            )
        admin.email = payload.email

    if payload.first_name is not None:
        admin.first_name = payload.first_name
    if payload.last_name is not None:
        admin.last_name = payload.last_name

    if payload.new_password:
        if len(payload.new_password) < 8:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Le nouveau mot de passe doit contenir au moins 8 caractères",
            )
        if not payload.current_password:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Le mot de passe actuel est requis",
            )
        if not verify_password(payload.current_password, admin.hashed_password):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Mot de passe actuel incorrect",
            )
        admin.hashed_password = hash_password(payload.new_password)

    db.commit()
    db.refresh(admin)
    return admin
