"""
Dashboard analytics service - stats, charts, recent activity.
"""

from uuid import UUID
from datetime import datetime, timezone, timedelta

from sqlalchemy.orm import Session
from sqlalchemy import func, extract

from app.modules.patients.models import Patient, Payment
from app.modules.consultations.models import Consultation, Appointment
from app.modules.doctors.models import Doctor
from app.modules.dashboard.schemas import (
    DashboardStats,
    ConsultationsByMonth,
    ActivityByDay,
    RevenueByMonth,
    RecentPatient,
    RecentConsultation,
    UpcomingAppointment,
    DashboardChartsData,
    DashboardOverview,
    DoctorPaymentItem,
    DoctorPaymentsOverview,
)


def get_dashboard_stats(db: Session, doctor_id: UUID) -> DashboardStats:
    now = datetime.now(timezone.utc)
    month_start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)

    total_patients = db.query(Patient).filter(Patient.doctor_id == doctor_id).count()
    active_patients = db.query(Patient).filter(
        Patient.doctor_id == doctor_id, Patient.status == "active"
    ).count()
    urgent_patients = db.query(Patient).filter(
        Patient.doctor_id == doctor_id, Patient.status == "urgent"
    ).count()
    new_patients_this_month = db.query(Patient).filter(
        Patient.doctor_id == doctor_id,
        Patient.created_at >= month_start,
    ).count()

    total_consultations = db.query(Consultation).filter(
        Consultation.doctor_id == doctor_id
    ).count()
    completed = db.query(Consultation).filter(
        Consultation.doctor_id == doctor_id, Consultation.status == "completed"
    ).count()
    upcoming = db.query(Consultation).filter(
        Consultation.doctor_id == doctor_id,
        Consultation.date >= now,
        Consultation.status.in_(["scheduled", "confirmed"]),
    ).count()
    cancelled = db.query(Consultation).filter(
        Consultation.doctor_id == doctor_id, Consultation.status == "cancelled"
    ).count()

    avg_dur = db.query(func.avg(Consultation.duration)).filter(
        Consultation.doctor_id == doctor_id, Consultation.status == "completed"
    ).scalar()
    avg_duration = float(avg_dur) if avg_dur else 0.0

    completion_rate = (completed / total_consultations * 100) if total_consultations > 0 else 0.0

    patients_multi = db.query(Consultation.patient_id).filter(
        Consultation.doctor_id == doctor_id
    ).group_by(Consultation.patient_id).having(func.count() > 1).count()
    unique_patients = db.query(Consultation.patient_id).filter(
        Consultation.doctor_id == doctor_id
    ).distinct().count()
    recurring_rate = (patients_multi / unique_patients * 100) if unique_patients > 0 else 0.0

    doctor = db.query(Doctor).filter(Doctor.id == doctor_id).first()
    fee = doctor.consultation_fee or 0
    total_revenue = float(completed * fee)
    completed_this_month = db.query(Consultation).filter(
        Consultation.doctor_id == doctor_id,
        Consultation.status == "completed",
        Consultation.date >= month_start,
    ).count()
    revenue_this_month = float(completed_this_month * fee)

    pending_appts = db.query(Appointment).filter(
        Appointment.doctor_id == doctor_id,
        Appointment.status == "scheduled",
        Appointment.date >= now,
    ).count()

    return DashboardStats(
        total_patients=total_patients,
        active_patients=active_patients,
        urgent_patients=urgent_patients,
        new_patients_this_month=new_patients_this_month,
        total_consultations=total_consultations,
        completed_consultations=completed,
        upcoming_consultations=upcoming,
        cancelled_consultations=cancelled,
        avg_consultation_duration=round(avg_duration, 1),
        completion_rate=round(completion_rate, 1),
        recurring_patient_rate=round(recurring_rate, 1),
        total_revenue=total_revenue,
        revenue_this_month=revenue_this_month,
        pending_appointments=pending_appts,
    )


def get_consultations_by_month(db: Session, doctor_id: UUID) -> list[ConsultationsByMonth]:
    now = datetime.now(timezone.utc)
    doctor = db.query(Doctor).filter(Doctor.id == doctor_id).first()
    fee = doctor.consultation_fee or 0 if doctor else 0
    months = []
    for i in range(5, -1, -1):
        dt = now - timedelta(days=30 * i)
        label = dt.strftime("%b %Y")
        count = db.query(Consultation).filter(
            Consultation.doctor_id == doctor_id,
            extract("month", Consultation.date) == dt.month,
            extract("year", Consultation.date) == dt.year,
        ).count()
        completed_count = db.query(Consultation).filter(
            Consultation.doctor_id == doctor_id,
            Consultation.status == "completed",
            extract("month", Consultation.date) == dt.month,
            extract("year", Consultation.date) == dt.year,
        ).count()
        months.append(ConsultationsByMonth(month=label, count=count, revenue=float(completed_count * fee)))
    return months


