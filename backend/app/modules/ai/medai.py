"""
Adaptateur pour l'API du modèle entraîné « MedIA Care – API de pré-diagnostic ».

    POST {AI_PREDICTION_URL}/prediagnostic?explications=true|false
        corps    : DossierPatient (demographie, contexte, signes_vitaux, symptomes, examens)
        réponse  : ReponsePrediagnostic (top3, incertain, probabilite_max, variables_influentes…)
    GET  {AI_PREDICTION_URL}/health  → {"statut": "ok", "modele_charge": true, …}

L'application, elle, manipule un `ClinicalCase` (texte libre saisi par l'établissement)
et affiche une `Prediction`. Ce module fait la traduction dans les deux sens :

1. `build_dossier`   : extrait du texte libre (français, accents, négations simples) les
   symptômes, antécédents, constantes et résultats d'examens attendus par le modèle.
   Les champs obligatoires absents (âge, sexe, zone…) reçoivent une valeur par défaut,
   signalée dans `Prediction.assumptions`.
2. `to_prediction`   : convertit le top 3 du modèle en hypothèses, puis calcule le triage
   en combinant la gravité de la maladie suspectée et la couche de sécurité clinique
   (signes d'alerte, constantes) partagée avec la simulation.
"""

from __future__ import annotations

import json
import re
import unicodedata
from datetime import datetime, timezone
from typing import Dict, Iterable, List, Literal, Optional, Tuple

from pydantic import BaseModel, Field

from app.core.config import settings
from app.modules.ai.schemas import ClinicalCase, Hypothesis, InfluentialFactor, Prediction, VitalSigns
from app.modules.ai.simulation import assess_severity, triage_from_risk


# ── Contrat de réponse de l'API (validé avant usage) ──


class _Disease(BaseModel):
    maladie: str
    libelle: str
    probabilite: float = Field(ge=0, le=1)


class _Factor(BaseModel):
    variable: str
    libelle: str
    valeur: str
    contribution: float
    effet: Literal["augmente", "diminue"]


class ReponsePrediagnostic(BaseModel):
    top3: List[_Disease]
    incertain: bool
    statut: str
    probabilite_max: float
    seuil_incertitude: float
    variables_influentes: List[_Factor] = []
    avertissement: str
    version_modele: str


# ── Normalisation du texte ──


def _norm(text: Optional[str]) -> str:
    text = unicodedata.normalize("NFD", (text or "").lower())
    text = "".join(c for c in text if unicodedata.category(c) != "Mn")
    text = re.sub(r"[’'`\-_]", " ", text)
    return re.sub(r"[ \t]+", " ", text)


_CLAUSE_SPLIT = re.compile(r"(?<!\d)[,.](?!\d)|[;:\n\r()•|+]|\bet\b|\bmais\b")
_NEGATION = re.compile(r"\b(pas|sans|absence|aucun|aucune|ni|nie|negatif|negative|non)\b")


def _clauses(text: str) -> List[str]:
    return [c.strip() for c in _CLAUSE_SPLIT.split(text) if c.strip()]


_TRAILING_NEGATION = re.compile(r"\b(negati\w*|exclu\w*|ecarte\w*)\b")


def _mentions(clauses: Iterable[str], patterns: Iterable[str], trailing_negation: bool = False) -> bool:
    """
    Vrai si un motif apparaît dans une proposition non niée : négation placée avant le motif
    (« pas de fièvre », « sans toux »), ou après pour les antécédents (« VIH négatif »).
    """
    compiled = [re.compile(r"(?<![a-z])" + p) for p in patterns]
    for clause in clauses:
        for regex in compiled:
            match = regex.search(clause)
            if not match or _NEGATION.search(clause[: match.start()]):
                continue
            if trailing_negation and _TRAILING_NEGATION.search(clause[match.end():]):
                continue
            return True
    return False


# ── Lexique : symptômes du modèle → expressions françaises (sans accents) ──

