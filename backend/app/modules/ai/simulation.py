"""
Moteur de pré-analyse SIMULÉ (règles cliniques simples, aucun apprentissage automatique).

Il produit une sortie au même format qu'un vrai modèle, pour développer et démontrer
l'interface en attendant le branchement d'une API entraînée (voir provider.py).
Ses résultats sont indicatifs et ne constituent jamais un diagnostic.
"""

from __future__ import annotations

import math
import re
import unicodedata
from typing import Dict, List, Optional, Tuple

from app.modules.ai.schemas import ClinicalCase, Hypothesis, Prediction

MODEL_NAME = "medicare-sim-1.0"
DISCLAIMER = (
    "Pré-analyse SIMULÉE à visée de démonstration : elle ne constitue pas un diagnostic "
    "et ne remplace pas l'examen clinique du spécialiste."
)


def _norm(text: Optional[str]) -> str:
    text = unicodedata.normalize("NFD", (text or "").lower())
    return "".join(c for c in text if unicodedata.category(c) != "Mn")


# Base de connaissances : (condition, spécialité, mots-clés [poids], examens recommandés)
KNOWLEDGE: List[Tuple[str, str, Dict[str, float], List[str]]] = [
    ("Syndrome coronarien aigu", "Cardiologie",
     {"douleur thoracique": 3, "oppression": 2.5, "irradiation": 2, "bras gauche": 2, "sueur": 1.5, "essoufflement": 1, "palpitation": 1},
     ["ECG 12 dérivations", "Troponine", "Bilan lipidique"]),
    ("Insuffisance cardiaque décompensée", "Cardiologie",
     {"oedeme": 2, "jambes gonflees": 2, "essoufflement": 2, "dyspnee": 2, "orthopnee": 2.5, "fatigue": 1, "prise de poids": 1},
     ["Échocardiographie", "NT-proBNP", "Radiographie thoracique"]),
    ("Hypertension artérielle mal contrôlée", "Cardiologie",
     {"cephalee": 1.5, "maux de tete": 1.5, "vertige": 1, "hypertension": 2.5, "hta": 2.5, "bourdonnement": 1, "vision floue": 1},
     ["Contrôle tensionnel répété", "Créatinine, ionogramme", "Fond d'œil"]),
    ("Pneumopathie infectieuse", "Pneumologie",
     {"toux": 2, "fievre": 2, "crachat": 2, "expectoration": 2, "douleur thoracique": 1, "essoufflement": 1.5, "frisson": 1},
     ["Radiographie thoracique", "NFS, CRP", "Saturation en oxygène"]),
    ("Asthme / bronchospasme", "Pneumologie",
     {"sifflement": 2.5, "wheezing": 2.5, "essoufflement": 2, "dyspnee": 2, "toux": 1, "asthme": 3, "oppression": 1},
     ["Débit expiratoire de pointe", "Spirométrie"]),
    ("Paludisme", "Infectiologie",
     {"fievre": 2.5, "frisson": 2, "courbature": 1.5, "cephalee": 1, "vomissement": 1, "sueur": 1, "paludisme": 3},
     ["Goutte épaisse / TDR paludisme", "NFS", "Glycémie"]),
    ("Fièvre typhoïde", "Infectiologie",
     {"fievre": 2, "douleur abdominale": 2, "diarrhee": 1.5, "constipation": 1, "cephalee": 1, "fatigue": 1},
     ["Hémocultures", "Sérodiagnostic de Widal", "NFS"]),
    ("Gastro-entérite", "Gastro-entérologie",
     {"diarrhee": 2.5, "vomissement": 2, "nausee": 1.5, "douleur abdominale": 1.5, "deshydratation": 2},
     ["Ionogramme", "Coproculture si persistance"]),
    ("Accident vasculaire cérébral", "Neurologie",
     {"paralysie": 3, "hemiplegie": 3, "deficit": 2.5, "trouble de la parole": 3, "bouche deviee": 3, "confusion": 1.5, "perte de connaissance": 2},
     ["Scanner cérébral en urgence", "Glycémie capillaire", "ECG"]),
    ("Migraine", "Neurologie",
     {"cephalee": 2, "maux de tete": 2, "photophobie": 2, "nausee": 1, "aura": 2.5, "pulsatile": 1.5},
     ["Examen neurologique", "Imagerie si signe atypique"]),
    ("Diabète déséquilibré", "Endocrinologie",
     {"soif": 2, "polyurie": 2.5, "urine beaucoup": 2, "amaigrissement": 1.5, "fatigue": 1, "diabete": 3, "glycemie": 2},
     ["Glycémie à jeun", "HbA1c", "Bandelette urinaire"]),
    ("Infection urinaire", "Urologie",
     {"brulure": 2, "brulures mictionnelles": 3, "envie frequente": 2, "urine": 1, "douleur lombaire": 1.5, "fievre": 0.5},
     ["ECBU", "Bandelette urinaire"]),
    ("Dermatose inflammatoire / allergique", "Dermatologie",
     {"eruption": 2.5, "demangeaison": 2, "prurit": 2, "plaque": 1.5, "bouton": 1.5, "rougeur": 1.5, "eczema": 3},
     ["Examen dermatologique", "Photographies des lésions"]),
    ("Complication de grossesse", "Gynécologie",
     {"enceinte": 2, "grossesse": 2, "saignement": 2.5, "metrorragie": 3, "contraction": 2, "douleur pelvienne": 2},
     ["Échographie obstétricale", "β-HCG", "Groupe sanguin / Rhésus"]),
    ("Infection ORL", "ORL",
     {"mal de gorge": 2.5, "angine": 3, "otite": 3, "douleur oreille": 2.5, "congestion nasale": 1, "sinus": 2},
     ["Examen ORL", "Test de diagnostic rapide angine"]),
    ("Trouble anxio-dépressif", "Psychiatrie",
     {"anxiete": 2.5, "angoisse": 2.5, "tristesse": 2, "insomnie": 1.5, "idees noires": 3, "stress": 1.5},
     ["Évaluation psychiatrique", "Échelle PHQ-9 / GAD-7"]),
    ("Traumatisme ostéo-articulaire", "Orthopédie",
     {"chute": 2, "fracture": 3, "entorse": 2.5, "douleur articulaire": 2, "gonflement": 1, "traumatisme": 2.5},
     ["Radiographie de la zone", "Immobilisation provisoire"]),
]

