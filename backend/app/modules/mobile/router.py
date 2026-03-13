"""
Mobile API routes: patient auth, doctor discovery, favorites, booking, reviews, payments.
All prefixed with /mobile.
"""

from typing import Optional
from uuid import UUID

from fastapi import APIRouter, Depends, Query, HTTPException
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.modules.patients.models import Patient
from app.modules.mobile.deps import get_current_patient, get_optional_patient
from app.modules.mobile.schemas import (
    PatientRegisterRequest,
    PatientLoginRequest,
    PatientTokenResponse,
    PatientProfile,
    PatientProfileUpdate,
    ChangePasswordRequest,
    ResetPasswordRequest,
    DoctorMobileResponse,
    DoctorMobileListResponse,
    SpecialtyResponse,
    BookAppointmentRequest,
    AppointmentMobileResponse,
    ToggleFavoriteResponse,
    CreateReviewRequest,
    ReviewResponse,
    CreatePaymentRequest,
    PaymentResponse,
)
from app.modules.mobile.service import (
    register_patient,
    authenticate_patient,
    generate_patient_tokens,
    refresh_patient_token,
    update_patient_profile,
    change_patient_password,
    search_doctors,
    get_doctor_detail,
    get_popular_doctors,
    get_specialties,
    toggle_favorite,
    get_favorites,
    create_review,
    get_doctor_reviews,
    book_appointment,
    get_patient_appointments,
    get_patient_appointment_detail,
    cancel_appointment,
    create_payment,
    confirm_payment,
    get_patient_payments,
)
from app.modules.auth.schemas import RefreshTokenRequest

router = APIRouter(prefix="/mobile", tags=["Mobile - Patient"])


# ═══════════════════ AUTH ═══════════════════

@router.post("/auth/register", response_model=PatientTokenResponse, status_code=201)
def patient_register(data: PatientRegisterRequest, db: Session = Depends(get_db)):
    patient = register_patient(db, data)
    tokens = generate_patient_tokens(patient)
    return PatientTokenResponse(
        **tokens,
        patient=PatientProfile.model_validate(patient),
    )


@router.post("/auth/login", response_model=PatientTokenResponse)
def patient_login(data: PatientLoginRequest, db: Session = Depends(get_db)):
    patient = authenticate_patient(db, data)
    tokens = generate_patient_tokens(patient)
    return PatientTokenResponse(
        **tokens,
        patient=PatientProfile.model_validate(patient),
    )


@router.post("/auth/refresh", response_model=dict)
def patient_refresh(data: RefreshTokenRequest, db: Session = Depends(get_db)):
    return refresh_patient_token(db, data.refresh_token)


@router.get("/auth/me", response_model=PatientProfile)
def patient_me(current_patient: Patient = Depends(get_current_patient)):
    return PatientProfile.model_validate(current_patient)


@router.put("/auth/profile", response_model=PatientProfile)
def update_profile(
    data: PatientProfileUpdate,
    current_patient: Patient = Depends(get_current_patient),
    db: Session = Depends(get_db),
):
    updated = update_patient_profile(db, current_patient, data)
    return PatientProfile.model_validate(updated)


@router.post("/auth/change-password")
def change_password(
    data: ChangePasswordRequest,
    current_patient: Patient = Depends(get_current_patient),
    db: Session = Depends(get_db),
):
    change_patient_password(db, current_patient, data.current_password, data.new_password)
    return {"message": "Mot de passe modifié avec succès"}


@router.post("/auth/reset-password")
def reset_password(data: ResetPasswordRequest, db: Session = Depends(get_db)):
    patient = db.query(Patient).filter(Patient.email == data.email).first()
    if not patient:
        return {"message": "Si un compte existe avec cet email, un lien de réinitialisation sera envoyé"}
    return {"message": "Si un compte existe avec cet email, un lien de réinitialisation sera envoyé"}


# ═══════════════════ DOCTORS ═══════════════════

@router.get("/doctors", response_model=DoctorMobileListResponse)
def list_doctors(
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    specialty: Optional[str] = None,
    city: Optional[str] = None,
    search: Optional[str] = None,
    current_patient: Optional[Patient] = Depends(get_optional_patient),
    db: Session = Depends(get_db),
):
    skip = (page - 1) * per_page
    patient_id = current_patient.id if current_patient else None
    doctors, total = search_doctors(db, patient_id, specialty, city, search, skip, per_page)
    return DoctorMobileListResponse(doctors=doctors, total=total, page=page, per_page=per_page)


@router.get("/doctors/popular", response_model=list[DoctorMobileResponse])
def popular_doctors(
    limit: int = Query(10, ge=1, le=50),
    current_patient: Optional[Patient] = Depends(get_optional_patient),
    db: Session = Depends(get_db),
):
    patient_id = current_patient.id if current_patient else None
    return get_popular_doctors(db, patient_id, limit)


@router.get("/doctors/specialties", response_model=list[SpecialtyResponse])
def doctor_specialties(db: Session = Depends(get_db)):
    results = get_specialties(db)
    return [SpecialtyResponse(name=r["name"], count=r["count"]) for r in results]


