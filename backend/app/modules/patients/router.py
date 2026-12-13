"""
Patient API routes.
"""

from typing import Optional
from uuid import UUID

from fastapi import APIRouter, Depends, Query, HTTPException
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import get_current_user
from app.modules.doctors.models import Doctor
from app.modules.patients.schemas import (
    PatientCreate,
    PatientUpdate,
    PatientResponse,
    PatientListResponse,
)
from app.modules.patients.service import (
    get_patient_by_id,
    list_patients_for_doctor,
    count_patients_for_doctor,
    create_patient,
    update_patient,
    delete_patient,
)

router = APIRouter(prefix="/patients", tags=["Patients"])


@router.get("", response_model=PatientListResponse)
@router.get("/", response_model=PatientListResponse, include_in_schema=False)
def get_patients(
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    status: Optional[str] = None,
    search: Optional[str] = None,
    current_user: Doctor = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    skip = (page - 1) * per_page
    patients = list_patients_for_doctor(db, current_user.id, skip, per_page, status, search)
    total = count_patients_for_doctor(db, current_user.id, status)
    return PatientListResponse(
        patients=[PatientResponse.model_validate(p) for p in patients],
        total=total,
        page=page,
        per_page=per_page,
    )


@router.post("", response_model=PatientResponse, status_code=201)
@router.post("/", response_model=PatientResponse, status_code=201, include_in_schema=False)
def add_patient(
    data: PatientCreate,
    current_user: Doctor = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return create_patient(db, current_user.id, data)


@router.get("/{patient_id}", response_model=PatientResponse)
def get_patient(
    patient_id: UUID,
    current_user: Doctor = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    patient = get_patient_by_id(db, patient_id)
    if not patient:
        raise HTTPException(status_code=404, detail="Patient introuvable")
    if patient.doctor_id != current_user.id:
        raise HTTPException(status_code=403, detail="Accès non autorisé")
    return patient


@router.put("/{patient_id}", response_model=PatientResponse)
def edit_patient(
    patient_id: UUID,
    data: PatientUpdate,
    current_user: Doctor = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    patient = get_patient_by_id(db, patient_id)
    if not patient:
        raise HTTPException(status_code=404, detail="Patient introuvable")
    if patient.doctor_id != current_user.id:
        raise HTTPException(status_code=403, detail="Accès non autorisé")
    return update_patient(db, patient, data)


@router.delete("/{patient_id}", status_code=204)
def remove_patient(
    patient_id: UUID,
    current_user: Doctor = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    patient = get_patient_by_id(db, patient_id)
    if not patient:
        raise HTTPException(status_code=404, detail="Patient introuvable")
    if patient.doctor_id != current_user.id:
        raise HTTPException(status_code=403, detail="Accès non autorisé")
    delete_patient(db, patient)
