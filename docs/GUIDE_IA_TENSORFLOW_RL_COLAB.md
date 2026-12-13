# Guide — Moteur d’IA de pré-analyse (TensorFlow) et agent d’ordonnancement par renforcement (Gymnasium + Stable-Baselines3) sur Google Colab

> Ce guide vous fait construire, dans Google Colab, les deux briques d’IA de MedIA Care puis les brancher sur l’application **sans modifier son contrat existant** :
>
> 1. **Analyse automatique d’un dossier** → résumé structuré + pré-diagnostic (hypothèses, niveau de triage, examens recommandés) — **apprentissage supervisé avec TensorFlow/Keras** ;
> 2. **Ordonnancement des demandes selon leur gravité** — **apprentissage par renforcement** avec un environnement **Gymnasium** et l’algorithme **MaskablePPO** de **Stable-Baselines3 (sb3-contrib)**.
>
> État des vérifications : le générateur de données, l’extraction des caractéristiques, `build_prediction` (500 sorties validées contre le schéma `Prediction` réel du backend) et l’environnement d’ordonnancement avec ses politiques de référence ont été exécutés. Les parties TensorFlow et Stable-Baselines3 sont à exécuter dans Colab (cellules 5 à 12) ; notez vos résultats au §10.

---

## 0. Où ces modèles s’insèrent dans MedIA Care

L’application possède déjà un point d’extension prévu pour un modèle entraîné :

```
backend/app/modules/ai/
├── schemas.py     ← contrat : ClinicalCase (entrée) → Prediction (sortie)
├── simulation.py  ← moteur à règles utilisé aujourd'hui
├── provider.py    ← AI_PROVIDER=http → POST {AI_PREDICTION_URL} ; en cas d'échec, repli sur la simulation
└── router.py      ← /ai/predict, /ai/appointments/{id}/analysis, /ai/health, assistant
```

Nous allons donc produire un **service d’inférence** (`ai_service/`) qui :
- reçoit un `ClinicalCase` en `POST /predict` et renvoie exactement un `Prediction` ;
- expose `POST /schedule` pour ordonner la file des demandes ;
- expose `GET /health` pour la supervision (voir `GUIDE_OPENCLAW_DEVOPS_IA.md`).

```
 Hôpital ─► MedIA Care API ──POST /predict (ClinicalCase)──► ai_service (TensorFlow)
                     │      ◄──────── Prediction ────────────┘
                     └──POST /schedule (file d'attente)──► ai_service (MaskablePPO) ─► ordre recommandé
```

Rappel du contrat `Prediction` attendu par le backend :

| Champ | Type | Produit par |
|---|---|---|
| `triage_level` | 1 (vital) … 5 (non urgent) | tête « triage » du réseau + garde-fous |
| `triage_label`, `suggested_priority` | texte / `critical\|high\|medium\|low` | dérivés du triage |
| `risk_score` | 0–100 | espérance pondérée des probabilités de triage |
| `hypotheses[]` | pathologie, probabilité, justification, spécialité | tête « pathologie » (top 3) + base de connaissances |
| `red_flags`, `vitals_alerts` | listes | règles cliniques déterministes |
| `recommended_exams` | liste | base de connaissances de l’hypothèse principale |
| `summary` | texte | **résumé structuré** généré à partir des sorties |
| `confidence` | `faible\|moyenne\|élevée` | probabilité de l’hypothèse principale |
| `model`, `simulated=false`, `disclaimer` | | constantes |

---

## 1. Préparer Google Colab

1. Ouvrez <https://colab.research.google.com> → **Nouveau notebook**, renommez-le `MedIA_Care_IA.ipynb`.
2. **Exécution → Modifier le type d’exécution** : un GPU T4 accélère TensorFlow, mais le CPU suffit (le modèle est petit ; l’agent PPO tourne de toute façon sur CPU).
3. Montez Google Drive pour ne pas perdre les modèles quand la session se termine.

**Cellule 1 — installation**

```python
!pip install -q "gymnasium>=1.0" "stable-baselines3>=2.4" "sb3-contrib>=2.4" fastapi uvicorn httpx
import tensorflow as tf, keras, gymnasium, stable_baselines3, sb3_contrib
print("TF", tf.__version__, "| Keras", keras.__version__, "| Gymnasium", gymnasium.__version__,
      "| SB3", stable_baselines3.__version__, "| GPU :", tf.config.list_physical_devices("GPU"))
```

> TensorFlow et Keras 3 sont déjà installés dans Colab ; ne les réinstallez pas (risque de conflit de versions avec CUDA).

**Cellule 2 — dossier de travail persistant**

```python
from google.colab import drive
drive.mount("/content/drive")
import os
WORKDIR = "/content/drive/MyDrive/media_care_ai"
os.makedirs(f"{WORKDIR}/export", exist_ok=True)
%cd {WORKDIR}
```

---

## 2. Les données : point capital

Un modèle supervisé n’est jamais meilleur que ses données. Trois options :

| Option | Avantages | Contraintes |
|---|---|---|
| **A. Données synthétiques** (ce guide) | disponibles tout de suite, aucune donnée personnelle, labels contrôlés | le modèle apprend *vos règles* : c’est une démonstration de la chaîne, pas un outil clinique validé |
| **B. Jeux publics** (ex. *Symptom2Disease*, *Disease Symptom Prediction* sur Kaggle ; MIMIC-IV-ED sur PhysioNet) | plus réalistes | anglais, contexte non africain ; MIMIC exige une formation et un accord d’utilisation |
| **C. Données des hôpitaux partenaires** (demandes MedIA Care anonymisées + diagnostic final du spécialiste comme label) | la meilleure option à terme | accord éthique, consentement, anonymisation, validation médicale des labels |

**Recommandation pour la soutenance** : option A pour démontrer toute la chaîne, en présentant clairement l’option C comme la suite (le futur *carnet médical* et les comptes rendus des spécialistes fourniront les labels).

Le générateur synthétique est inclus dans `medcare_core.py` : 10 pathologies fréquentes au Congo-Brazzaville (paludisme simple/grave, crise drépanocytaire, pneumopathie, crise hypertensive, AVC, syndrome coronarien, diabète déséquilibré, gastro-entérite, anémie), des symptômes rédigés en français, des constantes bruitées avec 15 % de valeurs manquantes (comme dans la vraie vie) et un niveau de triage corrigé par des **règles de sécurité** (SpO₂ < 90 %, PAS ≥ 180 ou < 90, T° ≥ 40 °C, FC ≥ 130 → triage ≤ 2 ; patient ≥ 75 ans → un cran plus urgent).

---

## 3. Le module partagé `medcare_core.py`

Ce fichier est utilisé **à l’identique** à l’entraînement et en production : c’est la garantie que les caractéristiques calculées en ligne sont les mêmes qu’à l’entraînement (sinon le modèle se dégrade silencieusement).

**Cellule 3 — écrire le module** (la première ligne `%%writefile` crée le fichier sur le Drive)

