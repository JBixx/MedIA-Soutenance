from datetime import datetime
from typing import Optional
from uuid import UUID

from pydantic import BaseModel, EmailStr


class AdminPublicProfile(BaseModel):
    id: UUID
    email: EmailStr
    first_name: str
    last_name: str
    is_active: bool

    class Config:
        from_attributes = True


class DoctorApprovalItem(BaseModel):
    id: UUID
    email: EmailStr
    first_name: str
    last_name: str
    phone: Optional[str] = None
    city: Optional[str] = None
    specialty: Optional[str] = None
    hospital: Optional[str] = None
    status: str
    has_cv: bool
    has_diploma: bool
    has_license_doc: bool
    cv_url: Optional[str] = None
    motivation_letter_url: Optional[str] = None
    diploma_url: Optional[str] = None
    license_doc_url: Optional[str] = None
    is_active: bool
    created_at: datetime
    contract_status: str = "approved"
    contract_submitted_at: Optional[datetime] = None
    contract_reviewed_at: Optional[datetime] = None
    contract_note: Optional[str] = None
    # Renseignés uniquement juste après une validation
    approval_email_sent: Optional[bool] = None
    temporary_password: Optional[str] = None


class DoctorStatusUpdateRequest(BaseModel):
    status: str


class AdminPlatformStats(BaseModel):
    total_doctors: int
    pending_doctors: int
    validated_doctors: int
    rejected_doctors: int
    total_patients: int
    total_consultations: int
    new_doctors_this_month: int


class AdminProfileUpdateRequest(BaseModel):
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    email: Optional[EmailStr] = None
    current_password: Optional[str] = None
    new_password: Optional[str] = None


class AdminDoctorUpdateRequest(BaseModel):
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    email: Optional[EmailStr] = None
    phone: Optional[str] = None
    city: Optional[str] = None
    specialty: Optional[str] = None
    hospital: Optional[str] = None
    status: Optional[str] = None
    is_active: Optional[bool] = None


class TeleconsultationItem(BaseModel):
    id: UUID
    doctor_name: str
    patient_name: str
    date: datetime
    status: str
    type: str
    duration: Optional[int] = None
    video_room_id: Optional[str] = None


class AdminTeleconsultationOverview(BaseModel):
    total_consultations: int
    teleconsultations_total: int
    teleconsultations_today: int
    in_progress_count: int
    completed_count: int
    cancelled_count: int
    avg_duration_minutes: float
    upcoming: list[TeleconsultationItem]