SYMPTOMS: Dict[str, Tuple[str, List[str]]] = {
    "fievre": ("Fièvre", ["fievre", "febrile", "hyperthermi", "fiev"]),
    "frissons": ("Frissons", ["frisson"]),
    "sueurs": ("Sueurs", ["sueur", "transpir"]),
    "cephalees": ("Céphalées", ["cephal", "maux de tete", "mal de tete", "mal a la tete", "migraine"]),
    "myalgies": ("Myalgies", ["myalgi", "courbatur", "douleurs? musculaire"]),
    "arthralgies": ("Arthralgies", ["arthralgi", "douleurs? articulaire", "mal aux articulations"]),
    "fatigue": ("Fatigue", ["fatigu", "astheni", "epuise", "faiblesse"]),
    "anorexie": ("Anorexie", ["anorexi", "perte d appetit", "perte de l appetit", "inappetence", "ne mange plus"]),
    "perte_poids": ("Perte de poids", ["perte de poids", "amaigri", "maigri"]),
    "nausees": ("Nausées", ["nausee"]),
    "vomissements": ("Vomissements", ["vomi"]),
    "diarrhee": ("Diarrhée", ["diarrhe", "selles liquides", "dysenteri"]),
    "diarrhee_aqueuse_abondante": ("Diarrhée aqueuse abondante", ["diarrhees? aqueuse", "diarrhees? abondante", "eau de riz", "diarrhees? profuse"]),
    "diarrhee_sanglante": ("Diarrhée sanglante", ["diarrhees? sanglante", "sang dans les selles", "selles sanglantes", "dysenteri", "glaire"]),
    "douleur_abdominale": ("Douleur abdominale", ["douleurs? abdominale", "mal au ventre", "mal de ventre", "maux de ventre", "colique", "crampes? abdominale", "epigastr"]),
    "constipation": ("Constipation", ["constip"]),
    "ballonnement": ("Ballonnement", ["ballonn", "distension abdominale"]),
    "deshydratation": ("Déshydratation", ["deshydrat", "pli cutane"]),
    "toux": ("Toux", ["toux", "tousse"]),
    "toux_chronique": ("Toux chronique", ["toux chronique", "toux persistante", "toux trainante"]),
    "expectorations": ("Expectorations", ["expector", "crachat"]),
    "hemoptysie": ("Hémoptysie", ["hemoptysi", "crache du sang", "crachats? sanglant", "sang dans les crachats"]),
    "dyspnee": ("Dyspnée", ["dyspne", "essouffl", "difficultes? respiratoire", "detresse respiratoire", "polypne", "respire mal", "gene respiratoire"]),
    "sifflements": ("Sifflements", ["siffl", "wheezing", "sibilan"]),
    "douleur_thoracique": ("Douleur thoracique", ["douleurs? thoracique", "douleurs? (a|dans) la poitrine", "mal a la poitrine", "oppression thoracique"]),
    "rhinorrhee": ("Rhinorrhée", ["rhinorrhe", "nez qui coule", "ecoulement nasal", "rhume", "congestion nasale", "nez bouche"]),
    "mal_gorge": ("Mal de gorge", ["mal (de|a la) gorge", "odynophagi", "angine", "pharyng"]),
    "sueurs_nocturnes": ("Sueurs nocturnes", ["sueurs? nocturne", "transpiration nocturne", "sueurs? la nuit"]),
    "eruption_maculopapuleuse": ("Éruption maculo-papuleuse", ["maculo", "exanthem", "rash", "eruption cutanee", "eruption", "boutons rouges", "taches rouges"]),
    "eruption_vesiculopustuleuse": ("Éruption vésiculo-pustuleuse", ["vesicul", "pustul"]),
    "prurit": ("Prurit", ["prurit", "demangeaison", "se gratte", "gratte"]),
    "lesions_grattage": ("Lésions de grattage", ["lesions? de grattage", "excoriation"]),
    "ictere": ("Ictère", ["ictere", "icterique", "jaunisse", "yeux jaunes", "conjonctives jaunes", "subictere"]),
    "urines_foncees": ("Urines foncées", ["urines? foncee", "urines? coca", "urines? noire", "urines? couleur"]),
    "hepatomegalie": ("Hépatomégalie", ["hepatomegal", "gros foie"]),
    "splenomegalie": ("Splénomégalie", ["splenomegal", "grosse rate", "rate palpable"]),
    "adenopathies": ("Adénopathies", ["adenopath", "ganglion"]),
    "raideur_nuque": ("Raideur de nuque", ["raideur (de la |de |)nuque", "raideur nucale", "nuque raide", "syndrome mening"]),
    "convulsions": ("Convulsions", ["convuls", "crises? epilep"]),
    "troubles_conscience": ("Troubles de la conscience", ["troubles? de (la )?conscience", "confus", "coma", "obnubil", "perte de connaissance", "inconscien", "glasgow"]),
    "somnolence_diurne": ("Somnolence diurne", ["somnolence", "dort (le jour|toute la journee)"]),
    "troubles_comportement": ("Troubles du comportement", ["troubles? du comportement", "changement de comportement", "agitation"]),
    "photophobie": ("Photophobie", ["photophob"]),
    "paleur": ("Pâleur", ["paleur", "pale\\b", "conjonctives pales", "conjonctives decolorees"]),
    "saignements": ("Saignements", ["saignement", "hemorragi", "epistaxis", "gingivorragi", "saigne"]),
    "oedemes": ("Œdèmes", ["oedem", "œdem", "jambes gonflees", "gonflement des (jambes|pieds|chevilles)"]),
    "hematurie": ("Hématurie", ["hematuri", "sang dans les urines", "urines? rouge"]),
    "brulures_mictionnelles": ("Brûlures mictionnelles", ["brulures? mictionnelle", "brulures? (en|a la miction|en urinant)", "dysuri", "brulures? urinaire"]),
    "pollakiurie": ("Pollakiurie", ["pollakiuri", "envies? frequente", "urine souvent", "envie d uriner souvent"]),
    "douleur_lombaire": ("Douleur lombaire", ["douleurs? lombaire", "lombalgi", "mal au dos", "douleurs? (au|du) dos"]),
    "polyurie": ("Polyurie", ["polyuri", "urine beaucoup", "urines abondantes"]),
    "polydipsie": ("Polydipsie", ["polydipsi", "soif intense", "soif excessive", "boit beaucoup", "a tout le temps soif"]),
    "vision_floue": ("Vision floue", ["vision floue", "vue trouble", "flou visuel", "vision trouble"]),
    "vertiges": ("Vertiges", ["vertig", "etourdissement"]),
    "palpitations": ("Palpitations", ["palpitation"]),
    "douleurs_osseuses": ("Douleurs osseuses", ["douleurs? osseuse", "douleurs? des os", "crises? vaso occlusive"]),
    "candidose_buccale": ("Candidose buccale", ["candidose", "muguet"]),
    "infections_recurrentes": ("Infections récurrentes", ["infections? recurrente", "infections? a repetition", "infections? frequente"]),
    "conjonctivite": ("Conjonctivite", ["conjonctivite", "yeux rouges"]),
    "signe_koplik": ("Signe de Koplik", ["koplik"]),
    "douleur_retro_orbitaire": ("Douleur rétro-orbitaire", ["retro orbitaire", "derriere les yeux"]),
    "vers_dans_selles": ("Vers dans les selles", ["vers dans les selles", "vers intestinaux", "presence de vers", "ascaris", "rejet de vers"]),
    "prurit_anal": ("Prurit anal", ["prurit anal", "demangeaisons? anale"]),
    "retard_croissance": ("Retard de croissance", ["retard de croissance", "retard staturo"]),
    "cheveux_decolores": ("Cheveux décolorés", ["cheveux decolore", "cheveux roux", "depigmentation des cheveux"]),
    "amaigrissement_severe": ("Amaigrissement sévère", ["amaigrissement (severe|important|massif)", "cachexi", "emacie"]),
    "chancre_inoculation": ("Chancre d'inoculation", ["chancre"]),
}

