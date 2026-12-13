"""
Facturation des téléconsultations.

L'encaissement passe par `_charge()` : en l'état c'est un fournisseur de démonstration
(paiement instantané simulé). Pour brancher un opérateur réel (MTN MoMo, Airtel Money,
passerelle carte), seule cette fonction doit être remplacée.
"""

import re
import secrets
from datetime import datetime, timezone
from typing import List, Optional
from uuid import UUID

from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.modules.billing.models import TeleconsultPayment
from app.modules.billing.schemas import (
    DoctorBillingOverview,
    DoctorPaymentRow,
    MonthlyAmount,
    PaymentInput,
)
from app.modules.consultations.models import Appointment
from app.modules.doctors.models import Doctor

DEFAULT_FEE_XAF = 15000
INSTANT_METHODS = {"mtn_momo", "airtel_money", "card"}
PHONE_METHODS = {"mtn_momo", "airtel_money"}
_CONGO_PHONE = re.compile(r"^0?[4-6]\d{7}$")

METHOD_LABEL = {
    "mtn_momo": "MTN Mobile Money",
    "airtel_money": "Airtel Money",
    "card": "Carte bancaire",
    "invoice": "Facturation mensuelle",
}


def fee_for(specialist: Optional[Doctor]) -> int:
    fee = getattr(specialist, "consultation_fee", None) if specialist else None
    return int(fee) if fee and fee > 0 else DEFAULT_FEE_XAF


def normalize_phone(raw: Optional[str]) -> str:
    """Numéro congolais (ex. 06 123 45 67, +242 06 123 45 67) -> « +242 061234567 »."""
    phone = re.sub(r"[\s.()-]", "", raw or "")
    if phone.startswith("+242"):
        phone = phone[4:]
    elif phone.startswith("242") and len(phone) > 9:
        phone = phone[3:]
    if not _CONGO_PHONE.match(phone):
        raise HTTPException(status_code=422, detail="Numéro Mobile Money invalide (ex. 06 123 45 67).")
    local = phone if phone.startswith("0") else f"0{phone}"
    return f"+242 {local}"


def _new_reference() -> str:
    return f"MC-{datetime.now(timezone.utc):%y%m%d}-{secrets.token_hex(3).upper()}"


def _charge(payment: TeleconsultPayment) -> None:
    """Fournisseur de démonstration : les méthodes instantanées sont réglées immédiatement,
    la facturation mensuelle reste en attente."""
    if payment.method in INSTANT_METHODS:
        payment.status = "paid"
        payment.paid_at = datetime.now(timezone.utc)


def create_booking_payment(
    db: Session,
    appointment: Appointment,
    payer: Doctor,
    payee: Doctor,
    data: PaymentInput,
) -> TeleconsultPayment:
    """Crée (et encaisse si instantané) le paiement d'une réservation. Pas de commit."""
    phone = normalize_phone(data.phone) if data.method in PHONE_METHODS else None
    payment = TeleconsultPayment(
        appointment_id=appointment.id,
        payer_id=payer.id,
        payee_id=payee.id,
        amount=fee_for(payee),
        currency="XAF",
        method=data.method,
        payer_phone=phone,
        status="pending",
        reference=_new_reference(),
    )
    _charge(payment)
    db.add(payment)
    return payment


def pay_pending(db: Session, payment: TeleconsultPayment, data: PaymentInput) -> TeleconsultPayment:
    if payment.status != "pending":
        raise HTTPException(status_code=409, detail="Ce paiement n'est plus en attente.")
    if data.method == "invoice":
        raise HTTPException(status_code=422, detail="Choisissez un moyen de paiement immédiat.")
    payment.method = data.method
    payment.payer_phone = normalize_phone(data.phone) if data.method in PHONE_METHODS else None
    _charge(payment)
    db.commit()
    db.refresh(payment)
    return payment


def on_appointment_cancelled(db: Session, appointment_id: UUID) -> Optional[TeleconsultPayment]:
    """Demande refusée/annulée : remboursement si payée, annulation si en attente. Pas de commit."""
    payment = db.query(TeleconsultPayment).filter(TeleconsultPayment.appointment_id == appointment_id).first()
    if not payment:
        return None
    if payment.status == "paid":
        payment.status = "refunded"
        payment.refunded_at = datetime.now(timezone.utc)
    elif payment.status == "pending":
        payment.status = "cancelled"
    return payment


def payments_for_payer(db: Session, payer_id: UUID) -> List[TeleconsultPayment]:
    return (
        db.query(TeleconsultPayment)
        .filter(TeleconsultPayment.payer_id == payer_id)
        .order_by(TeleconsultPayment.created_at.desc())
        .limit(300)
        .all()
    )


def _month_key(value: datetime) -> str:
    return f"{value.year:04d}-{value.month:02d}"


def _previous_month(key: str) -> str:
    year, month = map(int, key.split("-"))
    return f"{year - 1:04d}-12" if month == 1 else f"{year:04d}-{month - 1:02d}"


def doctor_overview(db: Session, doctor: Doctor, status: Optional[str] = None) -> DoctorBillingOverview:
    rows = (
        db.query(TeleconsultPayment, Appointment, Doctor)
        .join(Appointment, Appointment.id == TeleconsultPayment.appointment_id)
        .join(Doctor, Doctor.id == TeleconsultPayment.payer_id)
        .filter(TeleconsultPayment.payee_id == doctor.id)
        .order_by(TeleconsultPayment.created_at.desc())
        .limit(500)
        .all()
    )

    now_key = _month_key(datetime.now(timezone.utc))
    last_key = _previous_month(now_key)
    months = [now_key]
    for _ in range(5):
        months.append(_previous_month(months[-1]))
    monthly = {key: {"paid": 0, "pending": 0} for key in months}

    total_paid = pending_amount = refunded_amount = paid_count = pending_count = 0
    items: List[DoctorPaymentRow] = []
    for payment, appointment, payer in rows:
        if payment.status == "paid":
            total_paid += payment.amount
            paid_count += 1
            key = _month_key(payment.paid_at or payment.created_at)
            if key in monthly:
                monthly[key]["paid"] += payment.amount
        elif payment.status == "pending":
            pending_amount += payment.amount
            pending_count += 1
            key = _month_key(payment.created_at)
            if key in monthly:
                monthly[key]["pending"] += payment.amount
        elif payment.status == "refunded":
            refunded_amount += payment.amount

        if status and status != "all" and payment.status != status:
            continue
        items.append(
            DoctorPaymentRow(
                id=payment.id,
                appointment_id=payment.appointment_id,
                facility=appointment.requesting_facility or payer.hospital or "Établissement",
                patient_name=appointment.patient_name,
                appointment_date=appointment.date,
                method=payment.method,
                amount=payment.amount,
                currency=payment.currency,
                status=payment.status,
                reference=payment.reference,
                created_at=payment.created_at,
                paid_at=payment.paid_at,
            )
        )

    return DoctorBillingOverview(
        total_paid=total_paid,
        pending_amount=pending_amount,
        refunded_amount=refunded_amount,
        this_month=monthly[now_key]["paid"],
        last_month=monthly[last_key]["paid"],
        paid_count=paid_count,
        pending_count=pending_count,
        consultation_fee=fee_for(doctor),
        monthly=[MonthlyAmount(month=key, **monthly[key]) for key in reversed(months)],
        items=items,
    )
