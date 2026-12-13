"""
Choix du moteur de pré-analyse.

- AI_PROVIDER=simulation : moteur à règles (simulation.py), aucun appel réseau.
- AI_PROVIDER=medai (défaut) : API du modèle entraîné MedIA Care (medai.py)
    POST {AI_PREDICTION_URL}/prediagnostic — corps DossierPatient, réponse ReponsePrediagnostic.
- AI_PROVIDER=http : API générique qui reçoit directement un ClinicalCase et renvoie une Prediction.

En cas d'erreur, de délai dépassé ou de réponse invalide, la simulation prend le relais pour ne
jamais bloquer une demande. Après un échec, l'API distante n'est plus sollicitée pendant
AI_RETRY_AFTER_SECONDS (disjoncteur) : une API en veille (offre gratuite Render) ne ralentit pas
chaque requête de l'application, et un préchauffage est lancé en arrière-plan pour la réveiller.
"""

from __future__ import annotations

import logging
import threading
import time
from typing import Optional

import httpx
from pydantic import ValidationError

from app.core.config import settings
from app.modules.ai import medai, simulation
from app.modules.ai.schemas import ClinicalCase, Prediction

logger = logging.getLogger(__name__)

_state_lock = threading.Lock()
_unavailable_until = 0.0
_warming = False


def provider_name() -> str:
    provider = (settings.AI_PROVIDER or "simulation").strip().lower()
    if provider in ("medai", "http") and settings.AI_PREDICTION_URL:
        return provider
    return "simulation"


def _base_url() -> str:
    url = settings.AI_PREDICTION_URL.strip().rstrip("/")
    # Tolère une URL saisie avec le chemin complet.
    for suffix in ("/prediagnostic", "/health"):
        if url.endswith(suffix):
            url = url[: -len(suffix)]
    return url


def _headers() -> dict:
    return {"Authorization": f"Bearer {settings.AI_API_KEY}"} if settings.AI_API_KEY else {}


def _circuit_open() -> bool:
    return time.monotonic() < _unavailable_until


def _mark_failure(reason: str) -> None:
    global _unavailable_until
    with _state_lock:
        _unavailable_until = time.monotonic() + settings.AI_RETRY_AFTER_SECONDS
    logger.warning("API de prédiction indisponible (%s) : repli sur la simulation.", reason)
    warm_up_async()


def _mark_success() -> None:
    global _unavailable_until
    with _state_lock:
        _unavailable_until = 0.0


def _wake_upstream() -> None:
    global _warming
    try:
        response = httpx.get(f"{_base_url()}/health", timeout=settings.AI_WARMUP_TIMEOUT_SECONDS)
        if response.status_code == 200 and response.json().get("modele_charge", True):
            _mark_success()
            logger.info("API de prédiction disponible.")
    except (httpx.HTTPError, ValueError) as exc:
        logger.info("Préchauffage de l'API de prédiction sans succès (%s).", type(exc).__name__)
    finally:
        with _state_lock:
            _warming = False


def warm_up_async() -> bool:
    """Réveille l'API distante en arrière-plan (sans bloquer). Renvoie False si inutile ou déjà en cours."""
    global _warming
    if provider_name() != "medai":
        return False
    with _state_lock:
        if _warming:
            return False
        _warming = True
    threading.Thread(target=_wake_upstream, name="ai-warmup", daemon=True).start()
    return True


def _predict_medai(case: ClinicalCase) -> Optional[Prediction]:
    dossier, signals, assumptions = medai.build_dossier(case)
    if not medai.has_clinical_signal(dossier):
        # Aucun signe exploitable : le modèle répondrait au hasard, la simulation explique le manque.
        return None
    response = httpx.post(
        f"{_base_url()}/prediagnostic",
        params={"explications": "true" if settings.AI_EXPLANATIONS else "false"},
        json=dossier,
        headers=_headers(),
        timeout=settings.AI_TIMEOUT_SECONDS,
    )
    if response.status_code == 422:
        logger.error("Dossier refusé par l'API de prédiction (422) : %s", response.text[:500])
    response.raise_for_status()
    reply = medai.ReponsePrediagnostic.model_validate(response.json())
    if not reply.top3:
        raise ValueError("réponse sans hypothèse")
    return medai.to_prediction(case, dossier, signals, assumptions, reply)


def _predict_generic_http(case: ClinicalCase) -> Prediction:
    response = httpx.post(
        settings.AI_PREDICTION_URL,
        json=case.model_dump(),
        headers=_headers(),
        timeout=settings.AI_TIMEOUT_SECONDS,
    )
    response.raise_for_status()
    return Prediction.model_validate(response.json())


def predict(case: ClinicalCase) -> Prediction:
    provider = provider_name()
    if provider != "simulation" and not _circuit_open():
        try:
            prediction = _predict_medai(case) if provider == "medai" else _predict_generic_http(case)
            _mark_success()
            if prediction is not None:
                return prediction
        except httpx.HTTPStatusError as exc:
            _mark_failure(f"HTTP {exc.response.status_code}")
        except httpx.TimeoutException:
            _mark_failure("délai dépassé")
        except (httpx.HTTPError, ValidationError, ValueError) as exc:
            _mark_failure(type(exc).__name__)
    return simulation.predict(case)


CANARY_CASE = ClinicalCase(symptoms="toux et fièvre depuis 2 jours", age=30, gender="M", priority="low")


def probe_upstream() -> dict:
    """
    Sonde de disponibilité (supervision) : envoie un cas fictif à l'API de modèle.
    Ne renvoie aucune donnée patient ni secret.
    """
    provider = provider_name()
    if provider == "simulation":
        return {"provider": "simulation", "status": "ok", "upstream": None, "latency_ms": 0}
    started = time.perf_counter()
    model_version = None
    try:
        if provider == "medai":
            dossier, _, _ = medai.build_dossier(CANARY_CASE)
            response = httpx.post(
                f"{_base_url()}/prediagnostic",
                params={"explications": "false"},
                json=dossier,
                headers=_headers(),
                timeout=settings.AI_TIMEOUT_SECONDS,
            )
            response.raise_for_status()
            model_version = medai.ReponsePrediagnostic.model_validate(response.json()).version_modele
        else:
            _predict_generic_http(CANARY_CASE)
        status, error = "ok", None
        _mark_success()
    except httpx.HTTPStatusError as exc:
        status, error = "down", f"HTTP {exc.response.status_code}"
    except httpx.TimeoutException:
        status, error = "down", "timeout"
        warm_up_async()
    except httpx.HTTPError as exc:
        status, error = "down", type(exc).__name__
    except (ValidationError, ValueError):
        status, error = "down", "invalid_response"
    latency = round((time.perf_counter() - started) * 1000)
    return {"provider": provider, "status": status, "upstream": error or "ok", "latency_ms": latency, "model_version": model_version}


def prediagnosis_text(prediction: Prediction) -> str:
    """Version texte (champ historique `ai_prediagnosis`)."""
    lines = [f"## Pré-analyse IA ({'simulation' if prediction.simulated else prediction.model})", f"- {prediction.summary}"]
    for hypothesis in prediction.hypotheses:
        lines.append(f"- {hypothesis.condition} : {round(hypothesis.probability * 100)} %")
    if prediction.recommended_exams:
        lines.append(f"- Examens suggérés : {', '.join(prediction.recommended_exams)}")
    lines.append(f"- {prediction.disclaimer}")
    return "\n".join(lines) + "\n"
