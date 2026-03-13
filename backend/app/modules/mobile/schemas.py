"""
Schemas for mobile API endpoints (patient-facing).
"""

from typing import Optional, List, Any
from uuid import UUID
from datetime import datetime
from pydantic import BaseModel, EmailStr, Field


# ── Patient Auth ──

class PatientRegisterRequest(BaseModel):
    first_name: str = Field(min_length=2, max_length=100)
    last_name: str = Field(min_length=2, max_length=100)
    email: EmailStr
    password: str = Field(min_length=6)
    phone: Optional[str] = None
    gender: Optional[str] = None
    city: Optional[str] = None
    date_of_birth: Optional[datetime] = None


class PatientLoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=6)


class PatientTokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    patient: "PatientProfile"


class PatientProfile(BaseModel):
    id: UUID
    first_name: str
    last_name: str
    email: Optional[str] = None
    phone: Optional[str] = None
    gender: Optional[str] = None
    age: Optional[int] = None
    city: Optional[str] = None
    avatar: Optional[str] = None
    blood_group: Optional[str] = None
    allergies: List[str] = []
    chronic_conditions: List[str] = []
    is_active: bool = True

    class Config:
        from_attributes = True


class PatientProfileUpdate(BaseModel):
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    phone: Optional[str] = None
    gender: Optional[str] = None
    city: Optional[str] = None
    address: Optional[str] = None
    date_of_birth: Optional[datetime] = None
    blood_group: Optional[str] = None
    allergies: Optional[List[str]] = None
    chronic_conditions: Optional[List[str]] = None
    emergency_contact: Optional[dict] = None
    avatar: Optional[str] = None


class ChangePasswordRequest(BaseModel):
    current_password: str = Field(min_length=6)
    new_password: str = Field(min_length=6)


class ResetPasswordRequest(BaseModel):
    email: EmailStr


# ── Doctor (mobile view) ──

class DoctorMobileResponse(BaseModel):
    id: UUID
    first_name: str
    last_name: str
    email: str
    phone: Optional[str] = None
    gender: Optional[str] = None
    city: Optional[str] = None
    specialty: Optional[str] = None
    hospital: Optional[str] = None
    experience_years: Optional[int] = None
    bio: Optional[str] = None
    consultation_fee: Optional[int] = None
    languages: Optional[str] = None
    available_days: Optional[str] = None
    start_time: Optional[str] = None
    end_time: Optional[str] = None
    accepts_emergency: bool = False
    consultation_types: Optional[str] = None
    avatar: Optional[str] = None
    rating: float = 0.0
    review_count: int = 0
    is_favorite: bool = False

    class Config:
        from_attributes = True


class DoctorMobileListResponse(BaseModel):
    doctors: List[DoctorMobileResponse]
    total: int
    page: int
    per_page: int


class SpecialtyResponse(BaseModel):
    name: str
    count: int
    icon: Optional[str] = None


# ── Appointments (mobile booking) ──

class BookAppointmentRequest(BaseModel):
    doctor_id: UUID
    date: datetime
    start_time: str
    end_time: str
    type: str = "consultation"
    notes: Optional[str] = None


class AppointmentMobileResponse(BaseModel):
    id: UUID
    doctor_id: UUID
    doctor_first_name: str
    doctor_last_name: str
    doctor_specialty: Optional[str] = None
    doctor_avatar: Optional[str] = None
    doctor_hospital: Optional[str] = None
    date: datetime
    start_time: str
    end_time: str
    type: str
    location: Optional[str] = None
    status: str
    notes: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True


# ── Favorites ──

class FavoriteResponse(BaseModel):
    id: UUID
    doctor: DoctorMobileResponse
    created_at: datetime

    class Config:
        from_attributes = True


class ToggleFavoriteResponse(BaseModel):
    is_favorite: bool
    message: str


# ── Reviews ──

class CreateReviewRequest(BaseModel):
    doctor_id: UUID
    rating: float = Field(ge=1.0, le=5.0)
    comment: Optional[str] = None


class ReviewResponse(BaseModel):
    id: UUID
    patient_id: UUID
    patient_first_name: str
    patient_last_name: str
    doctor_id: UUID
    rating: float
    comment: Optional[str] = None
    created_at: datetime


# ── Payments ──

class CreatePaymentRequest(BaseModel):
    doctor_id: UUID
    appointment_id: Optional[UUID] = None
    amount: float
    method: str = "card"
    currency: str = "XAF"


class PaymentResponse(BaseModel):
    id: UUID
    patient_id: UUID
    doctor_id: UUID
    appointment_id: Optional[UUID] = None
    amount: float
    currency: str
    method: str
    status: str
    transaction_ref: Optional[str] = None
    created_at: datetime
    paid_at: Optional[datetime] = None

    class Config:
        from_attributes = True


# ── Notifications ──

class NotificationResponse(BaseModel):
    id: str
    title: str
    message: str
    type: str
    read: bool = False
    created_at: datetime
