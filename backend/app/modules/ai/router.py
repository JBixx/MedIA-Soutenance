"""
Routes IA : pré-analyse d'un cas, analyse d'une demande, assistant du tableau de bord.
"""

from __future__ import annotations

import re
import unicodedata
from datetime import datetime, timedelta, timezone
from typing import List
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import JSONResponse
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import get_current_user
from app.modules.ai.provider import predict, prediagnosis_text, probe_upstream, provider_name, warm_up_async
from app.modules.ai.schemas import AssistantReply, AssistantRequest, ClinicalCase, Prediction, VitalSigns
from app.modules.billing.models import TeleconsultPayment
from app.modules.consultations.models import Appointment
from app.modules.doctors.models import Doctor
from app.modules.patients.models import Patient

router = APIRouter(prefix="/ai", tags=["IA (pré-analyse)"])

PRIORITY_RANK = {"critical": 0, "high": 1, "medium": 2, "low": 3}
PRIORITY_LABEL = {"critical": "critique", "high": "élevée", "medium": "modérée", "low": "faible"}


def _role(user: Doctor) -> str:
    return getattr(user, "account_role", None) or "specialist"


def _age(patient: Patient | None) -> int | None:
    if not patient or not patient.date_of_birth:
        return None
    born = patient.date_of_birth.date()
    today = datetime.now(timezone.utc).date()
    return today.year - born.year - ((today.month, today.day) < (born.month, born.day))


def _join(value) -> str | None:
    if not value:
        return None
    return ", ".join(str(v) for v in value) if isinstance(value, list) else str(value)


def case_from_appointment(db: Session, appointment: Appointment) -> ClinicalCase:
    patient = db.query(Patient).filter(Patient.id == appointment.patient_id).first() if appointment.patient_id else None
    vitals = VitalSigns(**(patient.vital_signs or {})) if patient and isinstance(patient.vital_signs, dict) else None
    specialty = None
    match = re.search(r"→\s*(.+?)\s*\[", appointment.title or "")
    if match:
        specialty = match.group(1)
    return ClinicalCase(
        symptoms=(appointment.notes or "")[:4000],
        specialty=specialty,
        priority=appointment.priority,
        age=_age(patient),
        gender=patient.gender if patient else None,
        allergies=_join(patient.allergies) if patient else None,
        chronic_conditions=_join(patient.chronic_conditions) if patient else None,
        current_medications=_join(patient.current_medications) if patient else None,
        vitals=vitals,
        exams=appointment.exams_notes,
    )


def analyse_appointment(db: Session, appointment: Appointment) -> Prediction:
    """Calcule et enregistre la pré-analyse d'une demande (pas de commit)."""
    prediction = predict(case_from_appointment(db, appointment))
    appointment.ai_prediction = prediction.model_dump()
    appointment.ai_prediagnosis = prediagnosis_text(prediction)
    return prediction


def _accessible_appointment(db: Session, user: Doctor, appointment_id: UUID) -> Appointment:
    appointment = db.query(Appointment).filter(Appointment.id == appointment_id).first()
    if not appointment or user.id not in (appointment.doctor_id, appointment.requesting_doctor_id):
        raise HTTPException(status_code=404, detail="Demande introuvable")
    return appointment


@router.get("/health")
def ai_health():
    """
    Sonde publique pour la supervision (OpenClaw, Uptime Kuma…) : 200 si le moteur répond,
    503 si l'API de modèle est injoignable (l'application bascule alors sur la simulation).
    """
    result = probe_upstream()
    result["fallback_active"] = result["status"] != "ok"
    result["checked_at"] = datetime.now(timezone.utc).isoformat()
    return JSONResponse(result, status_code=200 if result["status"] == "ok" else 503)


@router.get("/status")
def ai_status(current_user: Doctor = Depends(get_current_user)):
    provider = provider_name()
    return {"provider": provider, "simulated": provider == "simulation"}


@router.post("/warmup", status_code=202)
def ai_warmup(current_user: Doctor = Depends(get_current_user)):
    """Réveille l'API du modèle en arrière-plan (appelé à l'ouverture du formulaire de demande)."""
    return {"provider": provider_name(), "started": warm_up_async()}


