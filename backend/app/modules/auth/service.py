"""
Auth business logic: register, login, token refresh.
"""

import secrets
import string

from sqlalchemy.orm import Session
from fastapi import HTTPException, status

from app.core.config import settings, public_frontend_url
from app.core.mailer import send_email
from app.core.security import (
    hash_password,
    verify_password,
    create_access_token,
    create_refresh_token,
    create_password_reset_token,
    decode_token,
)
from app.modules.admin.models import Admin
from app.modules.doctors.models import Doctor
from app.modules.auth.schemas import DoctorRegisterRequest, LoginRequest


def _is_incomplete_pending_doctor(doctor: Doctor) -> bool:
    role = getattr(doctor, "account_role", None) or "specialist"
    return (
        doctor.status == "pending"
        and role == "specialist"
        and (not doctor.cv_path or not doctor.diploma_path)
    )


def register_doctor(db: Session, data: DoctorRegisterRequest) -> Doctor:
    existing = db.query(Doctor).filter(Doctor.email == data.email).first()
    if existing:
        if not _is_incomplete_pending_doctor(existing):
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Un compte avec cet email existe déjà",
            )
        existing.hashed_password = hash_password(data.password)
        existing.first_name = data.first_name
        existing.last_name = data.last_name
        existing.phone = data.phone
        existing.gender = data.gender
        existing.city = data.city
        existing.specialty = data.specialty
        existing.license_number = data.license_number
        existing.experience_years = data.experience_years or 0
        existing.hospital = data.hospital
        existing.bio = data.bio
        existing.consultation_fee = data.consultation_fee
        existing.languages = data.languages
        existing.available_days = data.available_days
        existing.start_time = data.start_time
        existing.end_time = data.end_time
        existing.accepts_emergency = data.accepts_emergency
        existing.consultation_types = data.consultation_types
        db.commit()
        db.refresh(existing)
        return existing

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
    account_role = getattr(doctor, "account_role", None) or "specialist"
    extra = {
        "role": "doctor",
        "account_role": account_role,
        "status": doctor.status,
        "must_change_password": bool(doctor.must_change_password),
        "tv": int(doctor.token_version or 0),
    }
    access = create_access_token(subject=str(doctor.id), extra=extra)
    refresh = create_refresh_token(subject=str(doctor.id), extra={"tv": int(doctor.token_version or 0)})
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
    refresh = create_refresh_token(subject=str(admin.id), extra={"role": "admin"})
    return {"access_token": access, "refresh_token": refresh, "token_type": "bearer"}


def resolve_login_session(db: Session, data: LoginRequest) -> dict:
    """Authenticate from email/password only; surface comes from DB role."""
    bootstrap_default_admin(db)
    doctor = db.query(Doctor).filter(Doctor.email == data.email).first()
    if doctor:
        if not verify_password(data.password, doctor.hashed_password):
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
        tokens = generate_tokens(doctor)
        account_role = getattr(doctor, "account_role", None) or "specialist"
        surface = "hospital" if account_role == "hospital" else "doctor"
        return {**tokens, "surface": surface, "account_role": account_role}

    admin = db.query(Admin).filter(Admin.email == data.email).first()
    if admin:
        if not verify_password(data.password, admin.hashed_password):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Email ou mot de passe incorrect",
            )
        if not admin.is_active:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Compte administrateur désactivé",
            )
        tokens = generate_admin_tokens(admin)
        return {**tokens, "surface": "admin", "account_role": "admin"}

    raise HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Email ou mot de passe incorrect",
    )


def refresh_access_token(db: Session, refresh_token: str) -> dict:
    """Délivre une nouvelle paire de jetons (rotation) à partir d'un refresh token valide."""
    payload = decode_token(refresh_token)
    if payload is None or payload.get("type") != "refresh" or not payload.get("sub"):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Refresh token invalide")

    subject = payload["sub"]
    if payload.get("role") == "admin":
        admin = db.query(Admin).filter(Admin.id == subject).first()
        if not admin or not admin.is_active:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Utilisateur introuvable")
        return generate_admin_tokens(admin)

    doctor = db.query(Doctor).filter(Doctor.id == subject).first()
    if not doctor or not doctor.is_active:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Utilisateur introuvable")
    if int(payload.get("tv", 0)) != int(doctor.token_version or 0):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Session révoquée")

    return generate_tokens(doctor)


