"""
Dashboard API routes - stats, charts, recent activity, full overview.
"""

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import get_current_user
from app.modules.doctors.models import Doctor
from app.modules.dashboard.schemas import (
    DashboardStats,
    DashboardChartsData,
    DashboardOverview,
    RecentPatient,
    RecentConsultation,
    UpcomingAppointment,
    DoctorPaymentsOverview,
)
from app.modules.dashboard.service import (
    get_dashboard_stats,
    get_consultations_by_month,
    get_activity_by_day,
    get_revenue_by_month,
    get_recent_patients,
    get_recent_consultations,
    get_upcoming_appointments,
    get_dashboard_overview,
    get_doctor_payments,
)

router = APIRouter(prefix="/dashboard", tags=["Tableau de bord"])


@router.get("/stats", response_model=DashboardStats)
def dashboard_stats(
    current_user: Doctor = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return get_dashboard_stats(db, current_user.id)


@router.get("/charts", response_model=DashboardChartsData)
def dashboard_charts(
    current_user: Doctor = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return DashboardChartsData(
        consultations_by_month=get_consultations_by_month(db, current_user.id),
        activity_by_day=get_activity_by_day(db, current_user.id),
        revenue_by_month=get_revenue_by_month(db, current_user.id),
    )


@router.get("/recent-patients", response_model=list[RecentPatient])
def dashboard_recent_patients(
    current_user: Doctor = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    patients = get_recent_patients(db, current_user.id)
    return [RecentPatient.model_validate(p) for p in patients]


@router.get("/recent-consultations", response_model=list[RecentConsultation])
def dashboard_recent_consultations(
    current_user: Doctor = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return get_recent_consultations(db, current_user.id)


@router.get("/upcoming-appointments", response_model=list[UpcomingAppointment])
def dashboard_upcoming_appointments(
    current_user: Doctor = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    appointments = get_upcoming_appointments(db, current_user.id)
    return [UpcomingAppointment.model_validate(a) for a in appointments]


@router.get("/overview", response_model=DashboardOverview)
def dashboard_overview(
    current_user: Doctor = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Single endpoint returning all dashboard data for the web dashboard."""
    return get_dashboard_overview(db, current_user.id)


@router.get("/payments", response_model=DoctorPaymentsOverview)
def dashboard_payments(
    current_user: Doctor = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return get_doctor_payments(db, current_user.id)