# Antécédents / contexte épidémiologique : motifs cherchés dans tout le dossier.
CONTEXT: Dict[str, Tuple[str, List[str]]] = {
    "dort_sous_moustiquaire": ("Dort sous moustiquaire", ["dort sous moustiquaire", "moustiquaire impregnee", "utilise une moustiquaire"]),
    "contact_eau_douce": ("Contact eau douce", ["eau douce", "baignade", "se baigne", "marigot", "peche en riviere", "riviere"]),
    "eau_non_traitee": ("Eau non traitée", ["eau non traitee", "eau non potable", "eau de puits", "eau de riviere", "eau de source"]),
    "contact_cas_tuberculose": ("Contact tuberculose", ["contact (avec )?(un |une )?(cas de |patient )?tubercul", "tuberculeux dans l entourage", "contact tb", "entourage tubercul"]),
    "vaccin_rougeole_a_jour": ("Vaccin rougeole à jour", ["vaccin(e|ation)? (contre la |anti )?rougeole", "vaccin rougeole a jour", "vaccins? a jour"]),
    "vaccin_fievre_jaune": ("Vaccin fièvre jaune", ["vaccin(e|ation)? (contre la |anti )?fievre jaune", "vaccin anti amaril", "vaccins? a jour"]),
    "vih_connu": ("VIH connu", ["vih", "hiv", "seropositi", "sida", "retrovira", "sous arv", "sous tarv"]),
    "drepanocytose_connue": ("Drépanocytose connue", ["drepanocyt", "falciform"]),
    "hta_connue": ("HTA connue", ["hta", "hypertendu", "hypertension"]),
    "diabete_familial": ("Diabète familial", ["diabete familial", "antecedents? familia\\w* de diabete", "(pere|mere|frere|soeur|parent)s? diabetique"]),
    "contact_animaux_sauvages": ("Contact animaux sauvages", ["animaux sauvages", "viande de brousse", "gibier", "singe", "rongeur", "chasseur"]),
    "sejour_zone_glossines": ("Séjour zone tsé-tsé", ["tse tse", "tsetse", "glossine", "mouche tse"]),
    "contact_personne_eruption": ("Contact personne avec éruption", ["contact (avec )?(un |une )?(personne|enfant|cas).{0,30}(eruption|rougeole|boutons|mpox|variole)", "cas de (rougeole|mpox|variole) dans l entourage", "epidemie de (rougeole|mpox)"]),
    "grossesse": ("Grossesse", ["enceinte", "grossesse", "gestante", "\\d+ sa\\b", "semaines d amenorrhee"]),
}

