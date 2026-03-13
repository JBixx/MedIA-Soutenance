"""
Auth API routes: login, register, refresh, me.
"""

from fastapi import APIRouter, Depends, UploadFile, File, Form
from sqlalchemy.orm import Session
from typing import Optional

from app.core.database import get_db
from app.core.deps import get_current_admin, get_current_user
from app.modules.admin.models import Admin
from app.modules.doctors.models import Doctor
from app.modules.auth.schemas import (
    ChangePasswordRequest,
    LoginRequest,
    DoctorRegisterRequest,
    TokenResponse,
    RefreshTokenRequest,
    DoctorPublicProfile,
)
from app.modules.admin.schemas import AdminPublicProfile
from app.modules.auth.service import (
    register_doctor,
    authenticate_doctor,
    authenticate_admin,
    generate_admin_tokens,
    generate_tokens,
    refresh_access_token,
    change_doctor_password,
)

router = APIRouter(prefix="/auth", tags=["Authentification"])


@router.post("/register", response_model=DoctorPublicProfile, status_code=201)
def register(data: DoctorRegisterRequest, db: Session = Depends(get_db)):
    doctor = register_doctor(db, data)
    return doctor


@router.post("/register/upload-documents/{doctor_id}")
async def upload_documents(
    doctor_id: str,
    cv: Optional[UploadFile] = File(None),
    motivation_letter: Optional[UploadFile] = File(None),
    diploma: Optional[UploadFile] = File(None),
    license_doc: Optional[UploadFile] = File(None),
    db: Session = Depends(get_db),
):
    from uuid import UUID
    import os
    import uuid
    from pathlib import Path
    from app.core.config import settings

    doctor = db.query(Doctor).filter(Doctor.id == UUID(doctor_id)).first()
    if not doctor:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Médecin introuvable")

    upload_dir = os.path.join(settings.UPLOAD_DIR, "doctors", doctor_id)
    os.makedirs(upload_dir, exist_ok=True)

    allowed_extensions = {".pdf", ".jpg", ".jpeg", ".png"}

    async def save_file(upload: Optional[UploadFile], field: str) -> Optional[str]:
        if upload is None:
            return None
        filename = os.path.basename(upload.filename or "")
        ext = Path(filename).suffix.lower()
        if ext not in allowed_extensions:
            from fastapi import HTTPException
            raise HTTPException(status_code=400, detail=f"Format non supporté pour {field}")

        content = await upload.read()
        max_bytes = settings.MAX_FILE_SIZE_MB * 1024 * 1024
        if len(content) > max_bytes:
            from fastapi import HTTPException
            raise HTTPException(
                status_code=413,
                detail=f"Le fichier {field} dépasse la limite de {settings.MAX_FILE_SIZE_MB} Mo",
            )

        safe_name = f"{field}_{uuid.uuid4().hex}{ext}"
        path = os.path.join(upload_dir, safe_name)
        with open(path, "wb") as f:
            f.write(content)
        return path

    doctor.cv_path = await save_file(cv, "cv") or doctor.cv_path
    doctor.motivation_letter_path = await save_file(motivation_letter, "motivation") or doctor.motivation_letter_path
    doctor.diploma_path = await save_file(diploma, "diploma") or doctor.diploma_path
    doctor.license_doc_path = await save_file(license_doc, "license") or doctor.license_doc_path

    db.commit()
    db.refresh(doctor)

    return {"message": "Documents téléchargés avec succès", "doctor_id": str(doctor.id)}


@router.post("/login", response_model=TokenResponse)
def login(data: LoginRequest, db: Session = Depends(get_db)):
    doctor = authenticate_doctor(db, data)
    return generate_tokens(doctor)


@router.post("/admin/login", response_model=TokenResponse)
def admin_login(data: LoginRequest, db: Session = Depends(get_db)):
    admin = authenticate_admin(db, data)
    return generate_admin_tokens(admin)


@router.post("/refresh", response_model=TokenResponse)
def refresh_token(data: RefreshTokenRequest, db: Session = Depends(get_db)):
    return refresh_access_token(db, data.refresh_token)


@router.get("/me", response_model=DoctorPublicProfile)
def get_me(current_user: Doctor = Depends(get_current_user)):
    return current_user


@router.get("/admin/me", response_model=AdminPublicProfile)
def get_admin_me(current_admin: Admin = Depends(get_current_admin)):
    return current_admin


@router.post("/change-password")
def doctor_change_password(
    payload: ChangePasswordRequest,
    current_user: Doctor = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    change_doctor_password(
        db,
        current_user,
        current_password=payload.current_password,
        new_password=payload.new_password,
    )
    return {"message": "Mot de passe mis à jour avec succès"}