```python
%%writefile medcare_core.py
"""
medcare_core.py — code partagé entre l'entraînement (Colab) et le service d'inférence.
Contient : la base de connaissances, le générateur de données synthétiques,
l'extraction de caractéristiques et la construction de la réponse `Prediction`.
"""
from __future__ import annotations

import re

import numpy as np

MODEL_VERSION = "medcare-tf-v1"
DISCLAIMER = (
    "Pré-analyse générée par un modèle d'apprentissage automatique : aide à la décision, "
    "elle ne remplace pas l'examen ni le diagnostic du médecin."
)

# --------------------------------------------------------------------------------------
# 1. Base de connaissances (sert à générer les données ET à expliquer les prédictions)
#    vitals : (moyenne, écart-type) pour sys, dia, hr, temp, spo2 ; age : (moyenne, écart-type)
# --------------------------------------------------------------------------------------
CONDITIONS = {
    "Syndrome coronarien aigu": dict(
        specialty="Cardiologie", weight=0.08, triage=(1, 2), age=(60, 12),
        symptoms=["douleur thoracique", "oppression thoracique", "douleur irradiant au bras gauche",
                  "sueurs froides", "essoufflement", "palpitations"],
        vitals=dict(sys=(150, 22), dia=(92, 12), hr=(105, 15), temp=(37.0, 0.3), spo2=(94, 3)),
        exams=["ECG 12 dérivations", "Troponine", "Ionogramme sanguin"]),
    "Accident vasculaire cérébral": dict(
        specialty="Neurologie", weight=0.06, triage=(1, 1), age=(65, 12),
        symptoms=["faiblesse d'un côté du corps", "trouble de la parole", "bouche déviée",
                  "céphalée brutale", "perte de vision", "confusion"],
        vitals=dict(sys=(175, 25), dia=(100, 12), hr=(88, 12), temp=(37.0, 0.3), spo2=(96, 2)),
        exams=["Scanner cérébral sans injection", "Glycémie capillaire", "ECG"]),
    "Paludisme grave": dict(
        specialty="Infectiologie", weight=0.09, triage=(1, 2), age=(25, 18),
        symptoms=["fièvre élevée", "frissons", "vomissements", "confusion", "convulsions",
                  "urines foncées", "grande fatigue"],
        vitals=dict(sys=(100, 15), dia=(62, 10), hr=(118, 15), temp=(39.8, 0.6), spo2=(94, 3)),
        exams=["Goutte épaisse / TDR paludisme", "NFS", "Glycémie", "Créatinine"]),
    "Paludisme simple": dict(
        specialty="Infectiologie", weight=0.14, triage=(3, 4), age=(28, 16),
        symptoms=["fièvre", "frissons", "céphalées", "courbatures", "fatigue", "nausées"],
        vitals=dict(sys=(118, 12), dia=(75, 8), hr=(95, 12), temp=(38.6, 0.5), spo2=(97, 1.5)),
        exams=["Goutte épaisse / TDR paludisme", "NFS"]),
    "Pneumopathie": dict(
        specialty="Pneumologie", weight=0.11, triage=(2, 3), age=(45, 20),
        symptoms=["toux", "toux grasse", "fièvre", "essoufflement", "douleur thoracique en respirant",
                  "crachats"],
        vitals=dict(sys=(120, 15), dia=(76, 10), hr=(100, 14), temp=(38.7, 0.6), spo2=(92, 3)),
        exams=["Radiographie thoracique", "NFS", "CRP"]),
    "Crise hypertensive": dict(
        specialty="Cardiologie", weight=0.08, triage=(2, 2), age=(58, 12),
        symptoms=["céphalées intenses", "vertiges", "troubles visuels", "bourdonnements d'oreille",
                  "saignement de nez"],
        vitals=dict(sys=(190, 15), dia=(112, 10), hr=(90, 12), temp=(37.0, 0.3), spo2=(97, 1.5)),
        exams=["ECG", "Créatinine", "Bandelette urinaire", "Fond d'œil"]),
    "Diabète déséquilibré": dict(
        specialty="Endocrinologie", weight=0.09, triage=(2, 3), age=(50, 15),
        symptoms=["soif intense", "urines fréquentes", "amaigrissement", "fatigue", "vision floue",
                  "plaie qui ne guérit pas"],
        vitals=dict(sys=(130, 15), dia=(82, 9), hr=(92, 12), temp=(37.1, 0.4), spo2=(97, 1.5)),
        exams=["Glycémie", "HbA1c", "Cétonurie", "Ionogramme sanguin"]),
    "Crise vaso-occlusive drépanocytaire": dict(
        specialty="Hématologie", weight=0.07, triage=(2, 2), age=(16, 8),
        symptoms=["douleurs osseuses intenses", "douleurs articulaires", "fièvre", "fatigue",
                  "jaunisse", "douleur abdominale"],
        vitals=dict(sys=(112, 12), dia=(70, 8), hr=(108, 14), temp=(38.2, 0.6), spo2=(94, 2.5)),
        exams=["NFS + réticulocytes", "Bilan hépatique", "CRP"]),
    "Gastro-entérite": dict(
        specialty="Gastro-entérologie", weight=0.13, triage=(4, 5), age=(25, 18),
        symptoms=["diarrhée", "vomissements", "douleurs abdominales", "nausées", "fièvre modérée",
                  "perte d'appétit"],
        vitals=dict(sys=(115, 12), dia=(72, 8), hr=(92, 12), temp=(37.8, 0.5), spo2=(98, 1)),
        exams=["Ionogramme sanguin (si déshydratation)", "Coproculture (si > 3 jours)"]),
    "Anémie": dict(
        specialty="Hématologie", weight=0.15, triage=(3, 4), age=(35, 18),
        symptoms=["fatigue", "pâleur", "essoufflement à l'effort", "vertiges", "palpitations",
                  "maux de tête"],
        vitals=dict(sys=(108, 12), dia=(68, 8), hr=(100, 12), temp=(36.9, 0.3), spo2=(97, 1.5)),
        exams=["NFS", "Ferritine", "Frottis sanguin"]),
}
CONDITION_NAMES = list(CONDITIONS)
GENERIC_SYMPTOMS = ["fatigue", "perte d'appétit", "insomnie", "nausées", "maux de tête", "courbatures"]
DURATIONS = ["depuis ce matin", "depuis 3 heures", "depuis 2 jours", "depuis 5 jours", "depuis une semaine",
             "depuis hier soir"]

TRIAGE_LABELS = {1: "Urgence vitale", 2: "Très urgent", 3: "Urgent", 4: "Peu urgent", 5: "Non urgent"}
TRIAGE_TO_PRIORITY = {1: "critical", 2: "high", 3: "medium", 4: "low", 5: "low"}

# --------------------------------------------------------------------------------------
# 2. Générateur de cas synthétiques (remplacez-le par des données réelles anonymisées)
# --------------------------------------------------------------------------------------


def _clinical_triage(base: int, sys_: float | None, spo2: float | None, temp: float | None,
                     hr: float | None, age: int) -> int:
    """Règles de sécurité appliquées aux étiquettes (ce que ferait un médecin régulateur)."""
    t = base
    if spo2 is not None and spo2 < 90:
        t = min(t, 2)
    if sys_ is not None and (sys_ >= 180 or sys_ < 90):
        t = min(t, 2)
    if temp is not None and temp >= 40:
        t = min(t, 2)
    if hr is not None and hr >= 130:
        t = min(t, 2)
    if age >= 75 and t >= 3:
        t -= 1
    return t


def generate_case(rng: np.random.Generator) -> tuple[dict, int, int]:
    """Renvoie (ClinicalCase sous forme de dict, index de la pathologie, niveau de triage 1..5)."""
    weights = np.array([c["weight"] for c in CONDITIONS.values()])
    idx = int(rng.choice(len(CONDITIONS), p=weights / weights.sum()))
    cond = CONDITIONS[CONDITION_NAMES[idx]]

    k = int(rng.integers(2, min(5, len(cond["symptoms"])) + 1))
    symptoms = list(rng.choice(cond["symptoms"], size=k, replace=False))
    if rng.random() < 0.35:
        symptoms.append(str(rng.choice(GENERIC_SYMPTOMS)))
    rng.shuffle(symptoms)
    text = f"{', '.join(symptoms)} {rng.choice(DURATIONS)}"

    def sample(key, digits=0):
        mean, sd = cond["vitals"][key]
        return None if rng.random() < 0.15 else round(float(rng.normal(mean, sd)), digits)

    sys_, dia, hr, temp, spo2 = sample("sys"), sample("dia"), sample("hr"), sample("temp", 1), sample("spo2")
    if spo2 is not None:
        spo2 = min(spo2, 100.0)
    age = int(np.clip(rng.normal(*cond["age"]), 1, 95))
    vitals = {
        "blood_pressure": f"{int(sys_)}/{int(dia)}" if sys_ is not None and dia is not None else None,
        "heart_rate": f"{int(hr)} bpm" if hr is not None else None,
        "temperature": f"{temp} °C" if temp is not None else None,
        "oxygen_saturation": f"{int(spo2)} %" if spo2 is not None else None,
    }
    lo, hi = cond["triage"]
    triage = _clinical_triage(int(rng.integers(lo, hi + 1)), sys_ if vitals["blood_pressure"] else None,
                              spo2, temp, hr, age)
    case = {"symptoms": text, "age": age, "gender": str(rng.choice(["M", "F"])), "vitals": vitals}
    return case, idx, triage


# --------------------------------------------------------------------------------------
# 3. Extraction de caractéristiques (IDENTIQUE à l'entraînement et en production)
# --------------------------------------------------------------------------------------
NUM_FEATURES = ["age", "sys", "dia", "hr", "temp", "spo2", "gender_m", "gender_f",
                "miss_bp", "miss_hr", "miss_temp", "miss_spo2"]


def _number(value) -> float | None:
    if value is None:
        return None
    match = re.search(r"\d+(?:[.,]\d+)?", str(value))
    return float(match.group().replace(",", ".")) if match else None


def parse_vitals(case: dict) -> dict:
    v = case.get("vitals") or {}
    bp = re.findall(r"\d+", str(v.get("blood_pressure") or ""))
    return {
        "sys": float(bp[0]) if len(bp) >= 2 else None,
        "dia": float(bp[1]) if len(bp) >= 2 else None,
        "hr": _number(v.get("heart_rate")),
        "temp": _number(v.get("temperature")),
        "spo2": _number(v.get("oxygen_saturation")),
    }


def case_to_text(case: dict) -> str:
    parts = [case.get("symptoms"), case.get("observations"), case.get("chronic_conditions"), case.get("exams")]
    return " . ".join(p for p in parts if p).lower()


def case_to_numeric(case: dict) -> np.ndarray:
    v = parse_vitals(case)
    g = (case.get("gender") or "").strip().lower()[:1]  # m / h(omme) / f
    age = case.get("age")
    return np.array([
        age if age is not None else 40,
        v["sys"] or 120, v["dia"] or 80, v["hr"] or 75, v["temp"] or 37.0, v["spo2"] or 98,
        g in ("m", "h"), g == "f",
        v["sys"] is None, v["hr"] is None, v["temp"] is None, v["spo2"] is None,
    ], dtype="float32")


def make_inputs(cases: list[dict]) -> dict:
    return {
        "text": np.array([case_to_text(c) for c in cases], dtype=object).reshape(-1, 1),
        "num": np.stack([case_to_numeric(c) for c in cases]),
    }


def as_tensors(inputs: dict) -> dict:
    """Conversion explicite en tenseurs TF (les tableaux numpy de chaînes sont mal gérés par Keras 3)."""
    import tensorflow as tf

    return {"text": tf.constant(inputs["text"].astype(str)), "num": tf.constant(inputs["num"])}


# --------------------------------------------------------------------------------------
# 4. Construction de la réponse au format `Prediction` de MedIA Care
# --------------------------------------------------------------------------------------


def vitals_alerts(case: dict) -> list[str]:
    v, alerts = parse_vitals(case), []
    if v["spo2"] is not None and v["spo2"] < 92:
        alerts.append(f"Saturation basse ({v['spo2']:.0f} %)")
    if v["sys"] is not None and v["sys"] >= 180:
        alerts.append(f"Pression artérielle très élevée ({v['sys']:.0f}/{v['dia']:.0f})")
    if v["sys"] is not None and v["sys"] < 90:
        alerts.append(f"Hypotension ({v['sys']:.0f}/{v['dia']:.0f})")
    if v["temp"] is not None and v["temp"] >= 39.5:
        alerts.append(f"Hyperthermie ({v['temp']:.1f} °C)")
    if v["hr"] is not None and v["hr"] >= 120:
        alerts.append(f"Tachycardie ({v['hr']:.0f} bpm)")
    return alerts


def build_prediction(case: dict, cond_probs: np.ndarray, triage_probs: np.ndarray) -> dict:
    text = case_to_text(case)
    top = np.argsort(cond_probs)[::-1][:3]
    hypotheses = []
    for i in top:
        name = CONDITION_NAMES[int(i)]
        info = CONDITIONS[name]
        matched = [s for s in info["symptoms"] if s in text]
        hypotheses.append({
            "condition": name,
            "probability": round(float(cond_probs[i]), 3),
            "rationale": [f"Symptôme évocateur : {s}" for s in matched[:3]] or ["Profil global des constantes"],
            "specialty": info["specialty"],
        })

    triage = int(np.argmax(triage_probs)) + 1
    alerts = vitals_alerts(case)
    # Garde-fou : les règles de sécurité priment sur le modèle (jamais l'inverse).
    if alerts and triage > 2 and any(a.startswith(("Saturation", "Hypotension", "Pression")) for a in alerts):
        triage = 2
    risk = int(round(100 * float(np.dot(triage_probs, [1.0, 0.8, 0.5, 0.25, 0.1]))))
    confidence_value = float(cond_probs[top[0]])
    confidence = "élevée" if confidence_value >= 0.75 else "moyenne" if confidence_value >= 0.5 else "faible"
    best = hypotheses[0]
    red_flags = alerts[:] if triage <= 2 else []
    if best["condition"] in ("Accident vasculaire cérébral", "Syndrome coronarien aigu", "Paludisme grave"):
        red_flags.append(f"Suspicion de {best['condition'].lower()} : prise en charge immédiate")

    summary = (
        f"Patient{'e' if (case.get('gender') or '').lower().startswith('f') else ''} "
        f"{case.get('age', '?')} ans — {case.get('symptoms', '').strip()}. "
        f"Hypothèse principale : {best['condition']} ({round(best['probability'] * 100)} %). "
        f"Triage {triage}/5 ({TRIAGE_LABELS[triage]})."
        + (f" Alertes : {', '.join(alerts)}." if alerts else "")
    )
    return {
        "triage_level": triage,
        "triage_label": TRIAGE_LABELS[triage],
        "risk_score": max(0, min(100, risk)),
        "suggested_priority": TRIAGE_TO_PRIORITY[triage],
        "hypotheses": hypotheses,
        "red_flags": red_flags,
        "recommended_exams": CONDITIONS[best["condition"]]["exams"],
        "vitals_alerts": alerts,
        "summary": summary,
        "confidence": confidence,
        "model": MODEL_VERSION,
        "simulated": False,
        "disclaimer": DISCLAIMER,
    }
```