# Symptômes considérés comme signes d'alerte supplémentaires (en plus du moteur à règles).
SYMPTOM_RED_FLAGS: Dict[str, str] = {
    "convulsions": "Convulsions",
    "troubles_conscience": "Troubles de la conscience",
    "raideur_nuque": "Raideur de nuque",
    "hemoptysie": "Hémoptysie",
    "saignements": "Saignements",
    "deshydratation": "Déshydratation",
    "dyspnee": "Détresse respiratoire",
}

# Maladie → (spécialité de référence, gravité 0–40, examens de confirmation)
DISEASES: Dict[str, Tuple[str, int, List[str]]] = {
    "amibiase_intestinale": ("Gastro-entérologie", 8, ["Examen parasitologique des selles", "NFS"]),
    "anemie_ferriprive": ("Hématologie", 8, ["NFS avec réticulocytes", "Ferritine", "Frottis sanguin"]),
    "asthme_crise": ("Pneumologie", 25, ["Débit expiratoire de pointe", "Saturation en oxygène", "Gaz du sang si sévère"]),
    "cholera": ("Infectiologie", 35, ["Coproculture (Vibrio cholerae)", "Ionogramme sanguin", "Créatinine"]),
    "dengue": ("Infectiologie", 15, ["NS1 / sérologie dengue", "NFS (plaquettes)", "Hématocrite"]),
    "diabete_type2": ("Endocrinologie", 8, ["Glycémie à jeun", "HbA1c", "Bandelette urinaire"]),
    "drepanocytose_crise": ("Hématologie", 30, ["NFS, réticulocytes", "Électrophorèse de l'hémoglobine", "CRP"]),
    "fievre_jaune": ("Infectiologie", 35, ["Sérologie / PCR fièvre jaune", "Bilan hépatique", "TP, plaquettes"]),
    "fievre_typhoide": ("Infectiologie", 15, ["Hémocultures", "Sérodiagnostic de Widal", "NFS"]),
    "gale": ("Dermatologie", 3, ["Examen dermatologique", "Recherche de sillons scabieux"]),
    "gastroenterite_aigue": ("Gastro-entérologie", 8, ["Ionogramme", "Coproculture si persistance"]),
    "helminthiases_intestinales": ("Gastro-entérologie", 4, ["Examen parasitologique des selles", "NFS (éosinophilie)"]),
    "hepatite_virale_aigue": ("Hépato-gastro-entérologie", 15, ["Transaminases, bilirubine", "Sérologies hépatites A, B, E", "TP"]),
    "hypertension_arterielle": ("Cardiologie", 10, ["Contrôle tensionnel répété", "Créatinine, ionogramme", "ECG", "Fond d'œil"]),
    "infection_respiratoire_haute": ("ORL", 4, ["Examen ORL", "TDR angine si besoin"]),
    "infection_urinaire": ("Urologie", 8, ["ECBU", "Bandelette urinaire"]),
    "malnutrition_aigue_severe": ("Pédiatrie", 30, ["Périmètre brachial, poids/taille", "Glycémie", "NFS", "Recherche d'œdèmes"]),
    "meningite_bacterienne": ("Neurologie", 40, ["Ponction lombaire en urgence", "Hémocultures", "NFS, CRP"]),
    "mpox": ("Infectiologie", 15, ["PCR mpox sur lésion", "Isolement du patient"]),
    "paludisme_grave": ("Infectiologie", 40, ["Goutte épaisse / frottis (parasitémie)", "Glycémie", "NFS, plaquettes", "Créatinine, lactates"]),
    "paludisme_simple": ("Infectiologie", 8, ["TDR paludisme / goutte épaisse", "NFS"]),
    "pneumonie": ("Pneumologie", 20, ["Radiographie thoracique", "NFS, CRP", "Saturation en oxygène"]),
    "rougeole": ("Pédiatrie", 15, ["Sérologie rougeole (IgM)", "Isolement, déclaration"]),
    "schistosomiase": ("Infectiologie", 8, ["Recherche d'œufs dans les urines / selles", "Échographie vésicale"]),
    "shigellose": ("Gastro-entérologie", 15, ["Coproculture", "NFS", "Ionogramme"]),
    "trypanosomiase_africaine": ("Infectiologie", 15, ["CATT / sérologie", "Recherche de trypanosomes (sang, ganglion)", "Ponction lombaire (stade)"]),
    "tuberculose_pulmonaire": ("Pneumologie", 15, ["Bacilloscopie / GeneXpert", "Radiographie thoracique", "Test VIH"]),
    "vih_sida_symptomatique": ("Infectiologie", 15, ["Test VIH de confirmation", "CD4, charge virale", "Recherche d'infections opportunistes"]),
}

