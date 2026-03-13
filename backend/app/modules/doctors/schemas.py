from typing import Optional, List
from uuid import UUID
from datetime import datetime
from pydantic import BaseModel, EmailStr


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
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class DoctorListResponse(BaseModel):
    doctors: List[DoctorResponse]
    total: int
    page: int
    per_page: int
