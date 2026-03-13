"""
Auth business logic: register, login, token refresh.
"""

import secrets
import string

from sqlalchemy.orm import Session
from fastapi import HTTPException, status

from app.core.config import settings
from app.core.mailer import send_email
from app.core.security import hash_password, verify_password, create_access_token, create_refresh_token, decode_token
from app.modules.admin.models import Admin
from app.modules.doctors.models import Doctor
from app.modules.auth.schemas import DoctorRegisterRequest, LoginRequest


def register_doctor(db: Session, data: DoctorRegisterRequest) -> Doctor:
    existing = db.query(Doctor).filter(Doctor.email == data.email).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Un compte avec cet email existe déjà",
        )

    doctor = Doctor(
        email=data.email,
        hashed_password=hash_password(data.password),
        first_name=data.first_name,
        last_name=data.last_name,
        phone=data.phone,
        gender=data.gender,
        city=data.city,
        specialty=data.specialty,
        license_number=data.license_number,
        experience_years=data.experience_years or 0,
        hospital=data.hospital,
        bio=data.bio,
        consultation_fee=data.consultation_fee,
        languages=data.languages,
        available_days=data.available_days,
        start_time=data.start_time,
        end_time=data.end_time,
        accepts_emergency=data.accepts_emergency,
        consultation_types=data.consultation_types,
        status="pending",
    )
    db.add(doctor)
    db.commit()
    db.refresh(doctor)
    _send_registration_received_email(doctor)
    return doctor


def authenticate_doctor(db: Session, data: LoginRequest) -> Doctor:
    doctor = db.query(Doctor).filter(Doctor.email == data.email).first()
    if not doctor or not verify_password(data.password, doctor.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Email ou mot de passe incorrect",
        )
    if not doctor.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Compte désactivé",
        )
    if doctor.status != "validated":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Compte en attente de validation par l'administration",
        )
    return doctor


def generate_tokens(doctor: Doctor) -> dict:
    extra = {
        "role": "doctor",
        "status": doctor.status,
        "must_change_password": bool(doctor.must_change_password),
    }
    access = create_access_token(subject=str(doctor.id), extra=extra)
    refresh = create_refresh_token(subject=str(doctor.id))
    return {"access_token": access, "refresh_token": refresh, "token_type": "bearer"}


def bootstrap_default_admin(db: Session) -> Admin:
    existing = db.query(Admin).filter(Admin.email == settings.ADMIN_DEFAULT_EMAIL).first()
    if existing:
        return existing

    admin = Admin(
        email=settings.ADMIN_DEFAULT_EMAIL,
        hashed_password=hash_password(settings.ADMIN_DEFAULT_PASSWORD),
        first_name=settings.ADMIN_DEFAULT_FIRST_NAME,
        last_name=settings.ADMIN_DEFAULT_LAST_NAME,
        is_active=True,
    )
    db.add(admin)
    db.commit()
    db.refresh(admin)
    return admin


def authenticate_admin(db: Session, data: LoginRequest) -> Admin:
    bootstrap_default_admin(db)
    admin = db.query(Admin).filter(Admin.email == data.email).first()
    if not admin or not verify_password(data.password, admin.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Email ou mot de passe administrateur incorrect",
        )
    if not admin.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Compte administrateur désactivé",
        )
    return admin


def generate_admin_tokens(admin: Admin) -> dict:
    extra = {"role": "admin"}
    access = create_access_token(subject=str(admin.id), extra=extra)
    refresh = create_refresh_token(subject=str(admin.id))
    return {"access_token": access, "refresh_token": refresh, "token_type": "bearer"}


def refresh_access_token(db: Session, refresh_token: str) -> dict:
    payload = decode_token(refresh_token)
    if payload is None or payload.get("type") != "refresh":
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Refresh token invalide")

    doctor_id = payload.get("sub")
    doctor = db.query(Doctor).filter(Doctor.id == doctor_id).first()
    if not doctor or not doctor.is_active:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Utilisateur introuvable")

    return generate_tokens(doctor)


