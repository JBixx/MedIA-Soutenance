"""
Dashboard Pydantic schemas for stats, charts, recent activity.
"""

from typing import List, Optional, Any
from uuid import UUID
from datetime import datetime
from pydantic import BaseModel


class DashboardStats(BaseModel):
    total_patients: int
    active_patients: int
    urgent_patients: int
    new_patients_this_month: int
    total_consultations: int
    completed_consultations: int
    upcoming_consultations: int
    cancelled_consultations: int
    avg_consultation_duration: float
    completion_rate: float
    recurring_patient_rate: float
    total_revenue: float
    revenue_this_month: float
    pending_appointments: int


class ConsultationsByMonth(BaseModel):
    month: str
    count: int
    revenue: float = 0.0


class ActivityByDay(BaseModel):
    day: str
    consultations: int
    patients: int


class RevenueByMonth(BaseModel):
    month: str
    amount: float


class SpecialtyDistribution(BaseModel):
    specialty: str
    count: int
    percentage: float


class RecentPatient(BaseModel):
    id: UUID
    first_name: str
    last_name: str
    avatar: Optional[str] = None
    status: str
    last_visit: Optional[datetime] = None

    class Config:
        from_attributes = True


class RecentConsultation(BaseModel):
    id: UUID
    patient_first_name: str
    patient_last_name: str
    date: datetime
    type: str
    status: str
    duration: Optional[int] = None


class UpcomingAppointment(BaseModel):
    id: UUID
    title: str
    patient_name: Optional[str] = None
    date: datetime
    start_time: str
    end_time: str
    type: str
    status: str

    class Config:
        from_attributes = True


class DashboardChartsData(BaseModel):
    consultations_by_month: List[ConsultationsByMonth]
    activity_by_day: List[ActivityByDay]
    revenue_by_month: List[RevenueByMonth]


class DashboardOverview(BaseModel):
    stats: DashboardStats
    recent_patients: List[RecentPatient]
    recent_consultations: List[RecentConsultation]
    upcoming_appointments: List[UpcomingAppointment]
    charts: DashboardChartsData


class DoctorPaymentItem(BaseModel):
    id: UUID
    date: datetime
    patient_name: str
    ref: Optional[str] = None
    method: str
    amount: float
    currency: str = "XAF"
    status: str


class DoctorPaymentsOverview(BaseModel):
    total_paid: float
    pending_amount: float
    count: int
    items: List[DoctorPaymentItem]
