"""
Patient schemas for the doctor-facing dashboard CRUD.
"""

from typing import Optional, List, Any
from uuid import UUID
from datetime import datetime
from pydantic import BaseModel, EmailStr


class PatientCreate(BaseModel):
    first_name: str
    last_name: str
    email: Optional[str] = None
    phone: Optional[str] = None
    gender: Optional[str] = None
    date_of_birth: Optional[datetime] = None
    age: Optional[int] = None
    address: Optional[str] = None
    city: Optional[str] = None
    blood_group: Optional[str] = None
    allergies: List[str] = []
    chronic_conditions: List[str] = []
    current_medications: List[Any] = []
    insurance_number: Optional[str] = None
    vital_signs: Optional[dict] = None
    emergency_contact: Optional[dict] = None


class PatientUpdate(BaseModel):
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    gender: Optional[str] = None
    date_of_birth: Optional[datetime] = None
    age: Optional[int] = None
    address: Optional[str] = None
    city: Optional[str] = None
    blood_group: Optional[str] = None
    allergies: Optional[List[str]] = None
    chronic_conditions: Optional[List[str]] = None
    current_medications: Optional[List[Any]] = None
    insurance_number: Optional[str] = None
    vital_signs: Optional[dict] = None
    emergency_contact: Optional[dict] = None
    status: Optional[str] = None
    avatar: Optional[str] = None


class PatientResponse(BaseModel):
    id: UUID
    doctor_id: Optional[UUID] = None
    first_name: str
    last_name: str
    email: Optional[str] = None
    phone: Optional[str] = None
    gender: Optional[str] = None
    age: Optional[int] = None
    city: Optional[str] = None
    avatar: Optional[str] = None
    address: Optional[str] = None
    blood_group: Optional[str] = None
    allergies: List[str] = []
    chronic_conditions: List[str] = []
    current_medications: List[Any] = []
    insurance_number: Optional[str] = None
    vital_signs: Optional[dict] = None
    emergency_contact: Optional[dict] = None
    status: str
    is_active: bool = True
    last_visit: Optional[datetime] = None
    next_appointment: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class PatientListResponse(BaseModel):
    patients: List[PatientResponse]
    total: int
    page: int
    per_page: int