EXAM_LABELS = {
    "tdr_paludisme": "TDR paludisme",
    "bacilloscopie_bk": "bacilloscopie (BK)",
    "test_vih": "test VIH",
    "widal": "Widal",
    "bandelette_nitrites": "bandelette urinaire (nitrites)",
    "hemoglobine_g_dl": "hémoglobine",
    "globules_blancs_g_l": "globules blancs",
    "glycemie_g_l": "glycémie",
    "perimetre_brachial_mm": "périmètre brachial",
}

_NUMBER_WORDS = {"un": 1, "une": 1, "deux": 2, "trois": 3, "quatre": 4, "cinq": 5, "six": 6, "sept": 7, "huit": 8, "dix": 10, "quinze": 15}
_UNIT_DAYS = {"h": 0, "heure": 0, "jour": 1, "j": 1, "semaine": 7, "sem": 7, "mois": 30, "an": 365}


def _symptom_duration(text: str) -> Optional[int]:
    match = re.search(
        r"(?:depuis|il y a|pendant|evoluant depuis|duree de)\s+(?:environ\s+|plus de\s+|presque\s+)?(\d+|un|une|deux|trois|quatre|cinq|six|sept|huit|dix|quinze)\s*(heures?|h|jours?|j|semaines?|sem|mois|ans?)\b",
        text,
    ) or re.search(r"\b(\d+)\s*(jours?|semaines?|mois)\b", text)
    if match:
        raw, unit = match.group(1), match.group(2)
        count = int(raw) if raw.isdigit() else _NUMBER_WORDS.get(raw, 1)
        unit_key = next((key for key in ("heure", "jour", "semaine", "sem", "mois", "an", "h", "j") if unit.startswith(key)), "jour")
        return min(3650, count * _UNIT_DAYS[unit_key])
    if re.search(r"\b(depuis hier|hier soir|hier)\b", text):
        return 1
    if re.search(r"\b(ce matin|aujourd hui|depuis quelques heures)\b", text):
        return 0
    return None


def _first_number(pattern: str, text: str) -> Optional[float]:
    match = re.search(pattern, text)
    if not match:
        return None
    try:
        return float(match.group(1).replace(",", "."))
    except ValueError:
        return None


def _bounded(value: Optional[float], low: float, high: float) -> Optional[float]:
    return value if value is not None and low <= value <= high else None


def _parse_number(value: Optional[str]) -> Optional[float]:
    if not value:
        return None
    match = re.search(r"\d+(?:[.,]\d+)?", str(value))
    return float(match.group().replace(",", ".")) if match else None


