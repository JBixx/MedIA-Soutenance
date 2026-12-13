from datetime import datetime
from typing import List, Optional
from uuid import UUID

from pydantic import BaseModel, EmailStr, Field


class PrescriptionItem(BaseModel):
    medication: str = Field(min_length=2, max_length=200)
    dosage: Optional[str] = Field(default=None, max_length=100)  # « 500 mg »
    posology: Optional[str] = Field(default=None, max_length=300)  # « 1 comprimé matin et soir »
    duration: Optional[str] = Field(default=None, max_length=100)  # « 7 jours »
    instructions: Optional[str] = Field(default=None, max_length=300)  # « au cours du repas »


class PrescriptionCreate(BaseModel):
    appointment_id: UUID
    items: List[PrescriptionItem] = Field(min_length=1, max_length=20)
    recommendations: Optional[str] = Field(default=None, max_length=3000)
    is_long_term_condition: bool = False
    renewals: int = Field(default=0, ge=0, le=12)
    patient_weight: Optional[str] = Field(default=None, max_length=20)
    patient_email: Optional[EmailStr] = None
    send_email: bool = True


class PrescriberInfo(BaseModel):
    name: str
    specialty: Optional[str] = None
    license_number: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    address: Optional[str] = None


class PrescriptionResponse(BaseModel):
    id: UUID
    reference: str
    appointment_id: UUID
    patient_name: str
    patient_age: Optional[int] = None
    patient_gender: Optional[str] = None
    patient_weight: Optional[str] = None
    items: List[PrescriptionItem]
    recommendations: Optional[str] = None
    is_long_term_condition: bool
    renewals: int
    patient_email: Optional[str] = None
    emailed_at: Optional[datetime] = None
    created_at: datetime
    prescriber: PrescriberInfo
    facility: Optional[str] = None
    # Résultat des envois (renseigné à la création / au renvoi)
    sent_to_hospital: bool = False
    email_sent: Optional[bool] = None


class PrescriptionEmailRequest(BaseModel):
    email: EmailStr