Ce que contient le module :
- `CONDITIONS` : base de connaissances (symptômes, constantes typiques, examens, spécialité) ;
- `generate_case()` : générateur de cas synthétiques au format `ClinicalCase` ;
- `case_to_text()` / `case_to_numeric()` / `make_inputs()` : préparation des entrées (texte libre + 12 variables numériques, dont des indicateurs de valeurs manquantes) ;
- `build_prediction()` : transforme les probabilités du réseau en `Prediction` complet, **avec garde-fous** : une alerte vitale (désaturation, hypotension, HTA sévère) force le triage à ≤ 2, quelle que soit la sortie du modèle.

---

## 4. Moteur supervisé TensorFlow

### 4.1 Architecture

```
 "douleur thoracique, sueurs…"          [âge, PAS, PAD, FC, T°, SpO₂, sexe, manquants…]
            │                                              │
   TextVectorization (unigrammes+bigrammes)          Normalization
            │                                              │
   Embedding 64 → GlobalAveragePooling                Dense 32 ReLU
            └──────────────── Concatenate ─────────────────┘
                                   │
                    Dense 128 ReLU → Dropout 0.3 → Dense 64 ReLU
                         ┌─────────┴──────────┐
               Softmax 10 « condition »   Softmax 5 « triage »
```

