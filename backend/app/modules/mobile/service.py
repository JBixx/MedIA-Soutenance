"""
Mobile business logic: patient auth, doctor search, favorites, booking, payments.
"""

import uuid
from typing import Optional, List
from uuid import UUID
from datetime import datetime, timezone

from sqlalchemy.orm import Session
from sqlalchemy import func
from fastapi import HTTPException, status

from app.core.security import hash_password, verify_password, create_access_token, create_refresh_token, decode_token
from app.modules.patients.models import Patient, Favorite, Review, Payment
from app.modules.doctors.models import Doctor
from app.modules.consultations.models import Appointment
from app.modules.mobile.schemas import (
    PatientRegisterRequest,
    PatientLoginRequest,
    PatientProfileUpdate,
    DoctorMobileResponse,
    BookAppointmentRequest,
    AppointmentMobileResponse,
    CreateReviewRequest,
    ReviewResponse,
    CreatePaymentRequest,
)


# ─────────────────── Patient Auth ───────────────────

def register_patient(db: Session, data: PatientRegisterRequest) -> Patient:
    existing = db.query(Patient).filter(Patient.email == data.email).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Un compte avec cet email existe déjà",
        )
    patient = Patient(
        email=data.email,
        hashed_password=hash_password(data.password),
        first_name=data.first_name,
        last_name=data.last_name,
        phone=data.phone,
        gender=data.gender,
        city=data.city,
        date_of_birth=data.date_of_birth,
    )
    db.add(patient)
    db.commit()
    db.refresh(patient)
    return patient


def authenticate_patient(db: Session, data: PatientLoginRequest) -> Patient:
    patient = db.query(Patient).filter(Patient.email == data.email).first()
    if not patient or not patient.hashed_password:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Email ou mot de passe incorrect",
        )
    if not verify_password(data.password, patient.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Email ou mot de passe incorrect",
        )
    if not patient.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Compte désactivé",
        )
    return patient


def generate_patient_tokens(patient: Patient) -> dict:
    extra = {"role": "patient"}
    access = create_access_token(subject=str(patient.id), extra=extra)
    refresh = create_refresh_token(subject=str(patient.id))
    return {
        "access_token": access,
        "refresh_token": refresh,
        "token_type": "bearer",
    }


def refresh_patient_token(db: Session, refresh_token: str) -> dict:
    payload = decode_token(refresh_token)
    if payload is None or payload.get("type") != "refresh":
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Token invalide")
    patient_id = payload.get("sub")
    patient = db.query(Patient).filter(Patient.id == patient_id).first()
    if not patient or not patient.is_active:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Patient introuvable")
    return generate_patient_tokens(patient)


def get_patient_by_id(db: Session, patient_id: UUID) -> Optional[Patient]:
    return db.query(Patient).filter(Patient.id == patient_id).first()


def update_patient_profile(db: Session, patient: Patient, data: PatientProfileUpdate) -> Patient:
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(patient, field, value)
    db.commit()
    db.refresh(patient)
    return patient


def change_patient_password(db: Session, patient: Patient, current_password: str, new_password: str) -> None:
    if not patient.hashed_password or not verify_password(current_password, patient.hashed_password):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Mot de passe actuel incorrect")
    patient.hashed_password = hash_password(new_password)
    db.commit()


# ─────────────────── Doctor Search ───────────────────

def _doctor_rating(db: Session, doctor_id: UUID) -> tuple[float, int]:
    result = db.query(func.avg(Review.rating), func.count(Review.id)).filter(
        Review.doctor_id == doctor_id
    ).first()
    avg = float(result[0]) if result[0] else 0.0
    count = int(result[1]) if result[1] else 0
    return round(avg, 1), count


def _is_favorite(db: Session, patient_id: UUID, doctor_id: UUID) -> bool:
    return db.query(Favorite).filter(
        Favorite.patient_id == patient_id, Favorite.doctor_id == doctor_id
    ).first() is not None


