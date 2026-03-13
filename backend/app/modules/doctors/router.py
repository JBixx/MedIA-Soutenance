"""
Doctor API routes.
"""

from typing import Optional
from uuid import UUID

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import get_current_user
from app.modules.doctors.models import Doctor
from app.modules.doctors.schemas import DoctorUpdate, DoctorResponse, DoctorListResponse
from app.modules.doctors.service import get_doctor_by_id, list_doctors, update_doctor

router = APIRouter(prefix="/doctors", tags=["Médecins"])


@router.get("/", response_model=DoctorListResponse)
def get_doctors(
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    specialty: Optional[str] = None,
    city: Optional[str] = None,
    search: Optional[str] = None,
    status_filter: Optional[str] = Query(None, alias="status"),
    db: Session = Depends(get_db),
):
    skip = (page - 1) * per_page
    doctors, total = list_doctors(db, skip, per_page, specialty, city, search, status_filter)
    return DoctorListResponse(
        doctors=[DoctorResponse.model_validate(d) for d in doctors],
        total=total,
        page=page,
        per_page=per_page,
    )


@router.get("/me", response_model=DoctorResponse)
def get_my_profile(current_user: Doctor = Depends(get_current_user)):
    return current_user


@router.put("/me", response_model=DoctorResponse)
def update_my_profile(
    data: DoctorUpdate,
    current_user: Doctor = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return update_doctor(db, current_user, data)


@router.get("/{doctor_id}", response_model=DoctorResponse)
def get_doctor(doctor_id: UUID, db: Session = Depends(get_db)):
    from fastapi import HTTPException
    doctor = get_doctor_by_id(db, doctor_id)
    if not doctor:
        raise HTTPException(status_code=404, detail="Médecin introuvable")
    return doctor
