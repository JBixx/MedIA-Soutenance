"""
Doctor API routes.
"""

import os
import uuid
from typing import Optional
from uuid import UUID

from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.database import get_db
from app.core.deps import get_current_user
from app.modules.doctors.models import Doctor
from app.modules.doctors.schemas import (
    DoctorListResponse,
    DoctorResponse,
    PublicDoctorResponse,
    DoctorSelfUpdate,
    NotificationPreferences,
)
from app.modules.doctors.service import get_doctor_by_id, list_doctors

router = APIRouter(prefix="/doctors", tags=["Médecins"])


@router.get("", response_model=DoctorListResponse)
@router.get("/", response_model=DoctorListResponse, include_in_schema=False)
def get_doctors(
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    specialty: Optional[str] = None,
    city: Optional[str] = None,
    search: Optional[str] = None,
    db: Session = Depends(get_db),
):
    """Annuaire public : uniquement les spécialistes validés et actifs, champs publics seulement."""
    skip = (page - 1) * per_page
    doctors, total = list_doctors(db, skip, per_page, specialty, city, search, "validated", public_only=True)
    return DoctorListResponse(
        doctors=[PublicDoctorResponse.model_validate(d) for d in doctors],
        total=total,
        page=page,
        per_page=per_page,
    )


@router.get("/me", response_model=DoctorResponse)
def get_my_profile(current_user: Doctor = Depends(get_current_user)):
    return current_user


@router.put("/me", response_model=DoctorResponse)
def update_my_profile(
    data: DoctorSelfUpdate,
    current_user: Doctor = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    changes = data.model_dump(exclude_unset=True)
    is_hospital = (getattr(current_user, "account_role", None) or "specialist") == "hospital"
    if "hospital" in changes and not is_hospital:
        changes.pop("hospital")  # l'affiliation d'un spécialiste relève de l'administration
    start = changes.get("start_time", current_user.start_time)
    end = changes.get("end_time", current_user.end_time)
    if start and end and end <= start:
        raise HTTPException(status_code=422, detail="L'heure de fin doit être après l'heure de début.")
    for field, value in changes.items():
        setattr(current_user, field, value.strip() if isinstance(value, str) else value)
    db.commit()
    db.refresh(current_user)
    return current_user


AVATAR_TYPES = {".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp"}
AVATAR_MAX_BYTES = 2 * 1024 * 1024


@router.post("/me/avatar", response_model=DoctorResponse)
def upload_my_avatar(
    file: UploadFile = File(...),
    current_user: Doctor = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    ext = os.path.splitext(file.filename or "")[1].lower()
    if ext not in AVATAR_TYPES:
        raise HTTPException(status_code=415, detail="Image PNG, JPEG ou WebP uniquement.")
    content = file.file.read(AVATAR_MAX_BYTES + 1)
    if not content:
        raise HTTPException(status_code=400, detail="Le fichier est vide.")
    if len(content) > AVATAR_MAX_BYTES:
        raise HTTPException(status_code=413, detail="L'image dépasse 2 Mo.")
    # Vérification de la signature : un fichier renommé en .png n'est pas accepté.
    signatures = (b"\x89PNG", b"\xff\xd8\xff", b"RIFF")
    if not content.startswith(signatures):
        raise HTTPException(status_code=415, detail="Le fichier n'est pas une image valide.")

    folder = os.path.join(settings.UPLOAD_DIR, "avatars")
    os.makedirs(folder, exist_ok=True)
    for old in os.listdir(folder):
        if old.startswith(f"{current_user.id}_"):
            try:
                os.remove(os.path.join(folder, old))
            except OSError:
                pass
    name = f"{current_user.id}_{uuid.uuid4().hex[:8]}{ext}"
    with open(os.path.join(folder, name), "wb") as out:
        out.write(content)
    current_user.avatar = f"/uploads/avatars/{name}"
    db.commit()
    db.refresh(current_user)
    return current_user


@router.get("/me/preferences", response_model=NotificationPreferences)
def get_my_preferences(current_user: Doctor = Depends(get_current_user)):
    return NotificationPreferences(**(current_user.preferences or {}))


@router.put("/me/preferences", response_model=NotificationPreferences)
def update_my_preferences(
    data: NotificationPreferences,
    current_user: Doctor = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    current_user.preferences = data.model_dump()
    db.commit()
    return data


@router.get("/{doctor_id}", response_model=PublicDoctorResponse)
def get_doctor(doctor_id: UUID, db: Session = Depends(get_db)):
    doctor = get_doctor_by_id(db, doctor_id)
    is_public = (
        doctor is not None
        and doctor.is_active
        and doctor.status == "validated"
        and (getattr(doctor, "account_role", None) or "specialist") != "hospital"
    )
    if not is_public:
        raise HTTPException(status_code=404, detail="Médecin introuvable")
    return doctor
