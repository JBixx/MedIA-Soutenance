"""
Application configuration loaded from environment variables.
"""

from pydantic import field_validator
from pydantic_settings import BaseSettings, NoDecode
from pathlib import Path
from typing import Annotated, List


class Settings(BaseSettings):
    APP_NAME: str = "MedIA Care API"
    APP_VERSION: str = "1.0.0"
    DEBUG: bool = True
    # Journalisation de chaque requête SQL : très coûteuse, à n'activer que pour un diagnostic.
    DB_ECHO: bool = False

    DATABASE_URL: str = "postgresql://postgres:postgres@localhost:5432/media_care"
    # Pool de connexions : à garder bas derrière le pooler Supabase (offre gratuite limitée).
    DB_POOL_SIZE: int = 10
    DB_MAX_OVERFLOW: int = 20

    SECRET_KEY: str = "media-care-secret-key-2026"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7
    ADMIN_DEFAULT_EMAIL: str = "jb.dmin@media-care.cg"
    ADMIN_DEFAULT_PASSWORD: str = "Admin123"
    ADMIN_DEFAULT_FIRST_NAME: str = "Super"
    ADMIN_DEFAULT_LAST_NAME: str = "Admin"

    # Liste JSON (["https://a", "https://b"]) ou séparée par des virgules.
    CORS_ORIGINS: Annotated[List[str], NoDecode] = ["*"]
    # Expression régulière d'origines autorisées en plus (ex. aperçus Vercel).
    CORS_ORIGIN_REGEX: str = ""
    FRONTEND_URL: str = "http://localhost:3001"

    # IA de pré-analyse :
    #  « medai » (défaut) : API du modèle entraîné MedIA Care (POST /prediagnostic) ;
    #  « simulation » : moteur à règles local ; « http » : API générique ClinicalCase → Prediction.
    AI_PROVIDER: str = "medai"
    AI_PREDICTION_URL: str = "https://media-care-api.onrender.com"
    AI_API_KEY: str = ""
    AI_TIMEOUT_SECONDS: float = 12.0
    # Variables influentes (SHAP) : plus lent (~3 s) mais explique l'hypothèse principale.
    AI_EXPLANATIONS: bool = True
    # Après un échec, délai avant de solliciter à nouveau l'API (la simulation répond entre-temps).
    AI_RETRY_AFTER_SECONDS: float = 60.0
    # Délai du réveil en arrière-plan d'une API en veille (Render gratuit : ~1 min).
    AI_WARMUP_TIMEOUT_SECONDS: float = 90.0
    # Valeurs par défaut quand le dossier ne précise pas ces champs obligatoires du modèle.
    AI_DEFAULT_AGE: int = 30
    AI_DEFAULT_ZONE: str = "urbaine"
    AI_DEFAULT_SYMPTOM_DAYS: int = 3
    # Mois de saison sèche (Congo : grande saison sèche de juin à septembre).
    AI_DRY_SEASON_MONTHS: str = "6,7,8,9"

    # Adresse qui reçoit les messages du formulaire de contact.
    CONTACT_INBOX: str = "contact@media-care.cg"

    UPLOAD_DIR: str = "uploads"
    # Fichiers non exposés publiquement (pièces jointes de messagerie) — servis via une route authentifiée.
    PRIVATE_UPLOAD_DIR: str = "private_uploads"
    MAX_FILE_SIZE_MB: int = 5

    SMTP_ENABLED: bool = False
    SMTP_HOST: str = "localhost"
    SMTP_PORT: int = 1025
    SMTP_USERNAME: str = ""
    SMTP_PASSWORD: str = ""
    SMTP_FROM_EMAIL: str = "no-reply@media-care.cg"
    SMTP_FROM_NAME: str = "MedIA Care"
    SMTP_USE_TLS: bool = False
    SMTP_USE_SSL: bool = False

    # Visio (WebRTC) : relais TURN, indispensable quand les participants sont sur des réseaux
    # différents (4G, NAT d'opérateur, pare-feu). Trois options, la première renseignée gagne :
    #  1. Cloudflare Realtime TURN (gratuit jusqu'à 1 To/mois) : clé + jeton API
    #  2. coturn auto-hébergé avec « use-auth-secret » : TURN_URLS + TURN_SECRET
    #  3. identifiants statiques (ex. Metered) : TURN_URLS + TURN_USERNAME + TURN_CREDENTIAL
    CLOUDFLARE_TURN_KEY_ID: str = ""
    CLOUDFLARE_TURN_API_TOKEN: str = ""
    TURN_URLS: str = ""
    TURN_SECRET: str = ""
    TURN_USERNAME: str = ""
    TURN_CREDENTIAL: str = ""

    @field_validator("CORS_ORIGINS", mode="before")
    @classmethod
    def _split_origins(cls, value):
        if isinstance(value, str):
            text = value.strip()
            if text.startswith("["):
                import json

                return json.loads(text)
            return [item.strip().rstrip("/") for item in text.split(",") if item.strip()]
        return value

    @field_validator("DATABASE_URL", mode="before")
    @classmethod
    def _normalise_db_url(cls, value):
        # Pilote explicite : « postgres:// » (Supabase, Render) est refusé par SQLAlchemy 2, et
        # « postgresql:// » désigne psycopg 3 à partir de SQLAlchemy 2.1 ; l'API utilise psycopg2.
        if isinstance(value, str):
            for prefix in ("postgres://", "postgresql://"):
                if value.startswith(prefix):
                    return "postgresql+psycopg2://" + value[len(prefix):]
        return value

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"
        case_sensitive = True


settings = Settings()


# URL publique écrite par `npm run share` (tunnel ngrok) pendant un partage.
# Lue à chaque appel : les liens envoyés par e-mail suivent le tunnel sans redémarrer l'API.
_PUBLIC_URL_FILE = Path(__file__).resolve().parents[2] / ".public_url"


def public_frontend_url() -> str:
    try:
        url = _PUBLIC_URL_FILE.read_text(encoding="utf-8").strip().rstrip("/")
        if url.startswith("https://"):
            return url
    except OSError:
        pass
    return settings.FRONTEND_URL.rstrip("/")