def change_doctor_password(
    db: Session,
    doctor: Doctor,
    *,
    current_password: str,
    new_password: str,
) -> Doctor:
    if not verify_password(current_password, doctor.hashed_password):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Mot de passe actuel incorrect")
    if len(new_password) < 8:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Le nouveau mot de passe doit contenir au moins 8 caractères",
        )
    if current_password == new_password:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Le nouveau mot de passe doit être différent de l'actuel",
        )

    doctor.hashed_password = hash_password(new_password)
    doctor.must_change_password = False
    db.commit()
    db.refresh(doctor)
    return doctor


def generate_temporary_password(length: int = 12) -> str:
    alphabet = string.ascii_letters + string.digits + "!@#$%&*"
    return "".join(secrets.choice(alphabet) for _ in range(length))


def send_doctor_approval_email_with_temporary_password(doctor: Doctor, temporary_password: str) -> None:
    login_url = f"{settings.FRONTEND_URL}/login"
    subject = "Candidature approuvée - Bienvenue sur MedIA Care"
    html = f"""
    <div style="font-family:Arial,sans-serif;max-width:640px;margin:auto;padding:20px;background:#f4f8fb;">
      <div style="background:#ffffff;border-radius:14px;border:1px solid #e9eef5;overflow:hidden;">
        <div style="background:linear-gradient(135deg,#2B8C7E,#1E9E8E);padding:22px;color:#fff;">
          <h2 style="margin:0 0 6px 0;">Bienvenue Dr. {doctor.first_name} {doctor.last_name}</h2>
          <p style="margin:0;opacity:0.9;">Votre candidature MedIA Care a été approuvée.</p>
        </div>
        <div style="padding:20px;color:#1f2a37;">
          <p style="margin-top:0;">Félicitations, votre compte professionnel est maintenant actif.</p>
          <p>Vous pouvez vous connecter avec les identifiants suivants :</p>
          <div style="background:#f7fbfa;border:1px solid #d8eee9;border-radius:10px;padding:12px;">
            <p style="margin:0 0 6px 0;"><strong>Email :</strong> {doctor.email}</p>
            <p style="margin:0;"><strong>Mot de passe temporaire :</strong> {temporary_password}</p>
          </div>
          <p>Pour des raisons de sécurité, ce mot de passe devra être changé lors de votre première connexion.</p>
          <p style="margin-top:18px;">
            <a href="{login_url}" style="display:inline-block;background:#2B8C7E;color:#fff;text-decoration:none;padding:10px 16px;border-radius:8px;font-weight:600;">
              Accéder à mon espace médecin
            </a>
          </p>
          <p style="font-size:12px;color:#6b7280;margin-top:18px;">
            Si vous n'êtes pas à l'origine de cette inscription, contactez immédiatement notre support.
          </p>
        </div>
      </div>
    </div>
    """
    text = (
        f"Bonjour Dr. {doctor.first_name} {doctor.last_name},\n"
        "Votre candidature MedIA Care est approuvée.\n"
        f"Email: {doctor.email}\n"
        f"Mot de passe temporaire: {temporary_password}\n"
        "Vous devrez modifier ce mot de passe à la première connexion.\n"
        f"Connexion: {login_url}"
    )
    send_email(to_email=doctor.email, subject=subject, html_body=html, text_body=text)


def _send_registration_received_email(doctor: Doctor) -> None:
    subject = "Confirmation d'inscription MedIA Care"
    html = f"""
    <h2>Bonjour Dr. {doctor.first_name} {doctor.last_name}</h2>
    <p>Votre inscription a bien été reçue.</p>
    <p>Votre dossier est en cours d'analyse par l'administration.</p>
    <p>Vous recevrez un email dès que votre compte sera validé.</p>
    """
    text = (
        f"Bonjour Dr. {doctor.first_name} {doctor.last_name},\n"
        "Votre inscription a bien été reçue et sera validée par l'administration."
    )
    send_email(to_email=doctor.email, subject=subject, html_body=html, text_body=text)
