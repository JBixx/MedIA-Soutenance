"""
Notification API routes (spécialistes et établissements).
"""

from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import get_current_user
from app.modules.doctors.models import Doctor
from app.modules.notifications.schemas import (
    NotificationListResponse,
    NotificationResponse,
    UnreadCountResponse,
)
from app.modules.notifications.service import (
    list_notifications,
    mark_all_read,
    mark_read,
    unread_count,
)

router = APIRouter(prefix="/notifications", tags=["Notifications"])


@router.get("", response_model=NotificationListResponse)
def get_notifications(
    unread_only: bool = False,
    limit: int = Query(30, ge=1, le=100),
    current_user: Doctor = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    items = list_notifications(db, current_user.id, unread_only, limit)
    return NotificationListResponse(items=items, unread_count=unread_count(db, current_user.id))


@router.get("/unread-count", response_model=UnreadCountResponse)
def get_unread_count(
    current_user: Doctor = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return UnreadCountResponse(unread_count=unread_count(db, current_user.id))


@router.patch("/{notification_id}/read", response_model=NotificationResponse)
def read_notification(
    notification_id: UUID,
    current_user: Doctor = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    notification = mark_read(db, current_user.id, notification_id)
    if not notification:
        raise HTTPException(status_code=404, detail="Notification introuvable")
    return notification


@router.post("/read-all", response_model=UnreadCountResponse)
def read_all_notifications(
    current_user: Doctor = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    mark_all_read(db, current_user.id)
    return UnreadCountResponse(unread_count=0)
