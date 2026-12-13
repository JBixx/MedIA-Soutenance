from typing import Optional, List, Any
from uuid import UUID
from datetime import datetime
from pydantic import BaseModel


class ConsultationCreate(BaseModel):
    patient_id: UUID
    date: datetime
    duration: int = 30
    type: str = "general"
    notes: Optional[str] = None


class ConsultationUpdate(BaseModel):
    date: Optional[datetime] = None
    duration: Optional[int] = None
    type: Optional[str] = None
    status: Optional[str] = None
    notes: Optional[str] = None
    diagnosis: Optional[str] = None
    prescriptions: Optional[List[Any]] = None
    ai_summary: Optional[str] = None


class ConsultationResponse(BaseModel):
    id: UUID
    doctor_id: UUID
    patient_id: UUID
    date: datetime
    duration: Optional[int] = None
    type: str
    status: str
    notes: Optional[str] = None
    diagnosis: Optional[str] = None
    prescriptions: List[Any] = []
    ai_summary: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class ConsultationListResponse(BaseModel):
    consultations: List[ConsultationResponse]
    total: int
    page: int
    per_page: int


class AppointmentCreate(BaseModel):
    title: str
    patient_name: Optional[str] = None
    patient_id: Optional[UUID] = None
    date: datetime
    start_time: str
    end_time: str
    type: str = "consultation"
    location: Optional[str] = None
    notes: Optional[str] = None
    priority: Optional[str] = "medium"
    requesting_facility: Optional[str] = None
    exams_notes: Optional[str] = None
    doctor_id: Optional[UUID] = None  # ignoré : le propriétaire est toujours l'utilisateur connecté


class AppointmentUpdate(BaseModel):
    title: Optional[str] = None
    patient_name: Optional[str] = None
    date: Optional[datetime] = None
    start_time: Optional[str] = None
    end_time: Optional[str] = None
    type: Optional[str] = None
    location: Optional[str] = None
    notes: Optional[str] = None
    status: Optional[str] = None
    priority: Optional[str] = None
    ai_summary: Optional[str] = None
    ai_prediagnosis: Optional[str] = None
    exams_notes: Optional[str] = None


class AppointmentResponse(BaseModel):
    id: UUID
    doctor_id: UUID
    patient_id: Optional[UUID] = None
    title: str
    patient_name: Optional[str] = None
    date: datetime
    start_time: str
    end_time: str
    type: str
    location: Optional[str] = None
    notes: Optional[str] = None
    status: str
    priority: str = "medium"
    requesting_facility: Optional[str] = None
    requesting_doctor_id: Optional[UUID] = None
    ai_summary: Optional[str] = None
    ai_prediagnosis: Optional[str] = None
    ai_prediction: Optional[dict] = None
    exams_notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True
