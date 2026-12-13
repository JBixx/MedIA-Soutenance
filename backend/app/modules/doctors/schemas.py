from typing import Optional, List
from uuid import UUID
from datetime import datetime
from pydantic import BaseModel, EmailStr, Field


class DoctorUpdate(BaseModel):
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    phone: Optional[str] = None
    gender: Optional[str] = None
    city: Optional[str] = None
    address: Optional[str] = None
    specialty: Optional[str] = None
    license_number: Optional[str] = None
    experience_years: Optional[int] = None
    hospital: Optional[str] = None
    bio: Optional[str] = None
    consultation_fee: Optional[int] = None
    languages: Optional[str] = None
    available_days: Optional[str] = None
    start_time: Optional[str] = None
    end_time: Optional[str] = None
    accepts_emergency: Optional[bool] = None
    consultation_types: Optional[str] = None
    avatar: Optional[str] = None


class DoctorSelfUpdate(BaseModel):
    """Champs modifiables par le titulaire du compte. L'identité, la spécialité et le numéro
    d'ordre ont été vérifiés par l'administration : ils ne sont pas modifiables ici."""

    phone: Optional[str] = Field(default=None, max_length=30)
    gender: Optional[str] = Field(default=None, max_length=10)
    city: Optional[str] = Field(default=None, max_length=100)
    address: Optional[str] = Field(default=None, max_length=500)
    bio: Optional[str] = Field(default=None, max_length=2000)
    languages: Optional[str] = Field(default=None, max_length=300)
    experience_years: Optional[int] = Field(default=None, ge=0, le=70)
    consultation_fee: Optional[int] = Field(default=None, ge=0, le=1_000_000)
    consultation_types: Optional[str] = Field(default=None, max_length=200)
    accepts_emergency: Optional[bool] = None
    available_days: Optional[str] = Field(default=None, max_length=200)
    start_time: Optional[str] = Field(default=None, pattern=r"^\d{2}:\d{2}$")
    end_time: Optional[str] = Field(default=None, pattern=r"^\d{2}:\d{2}$")
    # Nom de l'établissement (comptes « hôpital » uniquement).
    hospital: Optional[str] = Field(default=None, max_length=200)


class NotificationPreferences(BaseModel):
    requests: bool = True
    payments: bool = True
    messages: bool = True


class DoctorResponse(BaseModel):
    id: UUID
    email: str
    first_name: str
    last_name: str
    phone: Optional[str] = None
    gender: Optional[str] = None
    city: Optional[str] = None
    address: Optional[str] = None
    specialty: Optional[str] = None
    license_number: Optional[str] = None
    experience_years: Optional[int] = None
    hospital: Optional[str] = None
    bio: Optional[str] = None
    consultation_fee: Optional[int] = None
    languages: Optional[str] = None
    available_days: Optional[str] = None
    start_time: Optional[str] = None
    end_time: Optional[str] = None
    accepts_emergency: bool = False
    consultation_types: Optional[str] = None
    avatar: Optional[str] = None
    status: str
    is_active: bool
    account_role: str = "specialist"
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class PublicDoctorResponse(BaseModel):
    """Fiche publique d'un spécialiste : aucune donnée de contact ni d'identifiant professionnel."""

    id: UUID
    first_name: str
    last_name: str
    specialty: Optional[str] = None
    city: Optional[str] = None
    hospital: Optional[str] = None
    avatar: Optional[str] = None
    consultation_fee: Optional[int] = None
    experience_years: Optional[int] = None
    languages: Optional[str] = None
    bio: Optional[str] = None

    class Config:
        from_attributes = True


class DoctorListResponse(BaseModel):
    doctors: List[PublicDoctorResponse]
    total: int
    page: int
    per_page: int