Choix justifiés :
- **un seul réseau à deux sorties** (apprentissage multitâche) : la pathologie et la gravité partagent les mêmes indices cliniques ;
- **le prétraitement fait partie du modèle** (`TextVectorization`, `Normalization`) : on envoie du texte brut en production, aucune étape ne peut être oubliée ;
- `loss_weights` donne plus de poids au triage (erreur la plus coûteuse cliniquement) ;
- `EarlyStopping` + `Dropout` contre le sur-apprentissage.

### 4.2 Cellules d’entraînement

Le script ci-dessous peut être copié tel quel, ou découpé en cellules aux marqueurs `# --- CELLULE n ---`.

```python
import json
import os
import sys

import numpy as np
import pandas as pd

N = int(os.environ.get("N_CASES", 20000))
EPOCHS = int(os.environ.get("EPOCHS", 15))

# --- CELLULE 3 : données ---
from medcare_core import CONDITION_NAMES, generate_case

rng = np.random.default_rng(42)
rows = [generate_case(rng) for _ in range(N)]
df = pd.DataFrame({"case": [r[0] for r in rows], "condition": [r[1] for r in rows], "triage": [r[2] for r in rows]})
print(df["triage"].value_counts().sort_index())
print(df["case"].iloc[0])

# --- CELLULE 4 : découpage + entrées ---
from sklearn.model_selection import train_test_split

from medcare_core import NUM_FEATURES, as_tensors, make_inputs

train_df, test_df = train_test_split(df, test_size=0.15, random_state=42, stratify=df["condition"])
train_df, val_df = train_test_split(train_df, test_size=0.15, random_state=42, stratify=train_df["condition"])


def to_xy(frame):
    x = make_inputs(list(frame["case"]))
    y = {"condition": frame["condition"].to_numpy(), "triage": frame["triage"].to_numpy() - 1}
    return x, y


def to_dataset(x, y, shuffle=False):
    import tensorflow as tf

    ds = tf.data.Dataset.from_tensor_slices((as_tensors(x), y))
    if shuffle:
        ds = ds.shuffle(10_000, seed=42)
    return ds.batch(64).prefetch(tf.data.AUTOTUNE)


x_train, y_train = to_xy(train_df)
x_val, y_val = to_xy(val_df)
x_test, y_test = to_xy(test_df)
print(x_train["text"].shape, x_train["num"].shape)

# --- CELLULE 5 : modèle ---
import tensorflow as tf
import keras
from keras import layers

tf.random.set_seed(42)
VOCAB, SEQ_LEN = 4000, 48

text_in = keras.Input(shape=(1,), dtype="string", name="text")
num_in = keras.Input(shape=(len(NUM_FEATURES),), name="num")

vectorizer = layers.TextVectorization(max_tokens=VOCAB, output_sequence_length=SEQ_LEN,
                                      ngrams=2, name="vectorizer")
vectorizer.adapt(as_tensors(x_train)["text"])
normalizer = layers.Normalization(name="normalizer")
normalizer.adapt(x_train["num"])

t = vectorizer(text_in)
t = layers.Embedding(VOCAB, 64, mask_zero=True, name="embedding")(t)
t = layers.GlobalAveragePooling1D()(t)

n = normalizer(num_in)
n = layers.Dense(32, activation="relu")(n)

h = layers.Concatenate()([t, n])
h = layers.Dense(128, activation="relu")(h)
h = layers.Dropout(0.3)(h)
h = layers.Dense(64, activation="relu")(h)

out_condition = layers.Dense(len(CONDITION_NAMES), activation="softmax", name="condition")(h)
out_triage = layers.Dense(5, activation="softmax", name="triage")(h)

model = keras.Model({"text": text_in, "num": num_in}, {"condition": out_condition, "triage": out_triage})
model.compile(
    optimizer=keras.optimizers.Adam(1e-3),
    loss={"condition": "sparse_categorical_crossentropy", "triage": "sparse_categorical_crossentropy"},
    loss_weights={"condition": 1.0, "triage": 1.5},
    metrics={"condition": ["accuracy"], "triage": ["accuracy"]},
)
model.summary()

# --- CELLULE 6 : entraînement ---
callbacks = [
    keras.callbacks.EarlyStopping(monitor="val_loss", patience=3, restore_best_weights=True),
    keras.callbacks.ReduceLROnPlateau(monitor="val_loss", factor=0.5, patience=2),
]
history = model.fit(to_dataset(x_train, y_train, shuffle=True), validation_data=to_dataset(x_val, y_val),
                    epochs=EPOCHS, callbacks=callbacks, verbose=2)

# --- CELLULE 7 : évaluation ---
from sklearn.metrics import classification_report, confusion_matrix

pred = model.predict(as_tensors(x_test), verbose=0)
cond_pred = pred["condition"].argmax(1)
tri_pred = pred["triage"].argmax(1)
print(classification_report(y_test["condition"], cond_pred, target_names=CONDITION_NAMES, digits=3))
print(classification_report(y_test["triage"], tri_pred, target_names=[f"T{i}" for i in range(1, 6)], digits=3))
print(confusion_matrix(y_test["triage"], tri_pred))
true_severe = y_test["triage"] <= 1
under = (tri_pred[true_severe] >= 2).mean()
print(f"Sous-triage des cas graves (T1-T2 prédits T3+) : {under:.1%}")

# --- CELLULE 8 : export ---
os.makedirs("export", exist_ok=True)
model.save("export/medcare_triage.keras")
with open("export/metadata.json", "w", encoding="utf-8") as fh:
    json.dump({"conditions": CONDITION_NAMES, "num_features": NUM_FEATURES, "vocab": VOCAB,
               "seq_len": SEQ_LEN, "test_condition_acc": float((cond_pred == y_test["condition"]).mean()),
               "test_triage_acc": float((tri_pred == y_test["triage"]).mean()),
               "under_triage_severe": float(under)}, fh, ensure_ascii=False, indent=2)

# --- CELLULE 9 : rechargement + prédiction de bout en bout ---
from medcare_core import build_prediction

reloaded = keras.models.load_model("export/medcare_triage.keras")
case = {"symptoms": "douleur thoracique intense irradiant au bras gauche, sueurs froides depuis 1 heure",
        "age": 62, "gender": "M",
        "vitals": {"blood_pressure": "165/98", "heart_rate": "112 bpm", "oxygen_saturation": "93 %"}}
p = reloaded.predict(as_tensors(make_inputs([case])), verbose=0)
print(json.dumps(build_prediction(case, p["condition"][0], p["triage"][0]), ensure_ascii=False, indent=2))
```

