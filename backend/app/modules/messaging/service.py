"""
Messaging business logic.

Règles d'accès :
- un établissement peut écrire à tout spécialiste validé et actif ;
- un spécialiste peut écrire aux établissements qui lui ont adressé au moins une demande ;
- seuls les deux participants d'une conversation peuvent la lire.
"""

from datetime import datetime, timezone
from typing import Dict, List, Optional
from uuid import UUID

from sqlalchemy import and_, func, or_
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.modules.consultations.models import Appointment
from app.modules.doctors.models import Doctor
from app.modules.messaging.models import Conversation, Message
from app.modules.messaging.schemas import (
    AttachmentInfo,
    ContactResponse,
    ConversationResponse,
    LastMessagePreview,
    MessageResponse,
)


def account_role(user: Doctor) -> str:
    return getattr(user, "account_role", None) or "specialist"


def _ordered_pair(a: UUID, b: UUID) -> tuple:
    return (a, b) if str(a) < str(b) else (b, a)


def to_contact(user: Doctor) -> ContactResponse:
    role = account_role(user)
    if role == "hospital":
        name = user.hospital or f"{user.first_name} {user.last_name}".strip()
        subtitle = user.city or "Établissement"
    else:
        name = f"Dr. {user.first_name} {user.last_name}".strip()
        subtitle = user.specialty or "Spécialiste"
    return ContactResponse(id=user.id, name=name, role=role, subtitle=subtitle, avatar=user.avatar)


def to_message(message: Message) -> MessageResponse:
    attachment = None
    if message.attachment_path:
        attachment = AttachmentInfo(
            name=message.attachment_name or "piece-jointe",
            mime=message.attachment_mime,
            size=message.attachment_size,
        )
    return MessageResponse(
        id=message.id,
        conversation_id=message.conversation_id,
        sender_id=message.sender_id,
        body=message.body,
        attachment=attachment,
        prescription_id=message.prescription_id,
        created_at=message.created_at,
        read_at=message.read_at,
    )


def list_contacts(db: Session, user: Doctor) -> List[Doctor]:
    if account_role(user) == "hospital":
        return (
            db.query(Doctor)
            .filter(
                Doctor.is_active == True,  # noqa: E712
                Doctor.status == "validated",
                Doctor.account_role != "hospital",
            )
            .order_by(Doctor.last_name.asc())
            .limit(200)
            .all()
        )
    hospital_ids = (
        db.query(Appointment.requesting_doctor_id)
        .filter(Appointment.doctor_id == user.id, Appointment.requesting_doctor_id.isnot(None))
        .distinct()
    )
    return (
        db.query(Doctor)
        .filter(Doctor.id.in_(hospital_ids), Doctor.is_active == True)  # noqa: E712
        .order_by(Doctor.hospital.asc())
        .all()
    )


def can_contact(db: Session, user: Doctor, other: Doctor) -> bool:
    if other.id == user.id or not other.is_active:
        return False
    user_role, other_role = account_role(user), account_role(other)
    if user_role == other_role:
        return False
    if user_role == "hospital":
        return other.status == "validated"
    linked = (
        db.query(Appointment.id)
        .filter(Appointment.doctor_id == user.id, Appointment.requesting_doctor_id == other.id)
        .first()
    )
    return linked is not None


def find_conversation(db: Session, a: UUID, b: UUID) -> Optional[Conversation]:
    first, second = _ordered_pair(a, b)
    return (
        db.query(Conversation)
        .filter(Conversation.participant_a_id == first, Conversation.participant_b_id == second)
        .first()
    )


def get_or_create_conversation(db: Session, user: Doctor, other: Doctor) -> Conversation:
    existing = find_conversation(db, user.id, other.id)
    if existing:
        return existing
    first, second = _ordered_pair(user.id, other.id)
    conversation = Conversation(participant_a_id=first, participant_b_id=second)
    db.add(conversation)
    try:
        db.commit()
    except IntegrityError:
        # Deux ouvertures simultanées : l'autre requête a créé la conversation entre-temps.
        db.rollback()
        existing = find_conversation(db, user.id, other.id)
        if existing:
            return existing
        raise
    db.refresh(conversation)
    return conversation


def get_user_conversation(db: Session, user: Doctor, conversation_id: UUID) -> Optional[Conversation]:
    conversation = db.query(Conversation).filter(Conversation.id == conversation_id).first()
    if not conversation or not conversation.has_participant(user.id):
        return None
    return conversation


def _unread_by_conversation(db: Session, user_id: UUID, conversation_ids: List[UUID]) -> Dict[UUID, int]:
    if not conversation_ids:
        return {}
    rows = (
        db.query(Message.conversation_id, func.count(Message.id))
        .filter(
            Message.conversation_id.in_(conversation_ids),
            Message.sender_id != user_id,
            Message.read_at.is_(None),
        )
        .group_by(Message.conversation_id)
        .all()
    )
    return {conversation_id: count for conversation_id, count in rows}


