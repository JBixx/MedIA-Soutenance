"""
Emergency API routes (v1 télé-urgence).

Soft-deprecated in MedIA Care v2: kept for legacy mobile/emergency-web demos.
Priority is now integrated into hospital teleconsult booking (`/hospital/*`).
"""

from typing import Optional, List
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import get_current_user
from app.modules.doctors.models import Doctor
from app.modules.emergency.models import EmergencyAlert


class EmergencyAlertCreate(BaseModel):
    patient_name: str
    patient_phone: Optional[str] = None
    description: str
    severity: str = "medium"
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    address: Optional[str] = None


class EmergencyAlertResponse(BaseModel):
    id: UUID
    patient_name: str
    patient_phone: Optional[str] = None
    description: str
    severity: str
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    address: Optional[str] = None
    status: str
    assigned_doctor_id: Optional[UUID] = None
    created_at: str

    class Config:
        from_attributes = True


router = APIRouter(prefix="/emergency", tags=["Urgences"])


@router.post("/alerts", response_model=EmergencyAlertResponse, status_code=201)
def create_alert(data: EmergencyAlertCreate, db: Session = Depends(get_db)):
    alert = EmergencyAlert(**data.model_dump())
    db.add(alert)
    db.commit()
    db.refresh(alert)
    return alert


@router.get("/alerts", response_model=List[EmergencyAlertResponse])
def list_alerts(
    status: Optional[str] = None,
    db: Session = Depends(get_db),
):
    query = db.query(EmergencyAlert).order_by(EmergencyAlert.created_at.desc())
    if status:
        query = query.filter(EmergencyAlert.status == status)
    return query.limit(50).all()


@router.put("/alerts/{alert_id}/assign")
def assign_alert(
    alert_id: UUID,
    doctor_id: Optional[UUID] = None,
    current_user: Doctor = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    alert = db.query(EmergencyAlert).filter(EmergencyAlert.id == alert_id).first()
    if not alert:
        raise HTTPException(status_code=404, detail="Alerte introuvable")
    alert.assigned_doctor_id = doctor_id or current_user.id
    alert.status = "assigned"
    db.commit()
    return {"message": "Alerte assignée"}


@router.put("/alerts/{alert_id}/resolve")
def resolve_alert(
    alert_id: UUID,
    current_user: Doctor = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    from datetime import datetime, timezone
    alert = db.query(EmergencyAlert).filter(EmergencyAlert.id == alert_id).first()
    if not alert:
        raise HTTPException(status_code=404, detail="Alerte introuvable")
    if alert.assigned_doctor_id and alert.assigned_doctor_id != current_user.id:
        raise HTTPException(status_code=403, detail="Vous n'êtes pas autorisé à clôturer cette alerte")
    alert.status = "resolved"
    alert.resolved_at = datetime.now(timezone.utc)
    db.commit()
    return {"message": "Alerte résolue"}
