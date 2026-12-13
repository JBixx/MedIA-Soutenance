"""
Messaging API routes.
"""

import os
import uuid
from datetime import datetime
from typing import List, Optional
from uuid import UUID

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.database import get_db
from app.core.deps import get_current_user
from app.modules.doctors.models import Doctor
from app.modules.messaging.models import Message
from app.modules.messaging.schemas import (
    ContactResponse,
    ConversationCreate,
    ConversationResponse,
    MessageCreate,
    MessageResponse,
    UnreadMessagesResponse,
)
from app.modules.messaging.service import (
    add_message,
    can_contact,
    conversation_summary,
    get_or_create_conversation,
    get_user_conversation,
    list_contacts,
    list_conversations,
    list_messages,
    mark_conversation_read,
    to_contact,
    to_message,
    total_unread,
)

router = APIRouter(prefix="/messages", tags=["Messagerie"])

ALLOWED_ATTACHMENTS = {
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".webp": "image/webp",
    ".gif": "image/gif",
    ".pdf": "application/pdf",
    ".doc": "application/msword",
    ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
}
_CHUNK = 1024 * 256


def _conversation_or_404(db: Session, user: Doctor, conversation_id: UUID):
    conversation = get_user_conversation(db, user, conversation_id)
    if not conversation:
        raise HTTPException(status_code=404, detail="Conversation introuvable")
    return conversation


@router.get("/contacts", response_model=List[ContactResponse])
def get_contacts(
    current_user: Doctor = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return [to_contact(d) for d in list_contacts(db, current_user)]


@router.get("/conversations", response_model=List[ConversationResponse])
def get_conversations(
    current_user: Doctor = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return list_conversations(db, current_user)


@router.post("/conversations", response_model=ConversationResponse)
def open_conversation(
    data: ConversationCreate,
    current_user: Doctor = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    other = db.query(Doctor).filter(Doctor.id == data.contact_id).first()
    if not other or not can_contact(db, current_user, other):
        raise HTTPException(status_code=403, detail="Vous ne pouvez pas contacter ce compte.")
    conversation = get_or_create_conversation(db, current_user, other)
    return conversation_summary(db, current_user, conversation)


@router.get("/conversations/{conversation_id}/messages", response_model=List[MessageResponse])
def get_messages(
    conversation_id: UUID,
    after: Optional[datetime] = None,
    limit: int = Query(100, ge=1, le=200),
    current_user: Doctor = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    conversation = _conversation_or_404(db, current_user, conversation_id)
    return [to_message(m) for m in list_messages(db, conversation, after, limit)]


@router.post("/conversations/{conversation_id}/messages", response_model=MessageResponse, status_code=201)
def send_message(
    conversation_id: UUID,
    data: MessageCreate,
    current_user: Doctor = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    conversation = _conversation_or_404(db, current_user, conversation_id)
    if not data.body.strip():
        raise HTTPException(status_code=422, detail="Le message est vide.")
    return to_message(add_message(db, conversation, current_user, data.body))


@router.post("/conversations/{conversation_id}/attachments", response_model=MessageResponse, status_code=201)
def send_attachment(
    conversation_id: UUID,
    file: UploadFile = File(...),
    body: Optional[str] = Form(None),
    current_user: Doctor = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    conversation = _conversation_or_404(db, current_user, conversation_id)
    if body and len(body) > 4000:
        raise HTTPException(status_code=422, detail="Le message est trop long.")

    original_name = os.path.basename(file.filename or "piece-jointe")
    ext = os.path.splitext(original_name)[1].lower()
    if ext not in ALLOWED_ATTACHMENTS:
        raise HTTPException(status_code=415, detail="Format non autorisé (images, PDF ou Word uniquement).")

    max_bytes = settings.MAX_FILE_SIZE_MB * 1024 * 1024
    target_dir = os.path.join(settings.PRIVATE_UPLOAD_DIR, "messages", str(conversation.id))
    os.makedirs(target_dir, exist_ok=True)
    target_path = os.path.join(target_dir, f"{uuid.uuid4().hex}{ext}")

    size = 0
    try:
        with open(target_path, "wb") as out:
            while chunk := file.file.read(_CHUNK):
                size += len(chunk)
                if size > max_bytes:
                    raise HTTPException(
                        status_code=413,
                        detail=f"Le fichier dépasse la limite de {settings.MAX_FILE_SIZE_MB} Mo.",
                    )
                out.write(chunk)
    except HTTPException:
        os.remove(target_path)
        raise
    if size == 0:
        os.remove(target_path)
        raise HTTPException(status_code=400, detail="Le fichier est vide.")

    message = add_message(
        db,
        conversation,
        current_user,
        body,
        attachment={
            "path": target_path,
            "name": original_name[:255],
            "mime": ALLOWED_ATTACHMENTS[ext],
            "size": size,
        },
    )
    return to_message(message)


@router.get("/attachments/{message_id}")
def download_attachment(
    message_id: UUID,
    current_user: Doctor = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    message = db.query(Message).filter(Message.id == message_id).first()
    if not message or not message.attachment_path:
        raise HTTPException(status_code=404, detail="Pièce jointe introuvable")
    _conversation_or_404(db, current_user, message.conversation_id)

    root = os.path.realpath(settings.PRIVATE_UPLOAD_DIR)
    path = os.path.realpath(message.attachment_path)
    if not path.startswith(root + os.sep) or not os.path.isfile(path):
        raise HTTPException(status_code=404, detail="Pièce jointe introuvable")
    return FileResponse(
        path,
        media_type=message.attachment_mime or "application/octet-stream",
        filename=message.attachment_name or os.path.basename(path),
    )


@router.post("/conversations/{conversation_id}/read", response_model=UnreadMessagesResponse)
def read_conversation(
    conversation_id: UUID,
    current_user: Doctor = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    conversation = _conversation_or_404(db, current_user, conversation_id)
    mark_conversation_read(db, current_user, conversation)
    return UnreadMessagesResponse(unread_count=total_unread(db, current_user))


@router.get("/unread-count", response_model=UnreadMessagesResponse)
def get_unread_messages(
    current_user: Doctor = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return UnreadMessagesResponse(unread_count=total_unread(db, current_user))