def _doctor_to_mobile(db: Session, doctor: Doctor, patient_id: Optional[UUID] = None) -> DoctorMobileResponse:
    rating, review_count = _doctor_rating(db, doctor.id)
    is_fav = _is_favorite(db, patient_id, doctor.id) if patient_id else False
    return DoctorMobileResponse(
        id=doctor.id,
        first_name=doctor.first_name,
        last_name=doctor.last_name,
        email=doctor.email,
        phone=doctor.phone,
        gender=doctor.gender,
        city=doctor.city,
        specialty=doctor.specialty,
        hospital=doctor.hospital,
        experience_years=doctor.experience_years,
        bio=doctor.bio,
        consultation_fee=doctor.consultation_fee,
        languages=doctor.languages,
        available_days=doctor.available_days,
        start_time=doctor.start_time,
        end_time=doctor.end_time,
        accepts_emergency=doctor.accepts_emergency,
        consultation_types=doctor.consultation_types,
        avatar=doctor.avatar,
        rating=rating,
        review_count=review_count,
        is_favorite=is_fav,
    )


def search_doctors(
    db: Session,
    patient_id: Optional[UUID] = None,
    specialty: Optional[str] = None,
    city: Optional[str] = None,
    search: Optional[str] = None,
    skip: int = 0,
    limit: int = 20,
) -> tuple[List[DoctorMobileResponse], int]:
    query = db.query(Doctor).filter(
        Doctor.is_active == True,
        Doctor.status == "validated",
    )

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
            | (Doctor.hospital.ilike(pattern))
        )

    total = query.count()
    doctors = query.order_by(Doctor.created_at.desc()).offset(skip).limit(limit).all()
    return [_doctor_to_mobile(db, d, patient_id) for d in doctors], total


def get_doctor_detail(db: Session, doctor_id: UUID, patient_id: Optional[UUID] = None) -> DoctorMobileResponse:
    doctor = db.query(Doctor).filter(
        Doctor.id == doctor_id,
        Doctor.is_active == True,
        Doctor.status == "validated",
    ).first()
    if not doctor:
        raise HTTPException(status_code=404, detail="Médecin introuvable")
    return _doctor_to_mobile(db, doctor, patient_id)


def get_popular_doctors(db: Session, patient_id: Optional[UUID] = None, limit: int = 10) -> List[DoctorMobileResponse]:
    """Get popular doctors sorted by average rating."""
    doctors = db.query(Doctor).filter(
        Doctor.is_active == True,
        Doctor.status == "validated",
    ).all()
    doctor_list = [_doctor_to_mobile(db, d, patient_id) for d in doctors]
    doctor_list.sort(key=lambda d: d.rating, reverse=True)
    return doctor_list[:limit]


def get_specialties(db: Session) -> list:
    results = db.query(Doctor.specialty, func.count(Doctor.id)).filter(
        Doctor.is_active == True,
        Doctor.status == "validated",
        Doctor.specialty.isnot(None),
    ).group_by(Doctor.specialty).order_by(func.count(Doctor.id).desc()).all()
    return [{"name": r[0], "count": r[1]} for r in results if r[0]]


# ─────────────────── Favorites ───────────────────

def toggle_favorite(db: Session, patient_id: UUID, doctor_id: UUID) -> tuple[bool, str]:
    doctor = db.query(Doctor).filter(
        Doctor.id == doctor_id,
        Doctor.is_active == True,
        Doctor.status == "validated",
    ).first()
    if not doctor:
        raise HTTPException(status_code=404, detail="Médecin introuvable")

    existing = db.query(Favorite).filter(
        Favorite.patient_id == patient_id, Favorite.doctor_id == doctor_id
    ).first()
    if existing:
        db.delete(existing)
        db.commit()
        return False, "Retiré des favoris"
    else:
        fav = Favorite(patient_id=patient_id, doctor_id=doctor_id)
        db.add(fav)
        db.commit()
        return True, "Ajouté aux favoris"


def get_favorites(db: Session, patient_id: UUID) -> List[DoctorMobileResponse]:
    favs = db.query(Favorite).filter(Favorite.patient_id == patient_id).order_by(
        Favorite.created_at.desc()
    ).all()
    result = []
    for fav in favs:
        doctor = db.query(Doctor).filter(Doctor.id == fav.doctor_id).first()
        if doctor and doctor.is_active and doctor.status == "validated":
            resp = _doctor_to_mobile(db, doctor, patient_id)
            result.append(resp)
    return result