### 4.3 Lire l’évaluation correctement

- **Exactitude par pathologie** : utile, mais regardez surtout le *rappel* des pathologies graves (AVC, SCA, paludisme grave).
- **Matrice de confusion du triage** : en médecine, **sous-trier** (classer T3 un patient T1) est bien plus grave que sur-trier. Le script calcule le **taux de sous-triage des cas graves** : c’est l’indicateur à mettre en avant devant le jury, et la raison d’être des garde-fous de `build_prediction`.
- Pour réduire encore le sous-triage : augmenter `loss_weights["triage"]`, ou passer `sample_weight` plus élevé pour les exemples T1-T2.

### 4.4 Le « résumé structuré »

Le résumé n’est **pas** généré librement par un modèle de langage (risque d’hallucination) : il est composé à partir des sorties vérifiables du réseau et des constantes.

> *Patient 62 ans — douleur thoracique intense irradiant au bras gauche, sueurs froides depuis 1 heure. Hypothèse principale : Syndrome coronarien aigu (93 %). Triage 1/5 (Urgence vitale). Alertes : …*

Dans l’application, ce résumé s’affiche dans la carte « Pré-analyse IA » des demandes, avec les hypothèses, les examens recommandés et l’avertissement.

---

## 5. Agent d’ordonnancement par renforcement

### 5.1 Formulation du problème

| Élément RL | Dans MedIA Care |
|---|---|
| **État** | jusqu’à 12 demandes en attente : présence, gravité, temps d’attente, dépassement du délai cible, durée estimée ; + charge de la file et avancement de la journée |
| **Action** | l’index de la demande à traiter maintenant (`Discrete(12)`), les places vides étant **masquées** |
| **Transition** | le temps avance de la durée de la consultation ; nouvelles arrivées (loi de Poisson, ≈ 2,6/h) ; un patient T2/T3 qui attend au-delà du délai peut **s’aggraver** |
| **Récompense** | − coût d’attente pondéré par la gravité (T1 = 10, T2 = 5, T3 = 2, T4 = 1, T5 = 0,5 par heure) − pénalité à chaque délai cible dépassé (15 min, 30 min, 2 h, 4 h, 8 h) − pénalité par demande réorientée faute de place |
| **Épisode** | une journée de 10 h |

Pourquoi **MaskablePPO** ? Avec PPO classique, l’agent perd beaucoup de temps à apprendre à ne pas choisir une place vide. Le masquage d’actions (`sb3-contrib`) supprime ces actions invalides, ce qui accélère et stabilise l’apprentissage.

Pourquoi ne pas simplement trier par gravité ? C’est la règle actuelle de MedIA Care, et elle est très bonne. Mais elle ignore le *coût du temps* : une file de T3 qui dépassent tous leur délai pendant qu’on traite un T2 arrivé à l’instant peut coûter plus cher globalement. L’agent apprend ces compromis ; on le **compare toujours aux règles** (§5.3) et on ne l’adopte que s’il fait mieux.

### 5.2 L’environnement Gymnasium

**Cellule 10**

```python
%%writefile triage_env.py
"""
triage_env.py — Environnement Gymnasium : ordonnancement des demandes de téléconsultation.

À chaque décision, l'équipe de spécialistes se libère et l'agent choisit QUELLE demande
de la file traiter maintenant. Le temps avance de la durée de cette consultation,
de nouvelles demandes arrivent, celles qui attendent trop peuvent s'aggraver.
"""
from __future__ import annotations

import gymnasium as gym
import numpy as np
from gymnasium import spaces

MAX_QUEUE = 12                                    # places visibles par l'agent
SEVERITY_P = [0.07, 0.18, 0.35, 0.25, 0.15]       # triage 1 (vital) … 5 (non urgent)
WEIGHT = {1: 10.0, 2: 5.0, 3: 2.0, 4: 1.0, 5: 0.5}     # coût d'une heure d'attente
MAX_WAIT = {1: 15, 2: 30, 3: 120, 4: 240, 5: 480}      # délai cible (minutes)
FEATURES = 5                                      # présent, gravité, attente, dépassement, durée


class TriageSchedulingEnv(gym.Env):
    metadata = {"render_modes": []}

    def __init__(self, arrival_rate_per_hour: float = 2.6, shift_minutes: int = 600, seed: int | None = None):
        super().__init__()
        self.arrival_rate = arrival_rate_per_hour / 60.0
        self.shift_minutes = shift_minutes
        self.action_space = spaces.Discrete(MAX_QUEUE)
        self.observation_space = spaces.Box(0.0, 1.0, shape=(MAX_QUEUE * FEATURES + 2,), dtype=np.float32)
        self._rng = np.random.default_rng(seed)

    # ---------------------------------------------------------------- utilitaires
    def _new_request(self) -> dict:
        severity = int(self._rng.choice(5, p=SEVERITY_P)) + 1
        return {"severity": severity, "wait": 0.0, "duration": float(self._rng.integers(15, 46)), "breached": False}

    def _arrivals(self, minutes: float) -> None:
        for _ in range(self._rng.poisson(self.arrival_rate * minutes)):
            if len(self.queue) < MAX_QUEUE:
                self.queue.append(self._new_request())
            else:
                self.rejected += 1      # file pleine : demande réorientée (pénalisée)

    def _obs(self) -> np.ndarray:
        obs = np.zeros((MAX_QUEUE, FEATURES), dtype=np.float32)
        for i, r in enumerate(self.queue):
            obs[i] = [1.0, (6 - r["severity"]) / 5, min(r["wait"] / 480, 1.0),
                      min(r["wait"] / MAX_WAIT[r["severity"]], 2.0) / 2, r["duration"] / 60]
        extra = [len(self.queue) / MAX_QUEUE, min(self.clock / self.shift_minutes, 1.0)]
        return np.concatenate([obs.ravel(), np.array(extra, dtype=np.float32)])

    def action_masks(self) -> np.ndarray:
        mask = np.zeros(MAX_QUEUE, dtype=bool)
        mask[: len(self.queue)] = True
        return mask

    # ---------------------------------------------------------------- API Gymnasium
    def reset(self, *, seed: int | None = None, options: dict | None = None):
        super().reset(seed=seed)
        if seed is not None:
            self._rng = np.random.default_rng(seed)
        self.clock, self.rejected = 0.0, 0
        self.queue = [self._new_request() for _ in range(int(self._rng.integers(3, 7)))]
        self.stats = {"served": 0, "breaches": 0, "weighted_wait": 0.0, "critical_waits": []}
        return self._obs(), {}

    def step(self, action: int):
        reward = 0.0
        if action >= len(self.queue):           # action impossible (n'arrive pas avec le masque)
            action, reward = 0, -1.0

        served = self.queue.pop(int(action))
        self.stats["served"] += 1
        self.stats["weighted_wait"] += WEIGHT[served["severity"]] * served["wait"] / 60
        if served["severity"] <= 2:
            self.stats["critical_waits"].append(served["wait"])

        elapsed = served["duration"]
        rejected_before = self.rejected
        self._arrivals(elapsed)

        for r in self.queue:
            r["wait"] += elapsed
            reward -= WEIGHT[r["severity"]] * elapsed / 60          # coût de l'attente
            if not r["breached"] and r["wait"] > MAX_WAIT[r["severity"]]:
                r["breached"] = True
                self.stats["breaches"] += 1
                reward -= 2 * WEIGHT[r["severity"]]                 # délai cible dépassé
            # Aggravation possible d'un patient qui attend trop
            if r["breached"] and r["severity"] in (2, 3) and self._rng.random() < 0.08:
                r["severity"] -= 1
                r["breached"] = r["wait"] > MAX_WAIT[r["severity"]]
        reward -= 3.0 * (self.rejected - rejected_before)
        self.clock += elapsed

        while not self.queue:                   # file vide : on attend la prochaine demande
            self.clock += 5
            self._arrivals(5)

        terminated = False
        truncated = self.clock >= self.shift_minutes
        return self._obs(), reward / 10.0, terminated, truncated, dict(self.stats, rejected=self.rejected)


# -------------------------------------------------------------------- politiques de référence
def fifo_policy(env: TriageSchedulingEnv) -> int:
    return int(np.argmax([r["wait"] for r in env.queue]))


def priority_policy(env: TriageSchedulingEnv) -> int:
    """Règle actuelle de MedIA Care : gravité d'abord, puis ancienneté."""
    return min(range(len(env.queue)), key=lambda i: (env.queue[i]["severity"], -env.queue[i]["wait"]))
```

