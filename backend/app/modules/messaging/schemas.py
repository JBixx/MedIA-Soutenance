from typing import Optional
from uuid import UUID
from datetime import datetime

from pydantic import BaseModel, Field


class ContactResponse(BaseModel):
    id: UUID
    name: str
    role: str  # hospital | specialist
    subtitle: Optional[str] = None
    avatar: Optional[str] = None


class AttachmentInfo(BaseModel):
    name: str
    mime: Optional[str] = None
    size: Optional[int] = None


class MessageResponse(BaseModel):
    id: UUID
    conversation_id: UUID
    sender_id: UUID
    body: Optional[str] = None
    attachment: Optional[AttachmentInfo] = None
    prescription_id: Optional[UUID] = None
    created_at: datetime
    read_at: Optional[datetime] = None


class LastMessagePreview(BaseModel):
    body: Optional[str] = None
    has_attachment: bool = False
    sender_id: UUID
    created_at: datetime


class ConversationResponse(BaseModel):
    id: UUID
    contact: ContactResponse
    last_message: Optional[LastMessagePreview] = None
    unread_count: int = 0
    last_message_at: Optional[datetime] = None


class ConversationCreate(BaseModel):
    contact_id: UUID


class MessageCreate(BaseModel):
    body: str = Field(min_length=1, max_length=4000)


class UnreadMessagesResponse(BaseModel):
    unread_count: int