@router.get("/doctors/{doctor_id}", response_model=DoctorMobileResponse)
def doctor_detail(
    doctor_id: UUID,
    current_patient: Optional[Patient] = Depends(get_optional_patient),
    db: Session = Depends(get_db),
):
    patient_id = current_patient.id if current_patient else None
    return get_doctor_detail(db, doctor_id, patient_id)


@router.get("/doctors/{doctor_id}/reviews", response_model=list[ReviewResponse])
def doctor_reviews(doctor_id: UUID, db: Session = Depends(get_db)):
    return get_doctor_reviews(db, doctor_id)


# ═══════════════════ FAVORITES ═══════════════════

@router.post("/favorites/{doctor_id}", response_model=ToggleFavoriteResponse)
def toggle_fav(
    doctor_id: UUID,
    current_patient: Patient = Depends(get_current_patient),
    db: Session = Depends(get_db),
):
    is_fav, msg = toggle_favorite(db, current_patient.id, doctor_id)
    return ToggleFavoriteResponse(is_favorite=is_fav, message=msg)


@router.get("/favorites", response_model=list[DoctorMobileResponse])
def list_favorites(
    current_patient: Patient = Depends(get_current_patient),
    db: Session = Depends(get_db),
):
    return get_favorites(db, current_patient.id)


# ═══════════════════ REVIEWS ═══════════════════

@router.post("/reviews", response_model=ReviewResponse, status_code=201)
def add_review(
    data: CreateReviewRequest,
    current_patient: Patient = Depends(get_current_patient),
    db: Session = Depends(get_db),
):
    review = create_review(db, current_patient.id, data)
    return ReviewResponse(
        id=review.id,
        patient_id=review.patient_id,
        patient_first_name=current_patient.first_name,
        patient_last_name=current_patient.last_name,
        doctor_id=review.doctor_id,
        rating=review.rating,
        comment=review.comment,
        created_at=review.created_at,
    )


# ═══════════════════ APPOINTMENTS ═══════════════════

@router.post("/appointments", response_model=AppointmentMobileResponse, status_code=201)
def book(
    data: BookAppointmentRequest,
    current_patient: Patient = Depends(get_current_patient),
    db: Session = Depends(get_db),
):
    appointment = book_appointment(db, current_patient.id, data)
    from app.modules.doctors.models import Doctor
    doctor = db.query(Doctor).filter(Doctor.id == appointment.doctor_id).first()
    return AppointmentMobileResponse(
        id=appointment.id,
        doctor_id=appointment.doctor_id,
        doctor_first_name=doctor.first_name if doctor else "Dr.",
        doctor_last_name=doctor.last_name if doctor else "Inconnu",
        doctor_specialty=doctor.specialty if doctor else None,
        doctor_avatar=doctor.avatar if doctor else None,
        doctor_hospital=doctor.hospital if doctor else None,
        date=appointment.date,
        start_time=appointment.start_time,
        end_time=appointment.end_time,
        type=appointment.type,
        location=appointment.location,
        status=appointment.status,
        notes=appointment.notes,
        created_at=appointment.created_at,
    )


@router.get("/appointments", response_model=list[AppointmentMobileResponse])
def my_appointments(
    status: Optional[str] = None,
    current_patient: Patient = Depends(get_current_patient),
    db: Session = Depends(get_db),
):
    return get_patient_appointments(db, current_patient.id, status)


@router.get("/appointments/{appointment_id}", response_model=AppointmentMobileResponse)
def appointment_detail(
    appointment_id: UUID,
    current_patient: Patient = Depends(get_current_patient),
    db: Session = Depends(get_db),
):
    return get_patient_appointment_detail(db, current_patient.id, appointment_id)


@router.put("/appointments/{appointment_id}/cancel")
def cancel_appt(
    appointment_id: UUID,
    current_patient: Patient = Depends(get_current_patient),
    db: Session = Depends(get_db),
):
    cancel_appointment(db, current_patient.id, appointment_id)
    return {"message": "Rendez-vous annulé"}


# ═══════════════════ PAYMENTS ═══════════════════

@router.post("/payments", response_model=PaymentResponse, status_code=201)
def initiate_payment(
    data: CreatePaymentRequest,
    current_patient: Patient = Depends(get_current_patient),
    db: Session = Depends(get_db),
):
    payment = create_payment(db, current_patient.id, data)
    return PaymentResponse.model_validate(payment)


@router.put("/payments/{payment_id}/confirm", response_model=PaymentResponse)
def confirm_pay(
    payment_id: UUID,
    current_patient: Patient = Depends(get_current_patient),
    db: Session = Depends(get_db),
):
    payment = confirm_payment(db, payment_id, current_patient.id)
    return PaymentResponse.model_validate(payment)


@router.get("/payments", response_model=list[PaymentResponse])
def my_payments(
    current_patient: Patient = Depends(get_current_patient),
    db: Session = Depends(get_db),
):
    payments = get_patient_payments(db, current_patient.id)
    return [PaymentResponse.model_validate(p) for p in payments]
