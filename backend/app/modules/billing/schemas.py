from datetime import datetime
from typing import List, Literal, Optional
from uuid import UUID

from pydantic import BaseModel, Field

PaymentMethod = Literal["mtn_momo", "airtel_money", "card", "invoice"]


class PaymentInput(BaseModel):
    method: PaymentMethod
    phone: Optional[str] = Field(default=None, max_length=30)


class QuoteResponse(BaseModel):
    amount: int
    currency: str = "XAF"
    specialist_name: Optional[str] = None
    estimated: bool = False


class PaymentResponse(BaseModel):
    id: UUID
    appointment_id: UUID
    amount: int
    currency: str
    method: str
    status: str
    reference: str
    payer_phone: Optional[str] = None
    created_at: datetime
    paid_at: Optional[datetime] = None
    refunded_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class DoctorPaymentRow(BaseModel):
    id: UUID
    appointment_id: UUID
    facility: str
    patient_name: Optional[str] = None
    appointment_date: datetime
    method: str
    amount: int
    currency: str
    status: str
    reference: str
    created_at: datetime
    paid_at: Optional[datetime] = None


class MonthlyAmount(BaseModel):
    month: str  # YYYY-MM
    paid: int
    pending: int


class DoctorBillingOverview(BaseModel):
    total_paid: int
    pending_amount: int
    refunded_amount: int
    this_month: int
    last_month: int
    paid_count: int
    pending_count: int
    consultation_fee: int
    monthly: List[MonthlyAmount]
    items: List[DoctorPaymentRow]
