"""
Tests de l'intégration avec l'API du modèle entraîné (medai.py / provider.py).
Les appels réseau sont simulés ; le test « live » n'est lancé qu'avec AI_LIVE_TEST=1.
"""

import os
from datetime import datetime, timezone

import httpx
import pytest

from app.core.config import settings
from app.modules.ai import medai, provider
from app.modules.ai.schemas import ClinicalCase, VitalSigns

MODEL_REPLY = {
    "top3": [
        {"maladie": "paludisme_grave", "libelle": "Paludisme grave", "probabilite": 0.82},
        {"maladie": "meningite_bacterienne", "libelle": "Méningite bactérienne", "probabilite": 0.12},
        {"maladie": "paludisme_simple", "libelle": "Paludisme simple", "probabilite": 0.04},
    ],
    "incertain": False,
    "statut": "confiance suffisante",
    "probabilite_max": 0.82,
    "seuil_incertitude": 0.45,
    "variables_influentes": [
        {"variable": "convulsions", "libelle": "Convulsions", "valeur": "oui", "contribution": 0.31, "effet": "augmente"},
        {"variable": "fievre", "libelle": "Fièvre", "valeur": "oui", "contribution": 0.12, "effet": "augmente"},
    ],
    "avertissement": "Aide à la décision – ne remplace pas l'avis du spécialiste",
    "version_modele": "1.1.0",
}


@pytest.fixture(autouse=True)
def medai_settings(monkeypatch):
    monkeypatch.setattr(settings, "AI_PROVIDER", "medai")
    monkeypatch.setattr(settings, "AI_PREDICTION_URL", "https://ai.example.test")
    monkeypatch.setattr(settings, "AI_API_KEY", "")
    monkeypatch.setattr(provider, "_unavailable_until", 0.0)
    monkeypatch.setattr(provider, "warm_up_async", lambda: False)
    yield


# ── Construction du dossier ──


def test_symptoms_vitals_and_demography_are_extracted():
    case = ClinicalCase(
        symptoms="Fièvre à 39,5°, frissons, céphalées et vomissements depuis 3 jours. Pas de toux. Convulsions ce matin.",
        age=6,
        gender="F",
        vitals=VitalSigns(oxygen_saturation="93", heart_rate="128", blood_pressure="95/60"),
    )
    dossier, signals, assumptions = medai.build_dossier(case, now=datetime(2026, 7, 1, tzinfo=timezone.utc))
    s = dossier["symptomes"]
    assert s["fievre"] and s["frissons"] and s["cephalees"] and s["vomissements"] and s["convulsions"]
    assert not s["toux"], "« Pas de toux » ne doit pas cocher la toux"
    assert dossier["demographie"] == {"age": 6.0, "sexe": "F", "zone": "urbaine", "saison": "seche", "duree_symptomes_jours": 3}
    assert dossier["signes_vitaux"]["temperature"] == 39.5
    assert dossier["signes_vitaux"]["saturation_o2"] == 93
    assert dossier["signes_vitaux"]["tension_systolique"] == 95 and dossier["signes_vitaux"]["tension_diastolique"] == 60
    assert "Convulsions" in signals
    assert assumptions == ["Zone de résidence non précisée : « urbaine » retenue"]


def test_defaults_are_reported_and_payload_respects_model_bounds():
    case = ClinicalCase(symptoms="toux, patient 45 ans", vitals=VitalSigns(temperature="52", oxygen_saturation="abc"))
    dossier, _, assumptions = medai.build_dossier(case)
    assert dossier["demographie"]["age"] == settings.AI_DEFAULT_AGE
    assert dossier["demographie"]["sexe"] == "M"
    assert dossier["demographie"]["duree_symptomes_jours"] == settings.AI_DEFAULT_SYMPTOM_DAYS
    assert "temperature" not in dossier["signes_vitaux"], "valeur hors bornes (52 °C) → omise pour éviter un 422"
    assert len(assumptions) == 4


def test_context_and_exams_from_free_text_and_json():
    case = ClinicalCase(
        symptoms="Toux productive depuis 3 semaines, sueurs nocturnes, amaigrissement. Contact avec un cas de tuberculose.",
        chronic_conditions="Drépanocytose, HTA",
        exams='[{"exam_type": "Biologie", "comment": "Test VIH négatif, Hb 9,5 g/dL, glycémie 110 mg/dL"}]',
        age=40,
        gender="M",
    )
    dossier, _, _ = medai.build_dossier(case)
    c, e, s = dossier["contexte"], dossier["examens"], dossier["symptomes"]
    assert c["contact_cas_tuberculose"] and c["drepanocytose_connue"] and c["hta_connue"]
    assert not c["vih_connu"], "un test VIH négatif n'est pas un antécédent de VIH"
    assert e["test_vih"] == "negatif"
    assert e["hemoglobine_g_dl"] == 9.5
    assert e["glycemie_g_l"] == pytest.approx(1.1)
    assert dossier["demographie"]["duree_symptomes_jours"] == 21
    assert s["toux"] and s["toux_chronique"] and s["sueurs_nocturnes"] and s["perte_poids"]


