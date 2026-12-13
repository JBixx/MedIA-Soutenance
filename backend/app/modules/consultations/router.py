"""
Consultation & Appointment API routes.
"""

from typing import Optional
from uuid import UUID

from fastapi import APIRouter, Depends, Query, HTTPException
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import get_current_user
from app.modules.doctors.models import Doctor
from app.modules.consultations.schemas import (
    ConsultationCreate,
    ConsultationUpdate,
    ConsultationResponse,
    ConsultationListResponse,
    AppointmentCreate,
    AppointmentUpdate,
    AppointmentResponse,
)
from app.modules.consultations.service import (
    create_consultation,
    get_consultation,
    list_consultations,
    update_consultation,
    create_appointment,
    get_appointment,
    list_appointments,
    update_appointment,
    delete_appointment,
    start_consultation_session,
    complete_consultation_session,
    conflict_message,
    find_conflict,
)
from app.modules.billing.service import on_appointment_cancelled
from app.modules.notifications.service import notify_request_status_change

router = APIRouter(tags=["Consultations & Rendez-vous"])


# ── Consultations ──

@router.get("/consultations", response_model=ConsultationListResponse)
def get_consultations(
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    status: Optional[str] = None,
    type: Optional[str] = None,
    search: Optional[str] = None,
    date_from: Optional[str] = None,
    date_to: Optional[str] = None,
    current_user: Doctor = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    skip = (page - 1) * per_page
    results, total = list_consultations(
        db, current_user.id, skip, per_page, status, type, search, date_from, date_to
    )
    return ConsultationListResponse(
        consultations=[ConsultationResponse.model_validate(c) for c in results],
        total=total,
        page=page,
        per_page=per_page,
    )


@router.post("/consultations", response_model=ConsultationResponse, status_code=201)
def add_consultation(
    data: ConsultationCreate,
    current_user: Doctor = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return create_consultation(
        db, current_user.id, data.patient_id,
        data.model_dump(exclude={"patient_id"}),
    )


@router.get("/consultations/{consultation_id}", response_model=ConsultationResponse)
def get_consultation_detail(
    consultation_id: UUID,
    current_user: Doctor = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    c = get_consultation(db, consultation_id)
    if not c or c.doctor_id != current_user.id:
        raise HTTPException(status_code=404, detail="Consultation introuvable")
    return c


@router.put("/consultations/{consultation_id}", response_model=ConsultationResponse)
def edit_consultation(
    consultation_id: UUID,
    data: ConsultationUpdate,
    current_user: Doctor = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    c = get_consultation(db, consultation_id)
    if not c or c.doctor_id != current_user.id:
        raise HTTPException(status_code=404, detail="Consultation introuvable")
    return update_consultation(db, c, data.model_dump(exclude_unset=True))


@router.patch("/consultations/{consultation_id}/start", response_model=ConsultationResponse)
def start_consultation(
    consultation_id: UUID,
    current_user: Doctor = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    c = get_consultation(db, consultation_id)
    if not c or c.doctor_id != current_user.id:
        raise HTTPException(status_code=404, detail="Consultation introuvable")
    if c.status in {"completed", "cancelled"}:
        raise HTTPException(status_code=400, detail="Cette consultation ne peut plus être démarrée")
    return start_consultation_session(db, c)


@router.patch("/consultations/{consultation_id}/complete", response_model=ConsultationResponse)
def complete_consultation(
    consultation_id: UUID,
    current_user: Doctor = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    c = get_consultation(db, consultation_id)
    if not c or c.doctor_id != current_user.id:
        raise HTTPException(status_code=404, detail="Consultation introuvable")
    if c.status == "cancelled":
        raise HTTPException(status_code=400, detail="Consultation annulée")
    return complete_consultation_session(db, c)


# ── Appointments ──

@router.get("/appointments", response_model=list[AppointmentResponse])
def get_appointments(
    date_from: Optional[str] = None,
    date_to: Optional[str] = None,
    current_user: Doctor = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    appointments = list_appointments(db, current_user.id, date_from, date_to)
    return [AppointmentResponse.model_validate(a) for a in appointments]


@router.post("/appointments", response_model=AppointmentResponse, status_code=201)
def add_appointment(
    data: AppointmentCreate,
    current_user: Doctor = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if data.type != "availability":
        conflict = find_conflict(db, current_user.id, data.date, data.start_time, data.end_time)
        if conflict:
            raise HTTPException(status_code=409, detail=conflict_message(conflict))
    # doctor_id est imposé par le token : on ignore toute valeur envoyée par le client.
    return create_appointment(db, current_user.id, data.model_dump(exclude={"doctor_id"}))


@router.get("/appointments/{appointment_id}", response_model=AppointmentResponse)
def get_appointment_detail(
    appointment_id: UUID,
    current_user: Doctor = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    a = get_appointment(db, appointment_id)
    if not a or a.doctor_id != current_user.id:
        raise HTTPException(status_code=404, detail="Rendez-vous introuvable")
    return a


@router.put("/appointments/{appointment_id}", response_model=AppointmentResponse)
def edit_appointment(
    appointment_id: UUID,
    data: AppointmentUpdate,
    current_user: Doctor = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    a = get_appointment(db, appointment_id)
    if not a or a.doctor_id != current_user.id:
        raise HTTPException(status_code=404, detail="Rendez-vous introuvable")
    previous_status = a.status
    previous_slot = (a.date, a.start_time, a.end_time)
    changes = data.model_dump(exclude_unset=True)

    reschedule = any(key in changes for key in ("date", "start_time", "end_time"))
    if reschedule and changes.get("status", a.status) != "cancelled" and (changes.get("type") or a.type) != "availability":
        conflict = find_conflict(
            db,
            current_user.id,
            changes.get("date") or a.date,
            changes.get("start_time") or a.start_time,
            changes.get("end_time") or a.end_time,
            exclude_id=a.id,
        )
        if conflict:
            raise HTTPException(status_code=409, detail=conflict_message(conflict))

    updated = update_appointment(db, a, changes)
    if updated.status == "cancelled" and previous_status != "cancelled":
        on_appointment_cancelled(db, updated.id)
    if updated.requesting_doctor_id:
        specialist_name = f"Dr. {current_user.first_name} {current_user.last_name}".strip()
        notify_request_status_change(db, updated, previous_status, previous_slot, specialist_name)
    db.commit()
    db.refresh(updated)
    return updated


@router.delete("/appointments/{appointment_id}", status_code=204)
def remove_appointment(
    appointment_id: UUID,
    current_user: Doctor = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    a = get_appointment(db, appointment_id)
    if not a or a.doctor_id != current_user.id:
        raise HTTPException(status_code=404, detail="Rendez-vous introuvable")
    delete_appointment(db, a)