# ─────────────────── Reviews ───────────────────

def create_review(db: Session, patient_id: UUID, data: CreateReviewRequest) -> Review:
    doctor = db.query(Doctor).filter(
        Doctor.id == data.doctor_id,
        Doctor.is_active == True,
        Doctor.status == "validated",
    ).first()
    if not doctor:
        raise HTTPException(status_code=404, detail="Médecin introuvable")

    existing = db.query(Review).filter(
        Review.patient_id == patient_id, Review.doctor_id == data.doctor_id
    ).first()
    if existing:
        existing.rating = data.rating
        existing.comment = data.comment
        db.commit()
        db.refresh(existing)
        return existing

    review = Review(
        patient_id=patient_id,
        doctor_id=data.doctor_id,
        rating=data.rating,
        comment=data.comment,
    )
    db.add(review)
    db.commit()
    db.refresh(review)
    return review


def get_doctor_reviews(db: Session, doctor_id: UUID) -> List[ReviewResponse]:
    reviews = db.query(Review).filter(Review.doctor_id == doctor_id).order_by(
        Review.created_at.desc()
    ).all()
    result = []
    for r in reviews:
        patient = db.query(Patient).filter(Patient.id == r.patient_id).first()
        result.append(ReviewResponse(
            id=r.id,
            patient_id=r.patient_id,
            patient_first_name=patient.first_name if patient else "Anonyme",
            patient_last_name=patient.last_name if patient else "",
            doctor_id=r.doctor_id,
            rating=r.rating,
            comment=r.comment,
            created_at=r.created_at,
        ))
    return result


# ─────────────────── Appointments (Mobile Booking) ───────────────────

def book_appointment(db: Session, patient_id: UUID, data: BookAppointmentRequest) -> Appointment:
    doctor = db.query(Doctor).filter(
        Doctor.id == data.doctor_id,
        Doctor.is_active == True,
        Doctor.status == "validated",
    ).first()
    if not doctor:
        raise HTTPException(status_code=404, detail="Médecin introuvable")

    patient = db.query(Patient).filter(Patient.id == patient_id).first()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient introuvable")

    # Titre explicite pour l’agenda médecin (téléconsultation, attente de confirmation)
    appt_type = (data.type or "consultation").lower()
    is_tele = "tele" in appt_type or appt_type == "teleconsultation"
    title = (
        f"Téléconsultation — {patient.first_name} {patient.last_name} (à confirmer)"
        if is_tele
        else f"Consultation — {patient.first_name} {patient.last_name}"
    )
    auto_note = (
        "[App patient] Demande de téléconsultation. Merci de confirmer le créneau et, le jour J, d’ouvrir la salle vidéo pour le patient.\n"
        if is_tele
        else "[App patient] Nouveau rendez-vous.\n"
    )
    user_notes = (data.notes or "").strip()
    combined_notes = auto_note + (user_notes + "\n" if user_notes else "")

    appointment = Appointment(
        doctor_id=data.doctor_id,
        patient_id=patient_id,
        title=title,
        patient_name=f"{patient.first_name} {patient.last_name}",
        date=data.date,
        start_time=data.start_time,
        end_time=data.end_time,
        type=data.type if data.type else "teleconsultation",
        notes=combined_notes.rstrip() or None,
        status="scheduled",
    )
    db.add(appointment)
    db.commit()
    db.refresh(appointment)
    return appointment


def get_patient_appointments(
    db: Session,
    patient_id: UUID,
    status_filter: Optional[str] = None,
) -> List[AppointmentMobileResponse]:
    query = db.query(Appointment).filter(Appointment.patient_id == patient_id)
    if status_filter and status_filter != "all":
        query = query.filter(Appointment.status == status_filter)

    appointments = query.order_by(Appointment.date.desc()).all()
    result = []
    for a in appointments:
        doctor = db.query(Doctor).filter(Doctor.id == a.doctor_id).first()
        result.append(AppointmentMobileResponse(
            id=a.id,
            doctor_id=a.doctor_id,
            doctor_first_name=doctor.first_name if doctor else "Dr.",
            doctor_last_name=doctor.last_name if doctor else "Inconnu",
            doctor_specialty=doctor.specialty if doctor else None,
            doctor_avatar=doctor.avatar if doctor else None,
            doctor_hospital=doctor.hospital if doctor else None,
            date=a.date,
            start_time=a.start_time,
            end_time=a.end_time,
            type=a.type,
            location=a.location,
            status=a.status,
            notes=a.notes,
            created_at=a.created_at,
        ))
    return result


