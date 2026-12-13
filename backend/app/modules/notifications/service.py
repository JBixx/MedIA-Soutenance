"""
Notification business logic.

`notify()` n'effectue pas de commit : l'appelant l'inclut dans sa propre transaction,
pour que la notification et l'action métier soient enregistrées ensemble.
"""

from typing import Optional, List
from uuid import UUID

from sqlalchemy.orm import Session

from app.modules.notifications.models import Notification
from app.modules.consultations.models import Appointment
from app.modules.doctors.models import Doctor


def _preference_key(notification_type: str) -> str:
    if notification_type.startswith("payment"):
        return "payments"
    if notification_type == "message":
        return "messages"
    return "requests"


def notify(
    db: Session,
    *,
    recipient_id: UUID,
    type: str,
    title: str,
    body: Optional[str] = None,
    link: Optional[str] = None,
    appointment_id: Optional[UUID] = None,
) -> Optional[Notification]:
    """Crée la notification sauf si le destinataire a désactivé cette catégorie dans ses Paramètres."""
    recipient = db.query(Doctor).filter(Doctor.id == recipient_id).first()
    preferences = (getattr(recipient, "preferences", None) or {}) if recipient else {}
    if preferences.get(_preference_key(type), True) is False:
        return None
    notification = Notification(
        recipient_id=recipient_id,
        type=type,
        title=title[:200],
        body=body,
        link=link,
        appointment_id=appointment_id,
    )
    db.add(notification)
    return notification


def list_notifications(db: Session, recipient_id: UUID, unread_only: bool, limit: int) -> List[Notification]:
    q = db.query(Notification).filter(Notification.recipient_id == recipient_id)
    if unread_only:
        q = q.filter(Notification.is_read == False)  # noqa: E712
    return q.order_by(Notification.created_at.desc()).limit(limit).all()


def unread_count(db: Session, recipient_id: UUID) -> int:
    return (
        db.query(Notification)
        .filter(Notification.recipient_id == recipient_id, Notification.is_read == False)  # noqa: E712
        .count()
    )


def mark_read(db: Session, recipient_id: UUID, notification_id: UUID) -> Optional[Notification]:
    notification = (
        db.query(Notification)
        .filter(Notification.id == notification_id, Notification.recipient_id == recipient_id)
        .first()
    )
    if notification and not notification.is_read:
        notification.is_read = True
        db.commit()
        db.refresh(notification)
    return notification


def mark_all_read(db: Session, recipient_id: UUID) -> int:
    updated = (
        db.query(Notification)
        .filter(Notification.recipient_id == recipient_id, Notification.is_read == False)  # noqa: E712
        .update({Notification.is_read: True}, synchronize_session=False)
    )
    db.commit()
    return updated


# ── Événements métier ──

def _slot_label(appointment: Appointment) -> str:
    try:
        day = appointment.date.strftime("%d/%m/%Y")
    except AttributeError:
        day = str(appointment.date)
    return f"{day} · {appointment.start_time}–{appointment.end_time}"


_PRIORITY_LABEL = {"low": "faible", "medium": "modérée", "high": "élevée", "critical": "CRITIQUE"}


def notify_new_hospital_request(db: Session, appointment: Appointment) -> None:
    """Prévient le spécialiste qu'un établissement lui adresse une demande."""
    priority = _PRIORITY_LABEL.get(appointment.priority or "medium", appointment.priority)
    notify(
        db,
        recipient_id=appointment.doctor_id,
        type="request_new",
        title=f"Nouvelle demande de {appointment.requesting_facility or 'un établissement'}",
        body=f"{appointment.patient_name or 'Patient'} · urgence {priority} · {_slot_label(appointment)}",
        link=f"/requests?focus={appointment.id}",
        appointment_id=appointment.id,
    )


def notify_request_status_change(
    db: Session,
    appointment: Appointment,
    previous_status: str,
    previous_slot: tuple,
    specialist_name: str,
) -> None:
    """Prévient l'établissement demandeur d'une acceptation, d'un refus ou d'une reprogrammation."""
    if not appointment.requesting_doctor_id:
        return
    link = f"/hospital/requests?focus={appointment.id}"
    patient = appointment.patient_name or "votre patient"

    if appointment.status != previous_status:
        if appointment.status == "confirmed":
            notify(
                db,
                recipient_id=appointment.requesting_doctor_id,
                type="request_accepted",
                title=f"{specialist_name} a accepté la demande",
                body=f"Téléconsultation pour {patient} confirmée · {_slot_label(appointment)}",
                link=link,
                appointment_id=appointment.id,
            )
            return
        if appointment.status == "cancelled":
            notify(
                db,
                recipient_id=appointment.requesting_doctor_id,
                type="request_refused",
                title=f"{specialist_name} a décliné la demande",
                body=f"La demande pour {patient} n'a pas pu être prise en charge.",
                link=link,
                appointment_id=appointment.id,
            )
            return

    current_slot = (appointment.date, appointment.start_time, appointment.end_time)
    if current_slot != previous_slot and appointment.status != "cancelled":
        notify(
            db,
            recipient_id=appointment.requesting_doctor_id,
            type="request_rescheduled",
            title=f"{specialist_name} a reprogrammé la téléconsultation",
            body=f"{patient} · nouveau créneau {_slot_label(appointment)}",
            link=link,
            appointment_id=appointment.id,
        )
