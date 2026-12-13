"""
Contrat de collaboration : dernière étape de l'accueil d'un médecin validé.

Parcours : validation par l'admin (e-mail + mot de passe temporaire) → changement du mot de passe
→ le médecin télécharge son contrat pré-rempli, le signe et le dépose ici → l'administration
est prévenue par e-mail, consulte le document et l'approuve ou demande un nouveau dépôt.
"""

from __future__ import annotations

import html
import logging
import mimetypes
import os
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import Literal, Optional
from uuid import UUID

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from fastapi.responses import FileResponse
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.core.config import public_frontend_url, settings
from app.core.database import get_db
from app.core.deps import get_current_admin, get_current_user
from app.core.mailer import send_email
from app.modules.admin.models import Admin
from app.modules.doctors.models import Doctor

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/contracts", tags=["Contrat médecin"])

ALLOWED_EXTENSIONS = {".pdf", ".jpg", ".jpeg", ".png"}
CONTRACT_VERSION = "2026-10"


class ContractInfo(BaseModel):
    status: str
    version: str = CONTRACT_VERSION
    reference: str
    submitted_at: Optional[datetime] = None
    reviewed_at: Optional[datetime] = None
    note: Optional[str] = None
    file_name: Optional[str] = None
    doctor_name: str
    doctor_email: str
    specialty: Optional[str] = None
    city: Optional[str] = None
    phone: Optional[str] = None
    consultation_fee: Optional[int] = None


class ContractReview(BaseModel):
    decision: Literal["approved", "rejected"]
    note: Optional[str] = Field(default=None, max_length=1000)


def _reference(doctor: Doctor) -> str:
    return f"MC-CTR-{str(doctor.id).split('-')[0].upper()}"


def _info(doctor: Doctor) -> ContractInfo:
    return ContractInfo(
        status=doctor.contract_status or "approved",
        reference=_reference(doctor),
        submitted_at=doctor.contract_submitted_at,
        reviewed_at=doctor.contract_reviewed_at,
        note=doctor.contract_note,
        file_name=os.path.basename(doctor.contract_path) if doctor.contract_path else None,
        doctor_name=f"{doctor.first_name} {doctor.last_name}".strip(),
        doctor_email=doctor.email,
        specialty=doctor.specialty,
        city=doctor.city,
        phone=doctor.phone,
        consultation_fee=getattr(doctor, "consultation_fee", None),
    )


def _specialist(user: Doctor) -> Doctor:
    if (getattr(user, "account_role", None) or "specialist") == "hospital":
        raise HTTPException(status_code=403, detail="Réservé aux médecins spécialistes")
    return user


def _file_response(doctor: Doctor) -> FileResponse:
    if not doctor.contract_path:
        raise HTTPException(status_code=404, detail="Aucun contrat déposé")
    root = os.path.realpath(settings.PRIVATE_UPLOAD_DIR)
    path = os.path.realpath(doctor.contract_path)
    if not path.startswith(root + os.sep) or not os.path.isfile(path):
        raise HTTPException(status_code=404, detail="Fichier du contrat introuvable")
    ext = Path(path).suffix.lower()
    return FileResponse(
        path,
        media_type=mimetypes.types_map.get(ext, "application/octet-stream"),
        filename=f"contrat-{_reference(doctor)}{ext}",
    )


def _admin_recipients(db: Session) -> list[str]:
    emails = [a.email for a in db.query(Admin).filter(Admin.is_active.is_(True)).all() if a.email]
    if settings.CONTACT_INBOX:
        emails.append(settings.CONTACT_INBOX)
    return list(dict.fromkeys(emails))


def _notify_admins_submission(db: Session, doctor: Doctor) -> int:
    name = html.escape(f"Dr {doctor.first_name} {doctor.last_name}")
    link = f"{public_frontend_url()}/admin/users/{doctor.id}"
    subject = f"Contrat signé reçu — Dr {doctor.first_name} {doctor.last_name}"
    body = f"""
    <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;padding:20px;background:#f4f7fb;">
      <div style="background:#fff;border:1px solid #e5eaf2;border-radius:14px;overflow:hidden;">
        <div style="background:#1d4ed8;color:#fff;padding:18px 22px;">
          <h2 style="margin:0;font-size:18px;">Nouveau contrat à vérifier</h2>
        </div>
        <div style="padding:20px 22px;color:#1f2937;font-size:14px;line-height:1.6;">
          <p style="margin-top:0;"><strong>{name}</strong> ({html.escape(doctor.specialty or 'spécialité non renseignée')})
          vient de déposer son contrat de collaboration signé.</p>
          <p>Référence : <strong>{_reference(doctor)}</strong><br>E-mail : {html.escape(doctor.email)}</p>
          <p><a href="{link}" style="display:inline-block;background:#1d4ed8;color:#fff;text-decoration:none;
            padding:10px 16px;border-radius:8px;font-weight:600;">Ouvrir la fiche du médecin</a></p>
          <p style="font-size:12px;color:#6b7280;">Le document est disponible dans l'espace administrateur
          (téléchargement sécurisé) : il n'est pas joint à cet e-mail.</p>
        </div>
      </div>
    </div>"""
    text = (
        f"Nouveau contrat à vérifier : Dr {doctor.first_name} {doctor.last_name} ({doctor.email}).\n"
        f"Référence {_reference(doctor)}.\nFiche : {link}"
    )
    sent = 0
    for email in _admin_recipients(db):
        sent += int(send_email(to_email=email, subject=subject, html_body=body, text_body=text))
    return sent


