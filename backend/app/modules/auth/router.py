"""
Auth API routes: login, register, refresh, me.
"""

from fastapi import APIRouter, Depends, UploadFile, File, HTTPException, Request
from sqlalchemy.orm import Session
from typing import Optional

from app.core.database import get_db
from app.core.deps import get_current_admin, get_current_user
from app.modules.admin.models import Admin
from app.modules.doctors.models import Doctor
from app.modules.auth.schemas import (
    ChangePasswordRequest,
    ForgotPasswordRequest,
    ResetPasswordRequest,
    LoginRequest,
    DoctorRegisterRequest,
    TokenResponse,
    SessionLoginResponse,
    RefreshTokenRequest,
    DoctorPublicProfile,
)
from app.modules.admin.schemas import AdminPublicProfile
from app.core.rate_limit import check_login_allowed, client_ip, record_login_failure, record_login_success
from app.modules.auth.service import (
    register_doctor,
    authenticate_doctor,
    authenticate_admin,
    generate_admin_tokens,
    generate_tokens,
    resolve_login_session,
    refresh_access_token,
    change_doctor_password,
    notify_registration_received,
    request_password_reset,
    reset_password_with_token,
    revoke_all_sessions,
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
        raise HTTPException(status_code=404, detail="Médecin introuvable")

    allowed_extensions = {".pdf", ".jpg", ".jpeg", ".png"}
    max_bytes = settings.MAX_FILE_SIZE_MB * 1024 * 1024
    incoming = {
        "cv": cv,
        "motivation": motivation_letter,
        "diploma": diploma,
        "license": license_doc,
    }

    if cv is None or diploma is None:
        raise HTTPException(
            status_code=400,
            detail="Le CV et le diplôme sont obligatoires. Aucun compte n'est finalisé sans ces pièces.",
        )

    validated: dict[str, tuple[bytes, str]] = {}
    for field, upload in incoming.items():
        if upload is None:
            continue
        filename = os.path.basename(upload.filename or "")
        ext = Path(filename).suffix.lower()
        if ext not in allowed_extensions:
            raise HTTPException(
                status_code=400,
                detail=f"Format non supporté pour {field}. Utilisez PDF, JPG ou PNG uniquement.",
            )
        content = await upload.read()
        if not content:
            raise HTTPException(status_code=400, detail=f"Le fichier {field} est vide.")
        if len(content) > max_bytes:
            raise HTTPException(
                status_code=413,
                detail=f"Le fichier {field} dépasse la limite de {settings.MAX_FILE_SIZE_MB} Mo",
            )
        validated[field] = (content, ext)

    upload_dir = os.path.join(settings.UPLOAD_DIR, "doctors", doctor_id)
    os.makedirs(upload_dir, exist_ok=True)

    def persist(field: str, attr: str) -> None:
        packed = validated.get(field)
        if not packed:
            return
        content, ext = packed
        safe_name = f"{field}_{uuid.uuid4().hex}{ext}"
        path = os.path.join(upload_dir, safe_name)
        with open(path, "wb") as f:
            f.write(content)
        setattr(doctor, attr, path)

    persist("cv", "cv_path")
    persist("motivation", "motivation_letter_path")
    persist("diploma", "diploma_path")
    persist("license", "license_doc_path")

    db.commit()
    db.refresh(doctor)
    notify_registration_received(doctor)

    return {"message": "Documents téléchargés avec succès", "doctor_id": str(doctor.id)}


def _throttled(request: Request, email: str, attempt):
    """Exécute une tentative de connexion en appliquant la limitation anti-force brute."""
    ip = client_ip(request)
    check_login_allowed(email, ip)
    try:
        result = attempt()
    except HTTPException as exc:
        if exc.status_code == 401:
            record_login_failure(email, ip)
        raise
    record_login_success(email)
    return result


@router.post("/login", response_model=TokenResponse)
def login(data: LoginRequest, request: Request, db: Session = Depends(get_db)):
    return _throttled(request, data.email, lambda: generate_tokens(authenticate_doctor(db, data)))


@router.post("/session", response_model=SessionLoginResponse)
def login_session(data: LoginRequest, request: Request, db: Session = Depends(get_db)):
    """Connexion unifiée : le rôle (médecin / hôpital / admin) est lu en base."""
    return _throttled(request, data.email, lambda: resolve_login_session(db, data))


@router.post("/admin/login", response_model=TokenResponse)
def admin_login(data: LoginRequest, request: Request, db: Session = Depends(get_db)):
    return _throttled(request, data.email, lambda: generate_admin_tokens(authenticate_admin(db, data)))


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
    # Les autres appareils sont déconnectés ; celui-ci reçoit une nouvelle session.
    tokens = revoke_all_sessions(db, current_user)
    return {"message": "Mot de passe mis à jour avec succès", **tokens}


@router.post("/logout-all", response_model=TokenResponse)
def logout_all_devices(
    current_user: Doctor = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Déconnecte tous les appareils, sauf l'appareil courant qui reçoit de nouveaux jetons."""
    return revoke_all_sessions(db, current_user)


@router.post("/forgot-password")
def forgot_password(payload: ForgotPasswordRequest, db: Session = Depends(get_db)):
    request_password_reset(db, payload.email)
    return {"message": "Si un compte existe, un email de réinitialisation a été envoyé."}


@router.post("/reset-password")
def reset_password(payload: ResetPasswordRequest, db: Session = Depends(get_db)):
    reset_password_with_token(
        db,
        token=payload.token,
        new_password=payload.new_password,
        confirm_password=payload.confirm_password,
    )
    return {"message": "Mot de passe réinitialisé avec succès"}