def vitals_from_text(text: str) -> VitalSigns:
    """Constantes écrites dans le texte libre (« SpO2 91 », « 39,5° », « FC 120 », « TA 90/60 », « FR 30 »)."""
    norm = _norm(text)
    bp = re.search(r"(?:\bta\b|\btension(?: arterielle)?|\bpa\b)\s*:?\s*=?\s*(\d{2,3})\s*/\s*(\d{2,3})", norm)
    temp = _first_number(r"(?:\btemperature|\btemp|\bt)\s*°?\s*:?\s*=?\s*(\d{2}(?:[.,]\d)?)", norm)
    if temp is None:
        temp = _first_number(r"(\d{2}(?:[.,]\d)?)\s*(?:°|degres)", norm)
    return VitalSigns(
        oxygen_saturation=(m.group(1) if (m := re.search(r"\b(?:spo2|sat(?:uration)?(?: en o2| o2| en oxygene)?)\s*:?\s*(\d{2,3})", norm)) else None),
        temperature=str(temp) if temp is not None and 30 <= temp <= 45 else None,
        heart_rate=(m.group(1) if (m := re.search(r"(?:\bfc\b|pouls|frequence cardiaque)\s*:?\s*(\d{2,3})", norm)) else None),
        respiratory_rate=(m.group(1) if (m := re.search(r"(?:\bfr\b|frequence respiratoire)\s*:?\s*(\d{1,3})", norm)) else None),
        blood_pressure=f"{bp.group(1)}/{bp.group(2)}" if bp else None,
    )


def _merge_vitals(explicit: Optional[VitalSigns], parsed: VitalSigns) -> VitalSigns:
    """Les constantes saisies dans les champs dédiés priment sur celles lues dans le texte."""
    merged = parsed.model_dump()
    for key, value in (explicit.model_dump() if explicit else {}).items():
        if value not in (None, ""):
            merged[key] = value
    return VitalSigns(**merged)


def _exam_text(raw: Optional[str]) -> str:
    """Les examens arrivent soit en texte, soit en JSON (liste d'objets saisis par l'établissement)."""
    if not raw:
        return ""
    try:
        items = json.loads(raw)
    except (TypeError, ValueError):
        return raw
    if isinstance(items, list):
        return " ; ".join(" ".join(str(v) for v in item.values() if v) if isinstance(item, dict) else str(item) for item in items)
    return raw


def _test_result(text: str, patterns: str) -> Optional[str]:
    match = re.search(r"(?:" + patterns + r")[^;\n]{0,30}?\b(positi|negati)", text)
    if not match:
        return None
    return "positif" if match.group(1) == "positi" else "negatif"


def _exams(text: str) -> Dict[str, object]:
    exams: Dict[str, object] = {
        "tdr_paludisme": _test_result(text, r"tdr|goutte epaisse|\bge\b|frottis|paludisme"),
        "bacilloscopie_bk": _test_result(text, r"bacilloscopie|\bbk\b|genexpert|crachats"),
        "test_vih": _test_result(text, r"vih|hiv|serologie vih|test vih"),
        "widal": _test_result(text, r"widal"),
        "bandelette_nitrites": _test_result(text, r"nitrite|bandelette"),
        "hemoglobine_g_dl": _bounded(_first_number(r"(?:\bhb\b|hemoglobine|hgb)\s*:?\s*(?:a\s*)?(\d+(?:[.,]\d+)?)", text), 1, 25),
        "globules_blancs_g_l": _bounded(_first_number(r"(?:\bgb\b|globules blancs|leucocytes)\s*:?\s*(?:a\s*)?(\d+(?:[.,]\d+)?)", text), 0.1, 100),
        "perimetre_brachial_mm": _bounded(_first_number(r"(?:\bpb\b|perimetre brachial|muac)\s*:?\s*(\d+(?:[.,]\d+)?)", text), 50, 400),
    }
    glucose = _first_number(r"(?:glycemie|glucose)\s*(?:a jeun)?\s*:?\s*(\d+(?:[.,]\d+)?)", text)
    if glucose is not None and glucose > 10:  # saisie en mg/dL → g/L
        glucose = glucose / 100
    exams["glycemie_g_l"] = _bounded(glucose, 0.1, 10)
    return {key: value for key, value in exams.items() if value is not None}


def _sex(gender: Optional[str], pregnant: bool) -> Optional[str]:
    value = _norm(gender).strip()
    if value in ("f", "femme", "female", "feminin", "fille"):
        return "F"
    if value in ("m", "h", "homme", "male", "masculin", "garcon"):
        return "M"
    return "F" if pregnant else None


def _zone(case: ClinicalCase, text: str) -> Tuple[str, bool]:
    if case.zone:
        return case.zone, False
    for zone, patterns in (
        ("lacustre", [r"lacustre", r"bord du (lac|fleuve)", r"pecheur"]),
        ("montagneuse", [r"montagn"]),
        ("rurale", [r"rural", r"village", r"campagne", r"brousse"]),
        ("urbaine", [r"urbain", r"en ville"]),
    ):
        if any(re.search(r"(?<![a-z])" + p, text) for p in patterns):
            return zone, False
    return settings.AI_DEFAULT_ZONE, True