def _notify_doctor_review(doctor: Doctor) -> bool:
    approved = doctor.contract_status == "approved"
    link = f"{public_frontend_url()}/{'dashboard' if approved else 'doctor/contrat'}"
    subject = "Votre contrat MedIA Care est validé" if approved else "Votre contrat MedIA Care doit être renvoyé"
    note = f"<p><strong>Commentaire de l'équipe :</strong> {html.escape(doctor.contract_note)}</p>" if doctor.contract_note else ""
    message = (
        "Votre contrat de collaboration a été vérifié et validé. Votre compte est entièrement actif."
        if approved
        else "Votre contrat n'a pas pu être validé. Merci de déposer une nouvelle version signée depuis votre espace."
    )
    body = f"""
    <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;padding:20px;background:#f4f7fb;">
      <div style="background:#fff;border:1px solid #e5eaf2;border-radius:14px;padding:22px;color:#1f2937;font-size:14px;line-height:1.6;">
        <h2 style="margin-top:0;font-size:18px;color:{'#15803d' if approved else '#b45309'};">{subject}</h2>
        <p>Bonjour Dr {html.escape(doctor.first_name)} {html.escape(doctor.last_name)},</p>
        <p>{message}</p>
        {note}
        <p><a href="{link}" style="display:inline-block;background:#1d4ed8;color:#fff;text-decoration:none;
          padding:10px 16px;border-radius:8px;font-weight:600;">Accéder à mon espace</a></p>
      </div>
    </div>"""
    text = f"{subject}\n{message}\n{('Commentaire : ' + doctor.contract_note) if doctor.contract_note else ''}\n{link}"
    return send_email(to_email=doctor.email, subject=subject, html_body=body, text_body=text)


# ------------------------------------------------------------------ médecin


@router.get("/me", response_model=ContractInfo)
def my_contract(current_user: Doctor = Depends(get_current_user)):
    return _info(_specialist(current_user))


@router.get("/me/file")
def my_contract_file(current_user: Doctor = Depends(get_current_user)):
    return _file_response(_specialist(current_user))


@router.post("/me", response_model=ContractInfo)
async def upload_my_contract(
    file: UploadFile = File(...),
    current_user: Doctor = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    doctor = _specialist(current_user)
    if doctor.contract_status == "approved" and doctor.contract_path:
        raise HTTPException(status_code=409, detail="Votre contrat est déjà validé.")

    ext = Path(os.path.basename(file.filename or "")).suffix.lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(status_code=400, detail="Format non supporté : déposez un PDF, JPG ou PNG.")
    max_bytes = settings.MAX_FILE_SIZE_MB * 1024 * 1024
    content = await file.read(max_bytes + 1)
    if not content:
        raise HTTPException(status_code=400, detail="Le fichier est vide.")
    if len(content) > max_bytes:
        raise HTTPException(status_code=413, detail=f"Le fichier dépasse {settings.MAX_FILE_SIZE_MB} Mo.")
    signatures = {".pdf": (b"%PDF",), ".png": (b"\x89PNG",), ".jpg": (b"\xff\xd8",), ".jpeg": (b"\xff\xd8",)}
    if not content.startswith(signatures[ext]):
        raise HTTPException(status_code=400, detail="Le contenu du fichier ne correspond pas à son extension.")

    target_dir = os.path.join(settings.PRIVATE_UPLOAD_DIR, "contracts", str(doctor.id))
    os.makedirs(target_dir, exist_ok=True)
    target = os.path.join(target_dir, f"contrat-{datetime.now(timezone.utc):%Y%m%d%H%M%S}-{uuid.uuid4().hex[:6]}{ext}")
    with open(target, "wb") as out:
        out.write(content)

    doctor.contract_path = target
    doctor.contract_status = "submitted"
    doctor.contract_submitted_at = datetime.now(timezone.utc)
    doctor.contract_reviewed_at = None
    doctor.contract_note = None
    db.commit()
    db.refresh(doctor)

    if not _notify_admins_submission(db, doctor):
        logger.warning("Contrat de %s reçu mais aucun e-mail d'alerte n'a pu être envoyé.", doctor.email)
    return _info(doctor)


# ------------------------------------------------------------------ administration


@router.get("/{doctor_id}", response_model=ContractInfo)
def admin_contract(doctor_id: UUID, admin: Admin = Depends(get_current_admin), db: Session = Depends(get_db)):
    _ = admin
    doctor = db.query(Doctor).filter(Doctor.id == doctor_id).first()
    if not doctor:
        raise HTTPException(status_code=404, detail="Médecin introuvable")
    return _info(doctor)


@router.get("/{doctor_id}/file")
def admin_contract_file(doctor_id: UUID, admin: Admin = Depends(get_current_admin), db: Session = Depends(get_db)):
    _ = admin
    doctor = db.query(Doctor).filter(Doctor.id == doctor_id).first()
    if not doctor:
        raise HTTPException(status_code=404, detail="Médecin introuvable")
    return _file_response(doctor)


@router.post("/{doctor_id}/review", response_model=ContractInfo)
def admin_review_contract(
    doctor_id: UUID,
    payload: ContractReview,
    admin: Admin = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    _ = admin
    doctor = db.query(Doctor).filter(Doctor.id == doctor_id).first()
    if not doctor:
        raise HTTPException(status_code=404, detail="Médecin introuvable")
    if not doctor.contract_path:
        raise HTTPException(status_code=400, detail="Aucun contrat déposé par ce médecin.")
    if payload.decision == "rejected" and not (payload.note or "").strip():
        raise HTTPException(status_code=400, detail="Indiquez au médecin ce qui doit être corrigé.")

    doctor.contract_status = payload.decision
    doctor.contract_note = (payload.note or "").strip() or None
    doctor.contract_reviewed_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(doctor)
    _notify_doctor_review(doctor)
    return _info(doctor)