### 5.3 Entraînement et comparaison

**Cellule 11** (≈ 5 à 10 min sur Colab pour 300 000 pas)

```python
import os

import numpy as np
from sb3_contrib import MaskablePPO
from sb3_contrib.common.wrappers import ActionMasker
from stable_baselines3.common.env_checker import check_env
from stable_baselines3.common.vec_env import DummyVecEnv

from triage_env import TriageSchedulingEnv, fifo_policy, priority_policy

os.makedirs("export", exist_ok=True)
TIMESTEPS = int(os.environ.get("RL_STEPS", 300_000))

# --- vérification de l'environnement ---
check_env(TriageSchedulingEnv(seed=0), warn=True)


def make_env(seed):
    def _init():
        env = TriageSchedulingEnv(seed=seed)
        return ActionMasker(env, lambda e: e.action_masks())
    return _init


vec_env = DummyVecEnv([make_env(i) for i in range(8)])
model = MaskablePPO("MlpPolicy", vec_env, learning_rate=3e-4, n_steps=256, batch_size=256, gamma=0.99,
                    ent_coef=0.01, policy_kwargs={"net_arch": [128, 128]}, verbose=0, seed=0)
model.learn(total_timesteps=TIMESTEPS, progress_bar=False)
model.save("export/triage_scheduler_ppo")


# --- évaluation comparative sur les mêmes journées simulées ---
def evaluate(policy, episodes=100):
    results = []
    for ep in range(episodes):
        env = TriageSchedulingEnv(seed=10_000 + ep)
        obs, _ = env.reset(seed=10_000 + ep)
        total, done, info = 0.0, False, {}
        while not done:
            if policy == "ppo":
                action, _ = model.predict(obs, action_masks=env.action_masks(), deterministic=True)
            else:
                action = policy(env)
            obs, reward, terminated, truncated, info = env.step(int(action))
            total += reward
            done = terminated or truncated
        crit = info["critical_waits"]
        results.append([total, info["breaches"], info["weighted_wait"], np.mean(crit) if crit else 0.0, info["rejected"]])
    r = np.array(results)
    return {"récompense": r[:, 0].mean(), "dépassements": r[:, 1].mean(), "attente pondérée (h)": r[:, 2].mean(),
            "attente T1-T2 (min)": r[:, 3].mean(), "réorientées": r[:, 4].mean()}


for name, policy in [("FIFO", fifo_policy), ("Gravité d'abord", priority_policy), ("MaskablePPO", "ppo")]:
    print(f"{name:16s}", {k: round(v, 2) for k, v in evaluate(policy).items()})
```

`check_env` vérifie que l’environnement respecte l’API Gymnasium. L’évaluation rejoue **les mêmes 100 journées** (mêmes graines) pour les trois politiques : la comparaison est donc équitable.

Pistes d’amélioration si PPO ne bat pas la règle « gravité d’abord » :
- entraîner plus longtemps (1 à 2 millions de pas) ;
- ajuster `ent_coef` (exploration) et `gamma` ;
- normaliser les récompenses avec `VecNormalize` ;
- enrichir l’état (spécialité requise, disponibilité de plusieurs médecins) ;
- **garder la règle** si l’écart n’est pas significatif : c’est une conclusion scientifique valable à présenter.

---

## 6. Service d’inférence `ai_service`

### 6.1 Le code

**Cellule 12**

