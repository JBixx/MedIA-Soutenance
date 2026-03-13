"""
Application configuration loaded from environment variables.
"""

from pydantic_settings import BaseSettings
from typing import List


class Settings(BaseSettings):
    APP_NAME: str = "MedIA Care API"
    APP_VERSION: str = "1.0.0"
    DEBUG: bool = True

    DATABASE_URL: str = "postgresql://postgres:postgres@localhost:5432/media_care"

    SECRET_KEY: str = "media-care-secret-key-2026"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7
    ADMIN_DEFAULT_EMAIL: str = "jb.dmin@media-care.cg"
    ADMIN_DEFAULT_PASSWORD: str = "Admin123"
    ADMIN_DEFAULT_FIRST_NAME: str = "Super"
    ADMIN_DEFAULT_LAST_NAME: str = "Admin"

    CORS_ORIGINS: List[str] = ["*"]
    FRONTEND_URL: str = "http://localhost:3000"

    UPLOAD_DIR: str = "uploads"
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

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"
        case_sensitive = True


settings = Settings()