def list_conversations(db: Session, user: Doctor) -> List[ConversationResponse]:
    conversations = (
        db.query(Conversation)
        .filter(or_(Conversation.participant_a_id == user.id, Conversation.participant_b_id == user.id))
        .order_by(Conversation.last_message_at.desc().nullslast(), Conversation.created_at.desc())
        .limit(200)
        .all()
    )
    if not conversations:
        return []

    ids = [c.id for c in conversations]
    other_ids = {c.other_participant_id(user.id) for c in conversations}
    others = {d.id: d for d in db.query(Doctor).filter(Doctor.id.in_(other_ids)).all()}
    unread = _unread_by_conversation(db, user.id, ids)

    # Dernier message de chaque conversation (une seule requête).
    latest_sub = (
        db.query(Message.conversation_id, func.max(Message.created_at).label("max_created"))
        .filter(Message.conversation_id.in_(ids))
        .group_by(Message.conversation_id)
        .subquery()
    )
    latest_rows = (
        db.query(Message)
        .join(
            latest_sub,
            and_(
                Message.conversation_id == latest_sub.c.conversation_id,
                Message.created_at == latest_sub.c.max_created,
            ),
        )
        .all()
    )
    latest = {m.conversation_id: m for m in latest_rows}

    result: List[ConversationResponse] = []
    for conversation in conversations:
        other = others.get(conversation.other_participant_id(user.id))
        if not other:
            continue
        last = latest.get(conversation.id)
        result.append(
            ConversationResponse(
                id=conversation.id,
                contact=to_contact(other),
                last_message=LastMessagePreview(
                    body=last.body,
                    has_attachment=bool(last.attachment_path),
                    sender_id=last.sender_id,
                    created_at=last.created_at,
                )
                if last
                else None,
                unread_count=unread.get(conversation.id, 0),
                last_message_at=conversation.last_message_at,
            )
        )
    return result


def conversation_summary(db: Session, user: Doctor, conversation: Conversation) -> ConversationResponse:
    other = db.query(Doctor).filter(Doctor.id == conversation.other_participant_id(user.id)).first()
    unread = _unread_by_conversation(db, user.id, [conversation.id])
    return ConversationResponse(
        id=conversation.id,
        contact=to_contact(other),
        unread_count=unread.get(conversation.id, 0),
        last_message_at=conversation.last_message_at,
    )


def list_messages(
    db: Session,
    conversation: Conversation,
    after: Optional[datetime],
    limit: int,
) -> List[Message]:
    q = db.query(Message).filter(Message.conversation_id == conversation.id)
    if after:
        q = q.filter(Message.created_at > after)
        return q.order_by(Message.created_at.asc()).limit(limit).all()
    # Sans curseur : les `limit` derniers messages, renvoyés dans l'ordre chronologique.
    rows = q.order_by(Message.created_at.desc()).limit(limit).all()
    return list(reversed(rows))


def add_message(
    db: Session,
    conversation: Conversation,
    sender: Doctor,
    body: Optional[str],
    attachment: Optional[dict] = None,
    prescription_id=None,
    commit: bool = True,
) -> Message:
    now = datetime.now(timezone.utc)
    message = Message(
        conversation_id=conversation.id,
        sender_id=sender.id,
        body=(body or "").strip() or None,
        prescription_id=prescription_id,
        created_at=now,
    )
    if attachment:
        message.attachment_path = attachment["path"]
        message.attachment_name = attachment["name"]
        message.attachment_mime = attachment["mime"]
        message.attachment_size = attachment["size"]
    conversation.last_message_at = now
    db.add(message)
    if commit:
        db.commit()
        db.refresh(message)
    return message


def mark_conversation_read(db: Session, user: Doctor, conversation: Conversation) -> int:
    updated = (
        db.query(Message)
        .filter(
            Message.conversation_id == conversation.id,
            Message.sender_id != user.id,
            Message.read_at.is_(None),
        )
        .update({Message.read_at: datetime.now(timezone.utc)}, synchronize_session=False)
    )
    db.commit()
    return updated


def total_unread(db: Session, user: Doctor) -> int:
    conversation_ids = (
        db.query(Conversation.id)
        .filter(or_(Conversation.participant_a_id == user.id, Conversation.participant_b_id == user.id))
    )
    return (
        db.query(func.count(Message.id))
        .filter(
            Message.conversation_id.in_(conversation_ids),
            Message.sender_id != user.id,
            Message.read_at.is_(None),
        )
        .scalar()
        or 0
    )