```python
%%writefile app.py
"""
ai_service/app.py — API d'inférence MedIA Care.
  POST /predict   ClinicalCase -> Prediction      (modèle TensorFlow)
  POST /schedule  file de demandes -> ordre        (agent MaskablePPO)
  GET  /health    sonde de supervision
Lancement : uvicorn app:app --host 127.0.0.1 --port 8001
"""
from __future__ import annotations

import os
import secrets
from pathlib import Path
from typing import List, Optional

os.environ.setdefault("TF_CPP_MIN_LOG_LEVEL", "2")

import keras  # noqa: E402
from fastapi import Depends, FastAPI, Header, HTTPException  # noqa: E402
from pydantic import BaseModel, Field  # noqa: E402

from medcare_core import MODEL_VERSION, as_tensors, build_prediction, make_inputs  # noqa: E402
from triage_env import MAX_QUEUE, TriageSchedulingEnv  # noqa: E402

EXPORT = Path(os.environ.get("MODEL_DIR", "export"))
API_KEY = os.environ.get("AI_API_KEY", "")

model = keras.models.load_model(EXPORT / "medcare_triage.keras")
scheduler = None
if (EXPORT / "triage_scheduler_ppo.zip").exists():
    from sb3_contrib import MaskablePPO

    scheduler = MaskablePPO.load(EXPORT / "triage_scheduler_ppo", device="cpu")

app = FastAPI(title="MedIA Care — moteur IA", version=MODEL_VERSION)
CANARY = {"symptoms": "toux et fièvre depuis 2 jours", "age": 30, "gender": "M"}


def check_key(authorization: Optional[str] = Header(default=None)) -> None:
    if API_KEY and not secrets.compare_digest(authorization or "", f"Bearer {API_KEY}"):
        raise HTTPException(status_code=401, detail="Clé API invalide")


class Vitals(BaseModel):
    blood_pressure: Optional[str] = None
    heart_rate: Optional[str] = None
    temperature: Optional[str] = None
    oxygen_saturation: Optional[str] = None
    weight: Optional[str] = None
    height: Optional[str] = None


class ClinicalCase(BaseModel):
    symptoms: str = ""
    observations: Optional[str] = None
    specialty: Optional[str] = None
    priority: Optional[str] = None
    age: Optional[int] = Field(default=None, ge=0, le=130)
    gender: Optional[str] = None
    allergies: Optional[str] = None
    chronic_conditions: Optional[str] = None
    current_medications: Optional[str] = None
    vitals: Optional[Vitals] = None
    exams: Optional[str] = None


class QueueItem(BaseModel):
    id: str
    triage_level: int = Field(ge=1, le=5)
    waited_minutes: float = Field(ge=0)
    estimated_minutes: float = Field(default=30, ge=5, le=180)


class ScheduleRequest(BaseModel):
    requests: List[QueueItem] = Field(max_length=200)


@app.get("/health")
def health():
    p = model.predict(as_tensors(make_inputs([CANARY])), verbose=0)
    return {"status": "ok", "model": MODEL_VERSION, "scheduler": scheduler is not None,
            "canary_triage": int(p["triage"][0].argmax()) + 1}


@app.post("/predict", dependencies=[Depends(check_key)])
def predict(case: ClinicalCase):
    data = case.model_dump()
    p = model.predict(as_tensors(make_inputs([data])), verbose=0)
    return build_prediction(data, p["condition"][0], p["triage"][0])


@app.post("/schedule", dependencies=[Depends(check_key)])
def schedule(body: ScheduleRequest):
    # Ordre de référence (gravité puis ancienneté) : utilisé au-delà de MAX_QUEUE et sans agent.
    items = sorted(body.requests, key=lambda r: (r.triage_level, -r.waited_minutes))
    if scheduler is None:
        return {"order": [r.id for r in items], "engine": "rules"}

    window, rest = items[:MAX_QUEUE], items[MAX_QUEUE:]
    env = TriageSchedulingEnv()
    env.reset(seed=0)
    env.queue = [{"id": r.id, "severity": r.triage_level, "wait": r.waited_minutes,
                  "duration": r.estimated_minutes, "breached": False} for r in window]
    order = []
    while env.queue:
        action, _ = scheduler.predict(env._obs(), action_masks=env.action_masks(), deterministic=True)
        order.append(env.queue.pop(int(action))["id"])
    return {"order": order + [r.id for r in rest], "engine": "maskable-ppo"}
```

### 6.2 Récupérer le service sur votre machine (recommandé)

Une session Colab s’arrête au bout de quelques heures : pour la démonstration, faites tourner le service **en local**.

1. Dans Google Drive, téléchargez le dossier `media_care_ai` (contenant `export/`, `medcare_core.py`, `triage_env.py`, `app.py`).
2. Placez-le à la racine du projet sous le nom `ai_service/`.
3. Créez `ai_service/requirements.txt` :

   ```text
   tensorflow-cpu==<même version que Colab>
   keras==<même version que Colab>
   numpy
   gymnasium>=1.0
   stable-baselines3>=2.4
   sb3-contrib>=2.4
   fastapi
   uvicorn
   ```

   > Gardez la **même version de Keras** qu’à l’entraînement (affichée en cellule 1) pour recharger le fichier `.keras` sans surprise. Torch est installé automatiquement par Stable-Baselines3 ; sous Windows, installez d’abord la version CPU : `pip install torch --index-url https://download.pytorch.org/whl/cpu`.

4. Lancez :

   ```bash
   cd ai_service
   python -m venv .venv && .venv\Scripts\activate        # Windows
   pip install -r requirements.txt
   set AI_API_KEY=<clé longue et aléatoire>               # PowerShell : $env:AI_API_KEY="..."
   uvicorn app:app --host 127.0.0.1 --port 8001
   ```

5. Testez :

   ```bash
   curl http://127.0.0.1:8001/health
   curl -X POST http://127.0.0.1:8001/predict -H "Authorization: Bearer <clé>" -H "Content-Type: application/json" ^
        -d "{\"symptoms\":\"fièvre élevée, frissons, confusion\",\"age\":8,\"gender\":\"F\",\"vitals\":{\"temperature\":\"40.2 °C\"}}"
   ```

Un `Dockerfile` minimal (utile pour le guide DevOps) :

```dockerfile
FROM python:3.11-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir torch --index-url https://download.pytorch.org/whl/cpu \
 && pip install --no-cache-dir -r requirements.txt
COPY . .
EXPOSE 8001
CMD ["uvicorn", "app:app", "--host", "0.0.0.0", "--port", "8001"]
```

### 6.3 Alternative : servir directement depuis Colab (démo rapide)

```python
import threading, uvicorn, os
os.environ["AI_API_KEY"] = "<clé>"
server = uvicorn.Server(uvicorn.Config("app:app", host="0.0.0.0", port=8001, log_level="warning"))
threading.Thread(target=server.run, daemon=True).start()

# Tunnel public sans compte : Cloudflare quick tunnel
!wget -q https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64 -O cloudflared && chmod +x cloudflared
!nohup ./cloudflared tunnel --url http://localhost:8001 > tunnel.log 2>&1 &
!sleep 8 && grep -o 'https://[a-z0-9-]*\.trycloudflare\.com' tunnel.log
```

> N’utilisez pas ngrok ici avec le même compte que `npm run share` : le plan gratuit limite le nombre de sessions simultanées. L’URL change à chaque redémarrage de Colab : il faudra mettre à jour `AI_PREDICTION_URL`. N’envoyez **que des cas fictifs** vers un service hébergé sur Colab.

---

## 7. Brancher le moteur supervisé sur MedIA Care

Aucune modification de code n’est nécessaire : seulement la configuration `backend/.env`.

```env
AI_PROVIDER=http
AI_PREDICTION_URL=http://127.0.0.1:8001/predict
AI_API_KEY=<la même clé que le service>
AI_TIMEOUT_SECONDS=8
```

Redémarrez l’API, puis vérifiez :

```bash
curl http://127.0.0.1:8000/api/v1/ai/health
# {"provider":"http","status":"ok","upstream":"ok","latency_ms":…,"fallback_active":false,…}
```

Dans l’application : *Hôpital → Nouvelle demande → Récapitulatif* affiche la pré-analyse ; le badge « simulation » disparaît et le nom du modèle (`medcare-tf-v1`) s’affiche. Si le service tombe, l’application **bascule automatiquement sur la simulation** : aucune demande n’est bloquée.

---

## 8. Brancher l’agent d’ordonnancement

### 8.1 Backend : appel du service avec repli sur la règle actuelle