@router.post("/predict", response_model=Prediction)
def predict_case(case: ClinicalCase, current_user: Doctor = Depends(get_current_user)):
    """Pré-analyse d'un cas saisi (ex. récapitulatif avant l'envoi d'une demande)."""
    return predict(case)


@router.get("/appointments/{appointment_id}/analysis", response_model=Prediction)
def appointment_analysis(
    appointment_id: UUID,
    current_user: Doctor = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    appointment = _accessible_appointment(db, current_user, appointment_id)
    if appointment.ai_prediction:
        try:
            stored = Prediction.model_validate(appointment.ai_prediction)
            # Une analyse faite par la simulation (API momentanément indisponible) est refaite
            # dès que le modèle est branché ; sinon on renvoie l'analyse enregistrée.
            if not (stored.simulated and provider_name() != "simulation"):
                return stored
        except ValueError:
            pass
    prediction = analyse_appointment(db, appointment)
    db.commit()
    return prediction


@router.post("/appointments/{appointment_id}/analysis", response_model=Prediction)
def reanalyse_appointment(
    appointment_id: UUID,
    current_user: Doctor = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Relance l'analyse (ex. après mise à jour du dossier patient)."""
    appointment = _accessible_appointment(db, current_user, appointment_id)
    prediction = analyse_appointment(db, appointment)
    db.commit()
    return prediction


# ── Assistant ──

_INTERACTIONS = {
    frozenset({"warfarine", "aspirine"}): "risque hémorragique majoré",
    frozenset({"metformine", "iode"}): "risque d'acidose lactique (produit de contraste iodé)",
    frozenset({"ibuprofene", "ramipril"}): "baisse de l'effet antihypertenseur et risque rénal",
    frozenset({"amoxicilline", "methotrexate"}): "toxicité du méthotrexate augmentée",
    frozenset({"tramadol", "sertraline"}): "risque de syndrome sérotoninergique",
    frozenset({"artemether", "quinine"}): "allongement du QT (association à éviter)",
}


def _norm(text: str) -> str:
    text = unicodedata.normalize("NFD", text.lower())
    return "".join(c for c in text if unicodedata.category(c) != "Mn")


def _today_bounds() -> tuple[datetime, datetime]:
    now = datetime.now(timezone.utc)
    start = now.replace(hour=0, minute=0, second=0, microsecond=0) - timedelta(hours=1)
    return start, start + timedelta(days=1, hours=1)


def _pending_requests(db: Session, user: Doctor) -> List[Appointment]:
    column = Appointment.requesting_doctor_id if _role(user) == "hospital" else Appointment.doctor_id
    rows = (
        db.query(Appointment)
        .filter(column == user.id, Appointment.requesting_facility.isnot(None), Appointment.status.in_(["scheduled", "confirmed"]))
        .order_by(Appointment.date.asc())
        .limit(50)
        .all()
    )
    return sorted(rows, key=lambda a: (PRIORITY_RANK.get(a.priority, 9), a.date))


@router.post("/assistant", response_model=AssistantReply)
def assistant(
    data: AssistantRequest,
    current_user: Doctor = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Assistant à intentions simples, branché sur les données réelles de l'utilisateur.
    Les analyses cliniques passent par le même moteur que la pré-analyse (simulation par défaut)."""
    message = _norm(data.message)
    is_hospital = _role(current_user) == "hospital"
    help_suggestions = ["Résumé de ma journée", "Demandes urgentes", "Paiements en attente", "Analyse : fièvre, toux, SpO2 91"]

    if any(word in message for word in ("journee", "aujourd", "resume", "planning")):
        start, end = _today_bounds()
        column = Appointment.requesting_doctor_id if is_hospital else Appointment.doctor_id
        today = db.query(Appointment).filter(column == current_user.id, Appointment.date >= start, Appointment.date < end).all()
        active = [a for a in today if a.status not in ("cancelled", "completed")]
        pending = [a for a in _pending_requests(db, current_user) if a.status == "scheduled"]
        lines = [f"Aujourd'hui : {len(active)} téléconsultation(s) prévue(s)."]
        for appointment in sorted(active, key=lambda a: a.start_time)[:5]:
            lines.append(f"• {appointment.start_time} — {appointment.patient_name or appointment.title} ({PRIORITY_LABEL.get(appointment.priority, '')})")
        lines.append(
            f"{len(pending)} demande(s) {'en attente de réponse du spécialiste' if is_hospital else 'à accepter ou refuser'}."
        )
        return AssistantReply(reply="\n".join(lines), suggestions=["Demandes urgentes", "Paiements en attente"])

    if any(word in message for word in ("urgent", "critique", "priorit")):
        urgent = [a for a in _pending_requests(db, current_user) if a.priority in ("critical", "high")]
        if not urgent:
            return AssistantReply(reply="Aucune demande urgente ou critique en cours. ✅", suggestions=help_suggestions[:1])
        lines = [f"{len(urgent)} demande(s) prioritaire(s) :"]
        for appointment in urgent[:6]:
            triage = (appointment.ai_prediction or {}).get("triage_label")
            lines.append(
                f"• {appointment.patient_name or 'Patient'} — priorité {PRIORITY_LABEL.get(appointment.priority)}"
                f" · {appointment.date.strftime('%d/%m')} {appointment.start_time}"
                + (f" · triage IA : {triage}" if triage else "")
            )
        return AssistantReply(reply="\n".join(lines), suggestions=["Résumé de ma journée"])

    if "paiement" in message or "facture" in message:
        column = TeleconsultPayment.payer_id if is_hospital else TeleconsultPayment.payee_id
        pending = db.query(TeleconsultPayment).filter(column == current_user.id, TeleconsultPayment.status == "pending").all()
        total = sum(p.amount for p in pending)
        return AssistantReply(
            reply=(
                f"{len(pending)} paiement(s) en attente pour un total de {total:,} FCFA.".replace(",", " ")
                + (" Réglez-les depuis « Demandes & visio »." if is_hospital else " Vous pouvez relancer les établissements depuis « Paiements ».")
            ),
            suggestions=["Résumé de ma journée"],
        )

    if "interaction" in message:
        words = set(re.findall(r"[a-z]+", message))
        found = [f"• {' + '.join(sorted(pair))} : {risk}" for pair, risk in _INTERACTIONS.items() if pair <= words]
        reply = (
            "Interactions repérées (base de démonstration) :\n" + "\n".join(found)
            if found
            else "Aucune interaction connue dans la base de démonstration pour ces médicaments. "
            "Vérifiez toujours avec une référence pharmacologique (Vidal, Thériaque)."
        )
        return AssistantReply(reply=reply, suggestions=["Interaction warfarine aspirine"])

    if message.startswith("analyse") or any(k in message for k in ("fievre", "toux", "douleur", "spo2", "tension", "symptome")):
        text = re.sub(r"^analyse\s*:?", "", data.message, flags=re.I).strip()
        vitals = VitalSigns()
        spo2 = re.search(r"spo2\s*:?\s*(\d{2,3})", message)
        temperature = re.search(r"(\d{2}(?:[.,]\d)?)\s*(?:°|degres)", message)
        heart_rate = re.search(r"(?:fc|pouls)\s*:?\s*(\d{2,3})", message)
        blood_pressure = re.search(r"(?:ta|tension)\s*:?\s*(\d{2,3}\s*/\s*\d{2,3})", message)
        vitals.oxygen_saturation = spo2.group(1) if spo2 else None
        vitals.temperature = temperature.group(1) if temperature else None
        vitals.heart_rate = heart_rate.group(1) if heart_rate else None
        vitals.blood_pressure = blood_pressure.group(1) if blood_pressure else None
        prediction = predict(ClinicalCase(symptoms=text, vitals=vitals))
        lines = [prediction.summary]
        for hypothesis in prediction.hypotheses:
            percent = hypothesis.probability * 100
            lines.append(f"• {hypothesis.condition} — {'< 1' if 0 < percent < 1 else round(percent)} %")
        if prediction.recommended_exams:
            lines.append("Examens suggérés : " + ", ".join(prediction.recommended_exams))
        lines.append(prediction.disclaimer)
        return AssistantReply(reply="\n".join(lines), simulated=prediction.simulated)

    return AssistantReply(
        reply=(
            "Je peux vous aider à :\n• résumer votre journée,\n• lister les demandes urgentes,\n"
            "• suivre les paiements en attente,\n• pré-analyser des symptômes (ex. « Analyse : fièvre 39°, toux, SpO2 92 »),\n"
            "• vérifier une interaction (ex. « interaction warfarine aspirine »)."
        ),
        suggestions=help_suggestions,
    )