def test_pregnancy_ignored_for_male_patients():
    dossier, _, _ = medai.build_dossier(ClinicalCase(symptoms="fièvre, enceinte", gender="M", age=30))
    assert dossier["contexte"]["grossesse"] is False
    dossier, _, _ = medai.build_dossier(ClinicalCase(symptoms="fièvre, enceinte de 20 SA", age=25))
    assert dossier["contexte"]["grossesse"] is True and dossier["demographie"]["sexe"] == "F"


# ── Conversion de la réponse et appel ──


def _mock_transport(monkeypatch, handler):
    calls = []

    def fake_post(url, params=None, json=None, headers=None, timeout=None):
        calls.append({"url": url, "params": params, "json": json})
        return handler(httpx.Request("POST", url))

    monkeypatch.setattr(provider.httpx, "post", fake_post)
    return calls


def test_model_reply_is_mapped_to_prediction(monkeypatch):
    calls = _mock_transport(monkeypatch, lambda req: httpx.Response(200, json=MODEL_REPLY, request=req))
    case = ClinicalCase(symptoms="fièvre 40° depuis 2 jours, convulsions, raideur de nuque", age=5, gender="M", priority="high")
    prediction = provider.predict(case)

    assert calls[0]["url"] == "https://ai.example.test/prediagnostic"
    assert calls[0]["params"] == {"explications": "true"}
    assert prediction.simulated is False
    assert prediction.model == "MedIA Care v1.1.0"
    assert [h.condition for h in prediction.hypotheses] == ["Paludisme grave", "Méningite bactérienne", "Paludisme simple"]
    assert prediction.hypotheses[0].probability == 0.82
    assert prediction.hypotheses[0].specialty == "Infectiologie"
    assert prediction.hypotheses[0].rationale[0] == "↑ Convulsions : oui"
    assert prediction.triage_level <= 2 and prediction.suggested_priority == "critical"
    assert "Convulsions" in prediction.red_flags and "Raideur de nuque" in prediction.red_flags
    assert prediction.recommended_exams[0].startswith("Goutte épaisse")
    assert prediction.influential_factors[0].label == "Convulsions"
    assert prediction.uncertain is False and prediction.confidence == "élevée"
    assert prediction.disclaimer == MODEL_REPLY["avertissement"]


def test_uncertain_reply_lowers_confidence(monkeypatch):
    reply = {**MODEL_REPLY, "incertain": True, "probabilite_max": 0.4, "statut": "incertain"}
    _mock_transport(monkeypatch, lambda req: httpx.Response(200, json=reply, request=req))
    prediction = provider.predict(ClinicalCase(symptoms="fièvre", age=30, gender="F"))
    assert prediction.confidence == "faible" and prediction.uncertain is True
    assert "incertain" in prediction.summary


@pytest.mark.parametrize(
    "handler",
    [
        lambda req: httpx.Response(503, request=req),
        lambda req: httpx.Response(200, json={"unexpected": True}, request=req),
        lambda req: (_ for _ in ()).throw(httpx.ConnectTimeout("timeout", request=req)),
    ],
    ids=["http-503", "invalid-json", "timeout"],
)
def test_failures_fall_back_to_simulation_and_open_circuit(monkeypatch, handler):
    calls = _mock_transport(monkeypatch, handler)
    case = ClinicalCase(symptoms="fièvre et toux", age=30, gender="M")
    first = provider.predict(case)
    assert first.simulated is True
    second = provider.predict(case)
    assert second.simulated is True
    assert len(calls) == 1, "le disjoncteur évite de rappeler une API en panne à chaque requête"


def test_no_clinical_signal_skips_model(monkeypatch):
    calls = _mock_transport(monkeypatch, lambda req: httpx.Response(200, json=MODEL_REPLY, request=req))
    prediction = provider.predict(ClinicalCase(symptoms="contrôle de routine", age=30, gender="M"))
    assert calls == [] and prediction.simulated is True


def test_simulation_provider_never_calls_network(monkeypatch):
    monkeypatch.setattr(settings, "AI_PROVIDER", "simulation")
    calls = _mock_transport(monkeypatch, lambda req: httpx.Response(200, json=MODEL_REPLY, request=req))
    assert provider.predict(ClinicalCase(symptoms="fièvre")).simulated is True
    assert calls == []


@pytest.mark.skipif(os.getenv("AI_LIVE_TEST") != "1", reason="test réseau : AI_LIVE_TEST=1 pour l'activer")
def test_live_api_contract(monkeypatch):
    monkeypatch.setattr(settings, "AI_PREDICTION_URL", os.getenv("AI_PREDICTION_URL", "https://media-care-api.onrender.com"))
    monkeypatch.setattr(settings, "AI_TIMEOUT_SECONDS", 90.0)
    case = ClinicalCase(
        symptoms="Fièvre 39,2°, frissons, sueurs, céphalées depuis 3 jours",
        age=30,
        gender="M",
        exams="TDR paludisme positif",
    )
    prediction = provider.predict(case)
    assert prediction.simulated is False, "l'API réelle doit répondre (pas de repli)"
    assert len(prediction.hypotheses) == 3
    assert "Paludisme" in prediction.hypotheses[0].condition
    assert prediction.model.startswith("MedIA Care v")