RED_FLAGS: Dict[str, str] = {
    "douleur thoracique": "Douleur thoracique",
    "perte de connaissance": "Perte de connaissance",
    "convulsion": "Convulsions",
    "paralysie": "Déficit moteur",
    "trouble de la parole": "Trouble de la parole",
    "bouche deviee": "Asymétrie faciale",
    "hemorragie": "Hémorragie",
    "saignement abondant": "Saignement abondant",
    "dyspnee": "Détresse respiratoire",
    "cyanose": "Cyanose",
    "idees noires": "Idées suicidaires",
    "confusion": "Confusion",
}


def _number(value: Optional[str]) -> Optional[float]:
    if not value:
        return None
    match = re.search(r"\d+(?:[.,]\d+)?", value)
    return float(match.group().replace(",", ".")) if match else None


def _vital_alerts(case: ClinicalCase) -> Tuple[List[str], int]:
    """Alertes sur les constantes et points de gravité associés."""
    alerts: List[str] = []
    severity = 0
    vitals = case.vitals
    if not vitals:
        return alerts, severity
    spo2 = _number(vitals.oxygen_saturation)
    if spo2 is not None:
        if spo2 < 90:
            alerts.append(f"SpO2 très basse ({spo2:.0f} %)")
            severity += 35
        elif spo2 < 94:
            alerts.append(f"SpO2 basse ({spo2:.0f} %)")
            severity += 15
    temperature = _number(vitals.temperature)
    if temperature is not None:
        if temperature >= 40:
            alerts.append(f"Hyperthermie ({temperature:.1f} °C)")
            severity += 20
        elif temperature >= 38.5:
            alerts.append(f"Fièvre ({temperature:.1f} °C)")
            severity += 8
        elif temperature < 35.5:
            alerts.append(f"Hypothermie ({temperature:.1f} °C)")
            severity += 15
    heart_rate = _number(vitals.heart_rate)
    if heart_rate is not None:
        if heart_rate >= 130 or heart_rate < 45:
            alerts.append(f"Fréquence cardiaque anormale ({heart_rate:.0f} bpm)")
            severity += 25
        elif heart_rate >= 110:
            alerts.append(f"Tachycardie ({heart_rate:.0f} bpm)")
            severity += 10
    respiratory_rate = _number(vitals.respiratory_rate)
    if respiratory_rate is not None:
        if respiratory_rate >= 30 or respiratory_rate < 8:
            alerts.append(f"Fréquence respiratoire anormale ({respiratory_rate:.0f}/min)")
            severity += 20
        elif respiratory_rate >= 24:
            alerts.append(f"Polypnée ({respiratory_rate:.0f}/min)")
            severity += 8
    if vitals.blood_pressure and "/" in vitals.blood_pressure:
        try:
            systolic = float(vitals.blood_pressure.split("/")[0].strip())
            if systolic >= 180:
                alerts.append(f"Poussée hypertensive ({vitals.blood_pressure})")
                severity += 25
            elif systolic < 90:
                alerts.append(f"Hypotension ({vitals.blood_pressure})")
                severity += 30
        except ValueError:
            pass
    return alerts, severity


