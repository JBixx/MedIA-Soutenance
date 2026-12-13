"""
Formulaire de contact public : enregistrement en base + e-mail vers la boîte de la plateforme.
"""

import html
import time
from collections import defaultdict, deque
from typing import Deque, Dict, Optional

from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.database import get_db
from app.core.mailer import send_email
from app.modules.contact.models import ContactMessage

router = APIRouter(prefix="/contact", tags=["Contact"])

# Anti-abus : au plus 5 messages par adresse IP sur 10 minutes (mémoire du processus).
_WINDOW_SECONDS = 600
_MAX_PER_WINDOW = 5
_recent: Dict[str, Deque[float]] = defaultdict(deque)


class ContactRequest(BaseModel):
    first_name: str = Field(min_length=1, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    email: EmailStr
    phone: Optional[str] = Field(default=None, max_length=30)
    subject: str = Field(min_length=2, max_length=200)
    message: str = Field(min_length=5, max_length=5000)


def _client_ip(request: Request) -> str:
    forwarded = request.headers.get("x-forwarded-for", "")
    return forwarded.split(",")[0].strip() or (request.client.host if request.client else "inconnu")


@router.post("", status_code=201)
def submit_contact(data: ContactRequest, request: Request, db: Session = Depends(get_db)):
    ip = _client_ip(request)
    now = time.monotonic()
    history = _recent[ip]
    while history and now - history[0] > _WINDOW_SECONDS:
        history.popleft()
    if len(history) >= _MAX_PER_WINDOW:
        raise HTTPException(status_code=429, detail="Trop de messages envoyés. Réessayez dans quelques minutes.")
    history.append(now)

    entry = ContactMessage(**{k: (v.strip() if isinstance(v, str) else v) for k, v in data.model_dump().items()})
    db.add(entry)
    db.commit()

    full_name = f"{data.first_name} {data.last_name or ''}".strip()
    send_email(
        to_email=settings.CONTACT_INBOX,
        subject=f"[Contact MedIA Care] {data.subject}",
        html_body=(
            f"<p><strong>{html.escape(full_name)}</strong> &lt;{html.escape(str(data.email))}&gt;"
            f"{' · ' + html.escape(data.phone) if data.phone else ''}</p>"
            f"<p>{html.escape(data.message).replace(chr(10), '<br>')}</p>"
        ),
        text_body=f"{full_name} <{data.email}>\n\n{data.message}",
    )
    return {"message": "Message bien reçu. Nous vous répondrons rapidement."}