def _season(now: Optional[datetime] = None) -> str:
    month = (now or datetime.now(timezone.utc)).month
    dry = {int(m) for m in settings.AI_DRY_SEASON_MONTHS.split(",") if m.strip().isdigit()}
    return "seche" if month in dry else "pluies"


def build_dossier(case: ClinicalCase, now: Optional[datetime] = None) -> Tuple[dict, List[str], List[str]]:
    """
    Construit le `DossierPatient` attendu par l'API.
    Renvoie (dossier, signes reconnus lisibles, hypothèses de saisie appliquées).
    """
    exam_raw = _exam_text(case.exams)
    clinical_text = _norm(" ".join(filter(None, [case.symptoms, case.observations])))
    # Les résultats d'examens sont exclus du contexte : « test VIH négatif » n'est pas un antécédent.
    full_text = _norm(" ".join(filter(None, [case.symptoms, case.observations, case.chronic_conditions, case.current_medications])))
    clinical_clauses = _clauses(clinical_text)
    full_clauses = _clauses(full_text)
    assumptions: List[str] = []
    signals: List[str] = []

    symptoms = {key: _mentions(clinical_clauses, patterns) for key, (_, patterns) in SYMPTOMS.items()}
    # Cohérence : une forme particulière implique la forme générale.
    if symptoms["diarrhee_aqueuse_abondante"] or symptoms["diarrhee_sanglante"]:
        symptoms["diarrhee"] = True
    if symptoms["eruption_vesiculopustuleuse"]:
        symptoms["eruption_maculopapuleuse"] = _mentions(clinical_clauses, ["maculo", "exanthem", "boutons rouges", "taches rouges"])
    if symptoms["amaigrissement_severe"]:
        symptoms["perte_poids"] = True
    if symptoms["sueurs_nocturnes"]:
        symptoms["sueurs"] = True
    if symptoms["toux_chronique"]:
        symptoms["toux"] = True

    context = {key: _mentions(full_clauses, patterns, trailing_negation=True) for key, (_, patterns) in CONTEXT.items()}

    # Démographie (obligatoire pour le modèle).
    age = case.age
    if age is None:
        age = settings.AI_DEFAULT_AGE
        assumptions.append(f"Âge non renseigné : {age} ans retenu par défaut")
    sex = _sex(case.gender, context["grossesse"])
    if sex is None:
        sex = "M"
        assumptions.append("Sexe non renseigné : masculin retenu par défaut")
    if sex == "M":
        context["grossesse"] = False
    duration = case.symptom_duration_days if case.symptom_duration_days is not None else _symptom_duration(clinical_text)
    if duration is None:
        duration = settings.AI_DEFAULT_SYMPTOM_DAYS
        assumptions.append(f"Durée des symptômes non précisée : {duration} jour(s) retenu(s)")
    if symptoms["toux"] and duration >= 14:
        symptoms["toux_chronique"] = True
    zone, zone_default = _zone(case, full_text)
    if zone_default:
        assumptions.append(f"Zone de résidence non précisée : « {zone} » retenue")

    # Constantes : champs dédiés, sinon lues dans le texte ; hors bornes du modèle → ignorées.
    vitals = _merge_vitals(case.vitals, vitals_from_text(" ".join(filter(None, [case.symptoms, case.observations]))))
    systolic = diastolic = None
    if vitals.blood_pressure and "/" in vitals.blood_pressure:
        parts = vitals.blood_pressure.split("/")
        systolic, diastolic = _parse_number(parts[0]), _parse_number(parts[1])
    signes_vitaux = {
        "temperature": _bounded(_parse_number(vitals.temperature), 30, 45),
        "frequence_cardiaque": _bounded(_parse_number(vitals.heart_rate), 20, 250),
        "frequence_respiratoire": _bounded(_parse_number(vitals.respiratory_rate), 4, 100),
        "tension_systolique": _bounded(systolic, 40, 300),
        "tension_diastolique": _bounded(diastolic, 20, 200),
        "saturation_o2": _bounded(_parse_number(vitals.oxygen_saturation), 50, 100),
    }
    signes_vitaux = {key: value for key, value in signes_vitaux.items() if value is not None}
    if signes_vitaux.get("temperature", 0) >= 38:
        symptoms["fievre"] = True

    examens = _exams(_norm(exam_raw + " " + " ".join(filter(None, [case.symptoms, case.observations]))))

    signals.extend(label for key, (label, _) in SYMPTOMS.items() if symptoms[key])
    signals.extend(label for key, (label, _) in CONTEXT.items() if context[key])
    signals.extend(
        {
            "temperature": "Température",
            "frequence_cardiaque": "Fréquence cardiaque",
            "frequence_respiratoire": "Fréquence respiratoire",
            "tension_systolique": "Tension artérielle",
            "saturation_o2": "SpO2",
        }[key]
        for key in signes_vitaux
        if key != "tension_diastolique"
    )
    signals.extend(f"Examen : {EXAM_LABELS.get(key, key)}" for key in examens)

    dossier = {
        "demographie": {
            "age": float(age),
            "sexe": sex,
            "zone": zone,
            "saison": _season(now),
            "duree_symptomes_jours": int(duration),
        },
        "contexte": context,
        "signes_vitaux": signes_vitaux,
        "symptomes": symptoms,
        "examens": examens,
    }
    return dossier, signals, assumptions


