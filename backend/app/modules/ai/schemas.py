"""
Contrat d'entrée / sortie de la pré-analyse IA.

C'est aussi le format attendu d'une future API de modèle entraîné (fournisseur « http ») :
elle reçoit un `ClinicalCase` en JSON (POST) et doit répondre un `Prediction`.
"""

from typing import List, Literal, Optional

from pydantic import BaseModel, ConfigDict, Field


class VitalSigns(BaseModel):
    blood_pressure: Optional[str] = None  # « 120/80 »
    heart_rate: Optional[str] = None
    temperature: Optional[str] = None
    oxygen_saturation: Optional[str] = None
    weight: Optional[str] = None
    height: Optional[str] = None
    respiratory_rate: Optional[str] = None


class ClinicalCase(BaseModel):
    symptoms: str = Field(default="", max_length=4000)
    observations: Optional[str] = Field(default=None, max_length=4000)
    specialty: Optional[str] = None
    priority: Optional[str] = None  # low | medium | high | critical (déclarée par l'établissement)
    age: Optional[int] = Field(default=None, ge=0, le=130)
    gender: Optional[str] = None
    allergies: Optional[str] = None
    chronic_conditions: Optional[str] = None
    current_medications: Optional[str] = None
    vitals: Optional[VitalSigns] = None
    exams: Optional[str] = None
    # Précisions facultatives exploitées par le modèle MedIA (sinon déduites du texte ou par défaut).
    symptom_duration_days: Optional[int] = Field(default=None, ge=0, le=3650)
    zone: Optional[Literal["urbaine", "rurale", "lacustre", "montagneuse"]] = None


class Hypothesis(BaseModel):
    condition: str
    probability: float = Field(ge=0, le=1)
    rationale: List[str] = []
    specialty: Optional[str] = None


class InfluentialFactor(BaseModel):
    """Variable ayant pesé sur l'hypothèse n°1 (valeur SHAP renvoyée par le modèle)."""

    label: str
    value: str
    contribution: float
    effect: Literal["augmente", "diminue"]


class Prediction(BaseModel):
    model_config = ConfigDict(protected_namespaces=())

    triage_level: Literal[1, 2, 3, 4, 5]  # 1 = urgence vitale … 5 = non urgent
    triage_label: str
    risk_score: int = Field(ge=0, le=100)
    suggested_priority: Literal["low", "medium", "high", "critical"]
    hypotheses: List[Hypothesis]
    red_flags: List[str]
    recommended_exams: List[str]
    vitals_alerts: List[str]
    summary: str
    confidence: Literal["faible", "moyenne", "élevée"]
    model: str
    simulated: bool
    disclaimer: str
    # Champs renseignés par le modèle entraîné (absents en simulation).
    uncertain: Optional[bool] = None
    model_status: Optional[str] = None
    influential_factors: List[InfluentialFactor] = []
    input_signals: List[str] = []
    assumptions: List[str] = []


class AssistantRequest(BaseModel):
    message: str = Field(min_length=1, max_length=2000)


class AssistantReply(BaseModel):
    reply: str
    simulated: bool = True
    suggestions: List[str] = []
