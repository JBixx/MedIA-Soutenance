"""Heuristic AI summary / pre-diagnosis for hospital teleconsult requests (v2 front-ready)."""

from typing import Optional


PRIORITY_LABELS = {
    "low": "Faible",
    "medium": "Modérée",
    "high": "Élevée",
    "critical": "Critique",
}


def build_ai_brief(
    *,
    patient_name: str,
    notes: Optional[str],
    exams_notes: Optional[str],
    priority: str,
    specialty: Optional[str],
    allergies: Optional[str] = None,
    treatments: Optional[str] = None,
    vitals: Optional[str] = None,
    observations: Optional[str] = None,
) -> tuple[str, str]:
    """Return (ai_summary, ai_prediagnosis) as structured French text."""
    prio = PRIORITY_LABELS.get(priority, priority)
    notes_txt = (notes or "").strip() or "Non renseigné"
    exams_txt = (exams_notes or "").strip() or "Aucun examen joint / décrit"
    spec = specialty or "spécialiste"
    allergies_txt = (allergies or "").strip() or "Non renseignées"
    treatments_txt = (treatments or "").strip() or "Non renseignés"
    vitals_txt = (vitals or "").strip() or "Non prises"
    obs_txt = (observations or "").strip() or "Aucune"

    summary = (
        f"## Résumé clinique (IA)\n"
        f"- Patient : {patient_name}\n"
        f"- Priorité déclarée par l'établissement : {prio}\n"
        f"- Spécialité sollicitée : {spec}\n"
        f"- Motif / symptômes : {notes_txt}\n"
        f"- Allergies : {allergies_txt}\n"
        f"- Traitements en cours : {treatments_txt}\n"
        f"- Constantes : {vitals_txt}\n"
        f"- Observations du médecin / infirmier : {obs_txt}\n"
        f"- Examens / pièces : {exams_txt}\n"
        f"\n"
        f"### Points clés\n"
        f"- Dossier transmis par le centre de santé pour avis spécialisé.\n"
        f"- Vérifier antécédents, traitements en cours et résultats d'examens avant la visio.\n"
        f"- Adapter le niveau de réponse à la priorité {prio.lower()}.\n"
    )

    pre = (
        f"## Pré-diagnostic orientatif (IA)\n"
        f"- Hypothèses à explorer en consultation {spec}.\n"
        f"- Ne remplace pas l'examen clinique du spécialiste.\n"
        f"- Recommandation : confirmer le créneau, ouvrir la salle vidéo le jour J, "
        f"et documenter le plan thérapeutique dans le dossier.\n"
    )
    return summary, pre