def has_clinical_signal(dossier: dict) -> bool:
    """Sans aucun symptôme, constante ni examen, le modèle n'a rien d'informatif à analyser."""
    return any(dossier["symptomes"].values()) or bool(dossier["signes_vitaux"]) or bool(dossier["examens"])


def _rationale(factors: List[_Factor]) -> List[str]:
    arrow = {"augmente": "↑", "diminue": "↓"}
    lines = []
    for f in factors[:5]:
        if "=" in f.variable:  # modalité d'une variable catégorielle (« TDR paludisme : positif »)
            text = f.libelle if f.valeur == "oui" else f"{f.libelle} (non)"
        else:
            text = f"{f.libelle} : {f.valeur}"
        lines.append(f"{arrow[f.effet]} {text}")
    return lines


def to_prediction(case: ClinicalCase, dossier: dict, signals: List[str], assumptions: List[str], reply: ReponsePrediagnostic) -> Prediction:
    hypotheses: List[Hypothesis] = []
    exams: List[str] = []
    disease_severity = 0.0
    for index, disease in enumerate(reply.top3[:3]):
        specialty, severity, disease_exams = DISEASES.get(disease.maladie, (None, 5, []))
        rationale = _rationale(reply.variables_influentes) if index == 0 else []
        hypotheses.append(
            Hypothesis(
                condition=disease.libelle,
                probability=round(disease.probabilite, 4),
                rationale=rationale or ["Probabilité estimée par le modèle MedIA"],
                specialty=specialty,
            )
        )
        disease_severity += disease.probabilite * severity
        if disease.probabilite >= 0.05 or index == 0:
            exams.extend(e for e in disease_exams if e not in exams)
    if not exams:
        exams = ["Examen clinique complet", "NFS, CRP"]

    extra_flags = [label for key, label in SYMPTOM_RED_FLAGS.items() if dossier["symptomes"].get(key)]
    red_flags, vitals_alerts, base_risk = assess_severity(case, extra_flags=extra_flags)
    risk = max(0, min(100, round(base_risk + disease_severity)))
    level, label, priority = triage_from_risk(risk)

    # Confiance : incertitude signalée par le modèle, sinon probabilité max et part de valeurs par défaut.
    if reply.incertain:
        confidence = "faible"
    elif reply.probabilite_max >= 0.8 and len(assumptions) <= 1:
        confidence = "élevée"
    else:
        confidence = "moyenne"

    lead = hypotheses[0] if hypotheses else None
    summary = (
        f"Triage {level}/5 ({label.lower()}), score de risque {risk}/100. "
        + (f"Hypothèse principale du modèle : {lead.condition} ({round(lead.probability * 100)} %)." if lead else "Aucune hypothèse.")
        + (" Résultat incertain : probabilité maximale sous le seuil du modèle, à interpréter avec prudence." if reply.incertain else "")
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
        model=f"MedIA Care v{reply.version_modele}",
        simulated=False,
        disclaimer=reply.avertissement,
        uncertain=reply.incertain,
        model_status=reply.statut,
        influential_factors=[
            InfluentialFactor(label=f.libelle, value=f.valeur, contribution=f.contribution, effect=f.effet)
            for f in reply.variables_influentes
        ],
        input_signals=signals,
        assumptions=assumptions,
    )