def get_patient_appointment_detail(db: Session, patient_id: UUID, appointment_id: UUID) -> AppointmentMobileResponse:
    a = db.query(Appointment).filter(
        Appointment.id == appointment_id, Appointment.patient_id == patient_id
    ).first()
    if not a:
        raise HTTPException(status_code=404, detail="Rendez-vous introuvable")

    doctor = db.query(Doctor).filter(Doctor.id == a.doctor_id).first()
    return AppointmentMobileResponse(
        id=a.id,
        doctor_id=a.doctor_id,
        doctor_first_name=doctor.first_name if doctor else "Dr.",
        doctor_last_name=doctor.last_name if doctor else "Inconnu",
        doctor_specialty=doctor.specialty if doctor else None,
        doctor_avatar=doctor.avatar if doctor else None,
        doctor_hospital=doctor.hospital if doctor else None,
        date=a.date,
        start_time=a.start_time,
        end_time=a.end_time,
        type=a.type,
        location=a.location,
        status=a.status,
        notes=a.notes,
        created_at=a.created_at,
    )


def cancel_appointment(db: Session, patient_id: UUID, appointment_id: UUID) -> Appointment:
    a = db.query(Appointment).filter(
        Appointment.id == appointment_id, Appointment.patient_id == patient_id
    ).first()
    if not a:
        raise HTTPException(status_code=404, detail="Rendez-vous introuvable")
    if a.status in ("completed", "cancelled"):
        raise HTTPException(status_code=400, detail="Ce rendez-vous ne peut pas être annulé")
    a.status = "cancelled"
    db.commit()
    db.refresh(a)
    return a


# ─────────────────── Payments ───────────────────

def create_payment(db: Session, patient_id: UUID, data: CreatePaymentRequest) -> Payment:
    doctor = db.query(Doctor).filter(
        Doctor.id == data.doctor_id,
        Doctor.is_active == True,
        Doctor.status == "validated",
    ).first()
    if not doctor:
        raise HTTPException(status_code=404, detail="Médecin introuvable")

    payment = Payment(
        patient_id=patient_id,
        doctor_id=data.doctor_id,
        appointment_id=data.appointment_id,
        amount=data.amount,
        currency=data.currency,
        method=data.method,
        status="pending",
        transaction_ref=f"PAY-{uuid.uuid4().hex[:12].upper()}",
    )
    db.add(payment)
    db.commit()
    db.refresh(payment)
    return payment


def confirm_payment(db: Session, payment_id: UUID, patient_id: UUID) -> Payment:
    payment = db.query(Payment).filter(
        Payment.id == payment_id, Payment.patient_id == patient_id
    ).first()
    if not payment:
        raise HTTPException(status_code=404, detail="Paiement introuvable")
    if payment.status != "pending":
        raise HTTPException(status_code=400, detail="Ce paiement ne peut pas être confirmé")

    payment.status = "completed"
    payment.paid_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(payment)

    if payment.appointment_id:
        appointment = db.query(Appointment).filter(Appointment.id == payment.appointment_id).first()
        if appointment:
            appointment.status = "confirmed"
            appt_type = (appointment.type or "").lower()
            if "tele" in appt_type or appt_type == "teleconsultation":
                from app.modules.consultations.service import ensure_appointment_video_room
                ensure_appointment_video_room(appointment)
            db.commit()

    return payment


def get_patient_payments(db: Session, patient_id: UUID) -> List[Payment]:
    return db.query(Payment).filter(
        Payment.patient_id == patient_id
    ).order_by(Payment.created_at.desc()).all()
