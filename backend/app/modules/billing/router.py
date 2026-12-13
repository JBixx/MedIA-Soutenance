"""
Billing API routes.
"""

from typing import List, Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import get_current_user
from app.modules.billing.models import TeleconsultPayment
from app.modules.billing.schemas import (
    DoctorBillingOverview,
    PaymentInput,
    PaymentResponse,
    QuoteResponse,
)
from app.modules.billing.service import (
    METHOD_LABEL,
    doctor_overview,
    fee_for,
    pay_pending,
    payments_for_payer,
)
from app.modules.consultations.models import Appointment
from app.modules.doctors.models import Doctor
from app.modules.notifications.service import notify

router = APIRouter(prefix="/billing", tags=["Facturation"])


def _role(user: Doctor) -> str:
    return getattr(user, "account_role", None) or "specialist"


def _require_hospital(user: Doctor) -> None:
    if _role(user) != "hospital":
        raise HTTPException(status_code=403, detail="Réservé aux établissements")


def _require_specialist(user: Doctor) -> None:
    if _role(user) == "hospital":
        raise HTTPException(status_code=403, detail="Réservé aux spécialistes")


@router.get("/quote", response_model=QuoteResponse)
def get_quote(
    specialist_id: Optional[UUID] = None,
    specialty: Optional[str] = None,
    current_user: Doctor = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Tarif affiché avant réservation. En assignation automatique, le montant est estimé
    (tarif le plus fréquent de la spécialité) puis fixé sur le spécialiste réellement assigné."""
    _require_hospital(current_user)
    if specialist_id:
        specialist = db.query(Doctor).filter(Doctor.id == specialist_id, Doctor.is_active == True).first()  # noqa: E712
        if not specialist:
            raise HTTPException(status_code=404, detail="Spécialiste introuvable")
        return QuoteResponse(
            amount=fee_for(specialist),
            specialist_name=f"Dr. {specialist.first_name} {specialist.last_name}",
        )
    q = db.query(Doctor.consultation_fee).filter(
        Doctor.is_active == True,  # noqa: E712
        Doctor.status == "validated",
        Doctor.account_role != "hospital",
        Doctor.consultation_fee.isnot(None),
    )
    if specialty:
        q = q.filter(Doctor.specialty.ilike(f"%{specialty}%"))
    fees = sorted(int(fee) for (fee,) in q.all() if fee and fee > 0)
    amount = fees[len(fees) // 2] if fees else fee_for(None)
    return QuoteResponse(amount=amount, estimated=True)


@router.get("/hospital", response_model=List[PaymentResponse])
def hospital_payments(
    current_user: Doctor = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _require_hospital(current_user)
    return payments_for_payer(db, current_user.id)


@router.post("/{payment_id}/pay", response_model=PaymentResponse)
def pay_payment(
    payment_id: UUID,
    data: PaymentInput,
    current_user: Doctor = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _require_hospital(current_user)
    payment = (
        db.query(TeleconsultPayment)
        .filter(TeleconsultPayment.id == payment_id, TeleconsultPayment.payer_id == current_user.id)
        .first()
    )
    if not payment:
        raise HTTPException(status_code=404, detail="Paiement introuvable")
    payment = pay_pending(db, payment, data)
    if payment.status == "paid":
        appointment = db.query(Appointment).filter(Appointment.id == payment.appointment_id).first()
        notify(
            db,
            recipient_id=payment.payee_id,
            type="payment_received",
            title=f"Paiement reçu · {payment.amount:,} XAF".replace(",", " "),
            body=f"{current_user.hospital or 'Établissement'} · {appointment.patient_name if appointment else ''} · "
            f"{METHOD_LABEL.get(payment.method, payment.method)}",
            link="/payments",
            appointment_id=payment.appointment_id,
        )
        db.commit()
    return payment


@router.get("/doctor", response_model=DoctorBillingOverview)
def doctor_billing(
    status: Optional[str] = Query(None, pattern="^(all|paid|pending|refunded|cancelled)$"),
    current_user: Doctor = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _require_specialist(current_user)
    return doctor_overview(db, current_user, status)


@router.post("/{payment_id}/remind", status_code=204)
def remind_payment(
    payment_id: UUID,
    current_user: Doctor = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Le spécialiste relance l'établissement pour un paiement en attente."""
    _require_specialist(current_user)
    payment = (
        db.query(TeleconsultPayment)
        .filter(TeleconsultPayment.id == payment_id, TeleconsultPayment.payee_id == current_user.id)
        .first()
    )
    if not payment:
        raise HTTPException(status_code=404, detail="Paiement introuvable")
    if payment.status != "pending":
        raise HTTPException(status_code=409, detail="Ce paiement n'est pas en attente.")
    appointment = db.query(Appointment).filter(Appointment.id == payment.appointment_id).first()
    notify(
        db,
        recipient_id=payment.payer_id,
        type="payment_reminder",
        title=f"Rappel de paiement · Dr. {current_user.first_name} {current_user.last_name}",
        body=f"{payment.amount:,} XAF".replace(",", " ")
        + f" en attente pour {appointment.patient_name if appointment else 'une téléconsultation'} (réf. {payment.reference})",
        link=f"/hospital/requests?focus={payment.appointment_id}",
        appointment_id=payment.appointment_id,
    )
    db.commit()