def case_text(case: ClinicalCase) -> str:
    return _norm(" ".join(filter(None, [case.symptoms, case.observations, case.chronic_conditions, case.exams])))


def assess_severity(case: ClinicalCase, text: Optional[str] = None, extra_flags: Optional[List[str]] = None) -> Tuple[List[str], List[str], int]:
    """
    Couche de sécurité commune à la simulation et au modèle entraîné :
    signes d'alerte (texte libre + éventuels signes fournis), alertes sur les constantes,
    score de risque de base (0–100) avant prise en compte de la maladie suspectée.
    """
    text = case_text(case) if text is None else text
    flags = {label for kw, label in RED_FLAGS.items() if kw in text}
    flags.update(extra_flags or [])
    red_flags = sorted(flags)
    vitals_alerts, vital_severity = _vital_alerts(case)
    risk = 10 + 18 * len(red_flags) + vital_severity
    if case.age is not None and (case.age >= 70 or case.age < 2):
        risk += 10
    if case.chronic_conditions:
        risk += 5
    risk += {"critical": 25, "high": 12, "medium": 4}.get(case.priority or "", 0)
    return red_flags, vitals_alerts, max(0, min(100, risk))


def triage_from_risk(risk: int) -> Tuple[int, str, str]:
    if risk >= 80:
        return 1, "Urgence vitale", "critical"
    if risk >= 60:
        return 2, "Urgent", "critical"
    if risk >= 40:
        return 3, "Semi-urgent", "high"
    if risk >= 20:
        return 4, "Peu urgent", "medium"
    return 5, "Non urgent", "low"


def predict(case: ClinicalCase) -> Prediction:
    text = case_text(case)

    # 1. Hypothèses : score par mots-clés, bonus si la spécialité demandée correspond.
    scored = []
    for condition, specialty, keywords, exams in KNOWLEDGE:
        matched = [kw for kw in keywords if kw in text]
        score = sum(keywords[kw] for kw in matched)
        if case.specialty and _norm(specialty)[:6] == _norm(case.specialty)[:6]:
            score += 0.75
        if score > 0:
            scored.append((score, condition, specialty, matched, exams))
    scored.sort(key=lambda item: item[0], reverse=True)
    top = scored[:3]

    hypotheses: List[Hypothesis] = []
    exams: List[str] = []
    if top:
        weights = [math.exp(item[0] / 2) for item in top]
        total = sum(weights) + 1.0  # masse résiduelle : « autre diagnostic »
        for weight, (score, condition, specialty, matched, condition_exams) in zip(weights, top):
            hypotheses.append(
                Hypothesis(
                    condition=condition,
                    probability=round(weight / total, 2),
                    rationale=[f"Signe évocateur : {kw}" for kw in matched[:4]] or ["Spécialité sollicitée"],
                    specialty=specialty,
                )
            )
            exams.extend(e for e in condition_exams if e not in exams)
    if not exams:
        exams = ["Examen clinique complet", "NFS, CRP"]

    # 2. Gravité : signes d'alerte, constantes, âge, priorité déclarée.
    red_flags, vitals_alerts, risk = assess_severity(case, text)
    level, label, priority = triage_from_risk(risk)

    signal = len(text.split())
    confidence = "élevée" if top and top[0][0] >= 5 and signal >= 8 else "moyenne" if top else "faible"

    lead = hypotheses[0].condition if hypotheses else "aucune hypothèse dominante"
    summary = (
        f"Triage {level}/5 ({label.lower()}), score de risque {risk}/100. "
        f"Hypothèse principale : {lead}."
        + (f" Signes d'alerte : {', '.join(red_flags).lower()}." if red_flags else "")
        + (f" Constantes : {', '.join(vitals_alerts).lower()}." if vitals_alerts else "")
    )

    return Prediction(
        triage_level=level,
        triage_label=label,
        risk_score=risk,
        suggested_priority=priority,
        hypotheses=hypotheses,
        red_flags=red_flags,
        recommended_exams=exams[:5],
        vitals_alerts=vitals_alerts,
        summary=summary,
        confidence=confidence,
        model=MODEL_NAME,
        simulated=True,
        disclaimer=DISCLAIMER,
    )
