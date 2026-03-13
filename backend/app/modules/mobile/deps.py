"""
Mobile-specific dependencies: extract current patient from JWT.
"""

from typing import Optional
from uuid import UUID

from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import decode_token
from app.modules.patients.models import Patient

oauth2_patient = OAuth2PasswordBearer(tokenUrl="/api/v1/mobile/auth/login", auto_error=False)


async def get_current_patient(
    token: Optional[str] = Depends(oauth2_patient),
    db: Session = Depends(get_db),
) -> Patient:
    if token is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Non authentifié")

    payload = decode_token(token)
    if payload is None or payload.get("type") != "access":
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Token invalide ou expiré")

    user_id = payload.get("sub")
    if not user_id:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Token invalide")

    patient = db.query(Patient).filter(Patient.id == UUID(user_id)).first()
    if not patient:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Patient introuvable")
    if not patient.is_active:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Compte désactivé")

    return patient


async def get_optional_patient(
    token: Optional[str] = Depends(oauth2_patient),
    db: Session = Depends(get_db),
) -> Optional[Patient]:
    """Returns the patient if authenticated, None otherwise (for public endpoints)."""
    if token is None:
        return None
    try:
        payload = decode_token(token)
        if payload is None or payload.get("type") != "access":
            return None
        user_id = payload.get("sub")
        if not user_id:
            return None
        return db.query(Patient).filter(Patient.id == UUID(user_id)).first()
    except Exception:
        return None