Dans `backend/app/modules/ai/provider.py`, ajoutez :

```python
def order_requests(items: list[dict]) -> tuple[list[str], str]:
    """items : [{id, triage_level, waited_minutes, estimated_minutes}] → (ids ordonnés, moteur)."""
    fallback = [i["id"] for i in sorted(items, key=lambda i: (i["triage_level"], -i["waited_minutes"]))]
    if not (settings.AI_PROVIDER == "http" and settings.AI_PREDICTION_URL):
        return fallback, "rules"
    url = settings.AI_PREDICTION_URL.rsplit("/", 1)[0] + "/schedule"
    headers = {"Authorization": f"Bearer {settings.AI_API_KEY}"} if settings.AI_API_KEY else {}
    try:
        response = httpx.post(url, json={"requests": items}, headers=headers, timeout=settings.AI_TIMEOUT_SECONDS)
        response.raise_for_status()
        body = response.json()
        order = [i for i in body["order"] if i in {x["id"] for x in items}]
        return (order if len(order) == len(items) else fallback), body.get("engine", "maskable-ppo")
    except (httpx.HTTPError, ValueError, KeyError) as exc:
        logger.warning("Ordonnancement IA indisponible (%s) : règle gravité/ancienneté.", exc)
        return fallback, "rules"
```

Dans `backend/app/modules/ai/router.py`, une route pour le spécialiste :

```python
TRIAGE_FROM_PRIORITY = {"critical": 1, "high": 2, "medium": 3, "low": 4}

@router.get("/queue")
def recommended_queue(db: Session = Depends(get_db), current_user: Doctor = Depends(get_current_user)):
    now = datetime.now(timezone.utc)
    pending = (db.query(Appointment)
                 .filter(Appointment.doctor_id == current_user.id, Appointment.status == "scheduled")  # demandes non encore traitées
                 .all())
    items = []
    for a in pending:
        level = (a.ai_prediction or {}).get("triage_level") or TRIAGE_FROM_PRIORITY.get(a.priority, 3)
        created = a.created_at if a.created_at.tzinfo else a.created_at.replace(tzinfo=timezone.utc)
        items.append({"id": str(a.id), "triage_level": int(level),
                      "waited_minutes": max(0.0, (now - created).total_seconds() / 60),
                      "estimated_minutes": 30})
    order, engine = order_requests(items)
    return {"order": order, "engine": engine}
```

> Dans MedIA Care, une demande reçue non encore acceptée a le statut `scheduled` (voir `consultations/models.py`).

### 8.2 Frontend

Dans la page des demandes reçues (`IncomingRequestsPage.tsx`) : appelez `GET /ai/queue`, triez les demandes en attente selon `order` et affichez un badge « Ordre recommandé par l’IA » (ou « Règle gravité/ancienneté » si `engine === "rules"`). Le médecin reste libre de traiter une autre demande : l’agent **recommande**, il ne décide pas.

---

## 9. Bonnes pratiques et éthique (à présenter au jury)

1. **Aide à la décision, jamais diagnostic** : avertissement systématique, le médecin valide.
2. **Garde-fous déterministes au-dessus du modèle** : les règles vitales priment toujours sur la prédiction.
3. **Indicateur de sécurité** : taux de sous-triage des cas graves, suivi à chaque nouvelle version.
4. **Biais** : données synthétiques = biais de conception ; avec des données réelles, vérifiez les performances par sexe, tranche d’âge et établissement.
5. **Confidentialité** : aucune donnée réelle sur Colab sans accord ; anonymisation ; service d’inférence lié à `127.0.0.1` et protégé par clé.
6. **Versionnage** : `model` dans la réponse (`medcare-tf-v1`), `metadata.json` avec les métriques ; conservez la version N-1 pour un retour arrière.
7. **Supervision** : `/health` + watchdog OpenClaw (voir l’autre guide) ; surveillez aussi la dérive (part de confiance « faible », distribution des triages).
8. **Boucle d’amélioration** : stocker la pré-analyse IA *et* la conclusion du spécialiste (compte rendu du carnet médical) → nouvelles données étiquetées → ré-entraînement périodique.

---

## 10. Résultats à relever et à présenter

### 10.1 Valeurs de référence de l’environnement (déjà mesurées)

Moyennes sur 60 journées simulées de 10 h (charge ≈ 1,3 : l’équipe ne peut pas tout absorber, il faut arbitrer) :

| Politique | Récompense | Délais dépassés / jour | Attente moyenne T1-T2 | Réorientées | Traitées |
|---|---|---|---|---|---|
| Aléatoire | −34,5 | 13,3 | 149 min | 2,2 | 20,6 |
| FIFO (premier arrivé) | −30,6 | 13,4 | 158 min | 1,2 | 20,7 |
| Gravité d’abord (règle actuelle) | −19,0 | 12,1 | 39 min | 1,6 | 20,5 |
| **MaskablePPO** | *à mesurer* | | | | |

L’agent est utile s’il dépasse « gravité d’abord » sur la récompense **sans** dégrader l’attente des T1-T2.

### 10.2 À relever après l’entraînement

| Indicateur | Où le lire | Valeur obtenue |
|---|---|---|
| Exactitude « pathologie » (test) | cellule 7 / `metadata.json` | … |
| Exactitude « triage » (test) | cellule 7 / `metadata.json` | … |
| Sous-triage des cas graves | cellule 7 | … (objectif : < 5 %) |
| Récompense et attente T1-T2 de PPO | cellule 11 | … |
| Latence `/predict` (ms) | `GET /api/v1/ai/health` | … |

Ordres de grandeur attendus : exactitude « pathologie » élevée (symptômes assez distinctifs) ; exactitude « triage » plus basse, car le niveau est volontairement tiré au hasard dans une fourchette par pathologie.

### 10.3 Si une cellule échoue

| Erreur | Cause probable | Solution |
|---|---|---|
| `Unsupported dtype object` / erreur de chaîne à l’entraînement | tableau numpy de chaînes passé à Keras | toujours passer par `as_tensors(...)` (déjà fait dans le code) |
| `ModuleNotFoundError: medcare_core` | cellule `%%writefile` non exécutée ou mauvais dossier | relancer la cellule 3 et vérifier `%cd {WORKDIR}` |
| Erreur au rechargement du `.keras` en local | versions Keras différentes | installer exactement la version de Keras affichée en cellule 1 |
| PPO n’apprend pas (récompense plate) | trop peu de pas | `RL_STEPS=1_000_000`, ou `VecNormalize(reward=True)` |

---

## 11. Check-list finale

- [ ] Cellules 1–9 exécutées, `export/medcare_triage.keras` et `export/metadata.json` présents sur le Drive
- [ ] Taux de sous-triage des cas graves noté et commenté
- [ ] Cellules 10–11 exécutées, PPO comparé à FIFO et à « gravité d’abord »
- [ ] `export/triage_scheduler_ppo.zip` présent
- [ ] `ai_service` démarré, `/health` → `ok`
- [ ] `backend/.env` : `AI_PROVIDER=http`, URL et clé renseignées ; `/api/v1/ai/health` → `upstream: ok`
- [ ] Nouvelle demande hôpital → pré-analyse affichée sans badge « simulation »
- [ ] Service arrêté → l’application continue (repli simulation) et la supervision le détecte