def revoke_all_sessions(db: Session, doctor: Doctor) -> dict:
    """Invalide tous les jetons existants et renvoie une nouvelle session pour l'appareil courant."""
    doctor.token_version = int(doctor.token_version or 0) + 1
    db.commit()
    db.refresh(doctor)
    return generate_tokens(doctor)


def change_doctor_password(
    db: Session,
    doctor: Doctor,
    *,
    current_password: str,
    new_password: str,
) -> Doctor:
    if not verify_password(current_password, doctor.hashed_password):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Mot de passe actuel incorrect")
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


def send_doctor_approval_email_with_temporary_password(doctor: Doctor, temporary_password: str) -> bool:
    login_url = f"{public_frontend_url()}/login"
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
          <p><strong>Étape suivante :</strong> après ce changement, téléchargez votre contrat de collaboration,
          signez-le puis déposez-le dans votre espace. L'équipe MedIA Care le vérifiera sous 48 h.</p>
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
        "Vous devrez modifier ce mot de passe à la première connexion, puis déposer votre contrat signé.\n"
        f"Connexion: {login_url}"
    )
    return send_email(to_email=doctor.email, subject=subject, html_body=html, text_body=text)


def request_password_reset(db: Session, email: str) -> None:
    doctor = db.query(Doctor).filter(Doctor.email == email).first()
    admin = None if doctor else db.query(Admin).filter(Admin.email == email).first()
    if not doctor and not admin:
        return

    token = create_password_reset_token(email)
    reset_url = f"{public_frontend_url()}/reset-password?token={token}"
    first_name = doctor.first_name if doctor else admin.first_name
    subject = "Réinitialisation de votre mot de passe MedIA Care"
    html = f"""
    <div style="font-family:Arial,sans-serif;max-width:640px;margin:auto;padding:20px;background:#f4f8fb;">
      <div style="background:#ffffff;border-radius:14px;border:1px solid #e9eef5;overflow:hidden;">
        <div style="background:linear-gradient(135deg,#0c3c7c,#1a5bb5);padding:22px;color:#fff;">
          <h2 style="margin:0 0 6px 0;">MedIA Care</h2>
          <p style="margin:0;opacity:0.9;">Réinitialisation du mot de passe</p>
        </div>
        <div style="padding:20px;color:#1f2a37;">
          <p style="margin-top:0;">Bonjour {first_name},</p>
          <p>Nous avons reçu une demande de réinitialisation de mot de passe pour votre compte.</p>
          <p style="margin-top:18px;">
            <a href="{reset_url}" style="display:inline-block;background:#0c3c7c;color:#fff;text-decoration:none;padding:12px 18px;border-radius:8px;font-weight:600;">
              Choisir un nouveau mot de passe
            </a>
          </p>
          <p style="font-size:12px;color:#6b7280;margin-top:18px;">
            Ce lien expire dans 60 minutes. Si vous n'êtes pas à l'origine de cette demande, ignorez cet email.
          </p>
        </div>
      </div>
    </div>
    """
    text = (
        f"Bonjour {first_name},\n"
        "Réinitialisez votre mot de passe MedIA Care via ce lien (valable 60 minutes) :\n"
        f"{reset_url}\n"
    )
    sent = send_email(to_email=email, subject=subject, html_body=html, text_body=text)
    if not sent:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="L'envoi de l'email a échoué. Vérifiez la configuration SMTP.",
        )


def reset_password_with_token(db: Session, token: str, new_password: str, confirm_password: str) -> None:
    if new_password != confirm_password:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Les mots de passe ne correspondent pas")
    if len(new_password) < 8:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Le mot de passe doit contenir au moins 8 caractères")

    payload = decode_token(token)
    if not payload or payload.get("type") != "password_reset":
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Lien de réinitialisation invalide ou expiré")

    email = payload.get("sub")
    if not email:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Lien de réinitialisation invalide")

    hashed = hash_password(new_password)
    doctor = db.query(Doctor).filter(Doctor.email == email).first()
    if doctor:
        doctor.hashed_password = hashed
        doctor.must_change_password = False
        db.commit()
        return

    admin = db.query(Admin).filter(Admin.email == email).first()
    if admin:
        admin.hashed_password = hashed
        db.commit()
        return

    raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Compte introuvable")


def notify_registration_received(doctor: Doctor) -> None:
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