def get_activity_by_day(db: Session, doctor_id: UUID) -> list[ActivityByDay]:
    now = datetime.now(timezone.utc)
    days = []
    for i in range(6, -1, -1):
        dt = now - timedelta(days=i)
        label = dt.strftime("%a")
        start = dt.replace(hour=0, minute=0, second=0, microsecond=0)
        end = start + timedelta(days=1)
        c_count = db.query(Consultation).filter(
            Consultation.doctor_id == doctor_id,
            Consultation.date >= start,
            Consultation.date < end,
        ).count()
        p_count = db.query(Consultation.patient_id).filter(
            Consultation.doctor_id == doctor_id,
            Consultation.date >= start,
            Consultation.date < end,
        ).distinct().count()
        days.append(ActivityByDay(day=label, consultations=c_count, patients=p_count))
    return days


def get_revenue_by_month(db: Session, doctor_id: UUID) -> list[RevenueByMonth]:
    now = datetime.now(timezone.utc)
    doctor = db.query(Doctor).filter(Doctor.id == doctor_id).first()
    fee = doctor.consultation_fee or 0 if doctor else 0
    months = []
    for i in range(11, -1, -1):
        dt = now - timedelta(days=30 * i)
        label = dt.strftime("%b %Y")
        count = db.query(Consultation).filter(
            Consultation.doctor_id == doctor_id,
            Consultation.status == "completed",
            extract("month", Consultation.date) == dt.month,
            extract("year", Consultation.date) == dt.year,
        ).count()
        months.append(RevenueByMonth(month=label, amount=float(count * fee)))
    return months


def get_recent_patients(db: Session, doctor_id: UUID, limit: int = 5) -> list[Patient]:
    return db.query(Patient).filter(
        Patient.doctor_id == doctor_id
    ).order_by(Patient.updated_at.desc()).limit(limit).all()


def get_recent_consultations(db: Session, doctor_id: UUID, limit: int = 5) -> list[RecentConsultation]:
    consultations = db.query(Consultation).filter(
        Consultation.doctor_id == doctor_id
    ).order_by(Consultation.date.desc()).limit(limit).all()

    results = []
    for c in consultations:
        patient = db.query(Patient).filter(Patient.id == c.patient_id).first()
        results.append(RecentConsultation(
            id=c.id,
            patient_first_name=patient.first_name if patient else "Inconnu",
            patient_last_name=patient.last_name if patient else "",
            date=c.date,
            type=c.type,
            status=c.status,
            duration=c.duration,
        ))
    return results


def get_upcoming_appointments(db: Session, doctor_id: UUID, limit: int = 5) -> list[Appointment]:
    now = datetime.now(timezone.utc)
    return db.query(Appointment).filter(
        Appointment.doctor_id == doctor_id,
        Appointment.date >= now,
        Appointment.status.in_(["scheduled", "confirmed"]),
    ).order_by(Appointment.date.asc()).limit(limit).all()


def get_dashboard_overview(db: Session, doctor_id: UUID) -> DashboardOverview:
    stats = get_dashboard_stats(db, doctor_id)
    recent_patients = get_recent_patients(db, doctor_id)
    recent_consults = get_recent_consultations(db, doctor_id)
    upcoming = get_upcoming_appointments(db, doctor_id)
    charts = DashboardChartsData(
        consultations_by_month=get_consultations_by_month(db, doctor_id),
        activity_by_day=get_activity_by_day(db, doctor_id),
        revenue_by_month=get_revenue_by_month(db, doctor_id),
    )
    return DashboardOverview(
        stats=stats,
        recent_patients=[RecentPatient.model_validate(p) for p in recent_patients],
        recent_consultations=recent_consults,
        upcoming_appointments=[UpcomingAppointment.model_validate(a) for a in upcoming],
        charts=charts,
    )


def get_doctor_payments(db: Session, doctor_id: UUID) -> DoctorPaymentsOverview:
    rows = (
        db.query(Payment)
        .filter(Payment.doctor_id == doctor_id)
        .order_by(Payment.created_at.desc())
        .limit(80)
        .all()
    )
    items: list[DoctorPaymentItem] = []
    total_paid = 0.0
    pending_amount = 0.0
    for payment in rows:
        patient = db.query(Patient).filter(Patient.id == payment.patient_id).first()
        name = f"{patient.first_name} {patient.last_name}".strip() if patient else "Patient"
        amount = float(payment.amount or 0)
        status = payment.status or "pending"
        if status in {"completed", "paid"}:
            total_paid += amount
        else:
            pending_amount += amount
        items.append(
            DoctorPaymentItem(
                id=payment.id,
                date=payment.paid_at or payment.created_at,
                patient_name=name,
                ref=payment.transaction_ref,
                method=payment.method or "card",
                amount=amount,
                currency=payment.currency or "XAF",
                status=status,
            )
        )
    return DoctorPaymentsOverview(
        total_paid=total_paid,
        pending_amount=pending_amount,
        count=len(items),
        items=items,
    )
