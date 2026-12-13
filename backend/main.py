"""
MedIA Care - FastAPI Backend Entry Point
"""

import os
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.core.config import settings
from app.core.database import engine, Base, SessionLocal
from app.core.schema_v2 import ensure_v2_schema
from app.core.seed_demo_doctors import ensure_demo_validated_doctors
from app.core.seed_hospital import ensure_hospital_demo_account, HOSPITAL_EMAIL
from app.modules.auth.service import bootstrap_default_admin
from app.core.seed_ten_test_doctors import (
    ensure_reviews_for_seeded_test_doctors,
    ensure_ten_test_doctors,
)

from app.modules.doctors.models import Doctor
from app.modules.admin.models import Admin
from app.modules.patients.models import Patient, Favorite, Review, Payment
from app.modules.consultations.models import Consultation, Appointment
from app.modules.emergency.models import EmergencyAlert
from app.modules.notifications.models import Notification
from app.modules.messaging.models import Conversation, Message
from app.modules.billing.models import TeleconsultPayment
from app.modules.contact.models import ContactMessage
from app.modules.prescriptions.models import Prescription

from app.modules.auth.router import router as auth_router
from app.modules.doctors.router import router as doctors_router
from app.modules.patients.router import router as patients_router
from app.modules.consultations.router import router as consultations_router
from app.modules.dashboard.router import router as dashboard_router
from app.modules.emergency.router import router as emergency_router
from app.modules.mobile.router import router as mobile_router
from app.modules.admin.router import router as admin_router
from app.modules.teleconsultation.router import router as teleconsultation_router
from app.modules.hospital.router import router as hospital_router
from app.modules.notifications.router import router as notifications_router
from app.modules.messaging.router import router as messaging_router
from app.modules.billing.router import router as billing_router
from app.modules.ai.router import router as ai_router
from app.modules.ai.provider import provider_name as ai_provider_name, warm_up_async as warm_up_ai_async
from app.modules.contact.router import router as contact_router
from app.modules.prescriptions.router import router as prescriptions_router
from app.modules.contracts.router import router as contracts_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    ensure_v2_schema(engine)
    os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
    os.makedirs(settings.PRIVATE_UPLOAD_DIR, exist_ok=True)
    db = SessionLocal()
    try:
        bootstrap_default_admin(db)
        n = ensure_demo_validated_doctors(db)
        if n:
            print(f"  Demo: {n} médecin(s) validé(s) avec photo (app patient)")
        n2 = ensure_ten_test_doctors(db)
        if n2:
            print(f"  Seed: {n2} médecin(s) de test ajouté(s) (test.dr.01–10@media-care.cg)")
        n3 = ensure_reviews_for_seeded_test_doctors(db)
        if n3:
            print(f"  Seed: {n3} avis patient lié(s) aux médecins de test")
        if ensure_hospital_demo_account(db):
            print(f"  Seed: compte hôpital démo créé ({HOSPITAL_EMAIL})")
    except Exception as exc:  # noqa: BLE001
        db.rollback()
        print(f"  Demo médecins ignoré: {exc}")
    finally:
        db.close()
    warm_up_ai_async()  # réveille l'API du modèle IA si elle est en veille
    print(f"  MedIA Care API v{settings.APP_VERSION} started (IA : {ai_provider_name()})")
    print(f"  Database: {settings.DATABASE_URL.split('@')[-1] if '@' in settings.DATABASE_URL else 'configured'}")
    print(f"  Docs: http://localhost:8000/docs")
    yield
    print("  MedIA Care API shutting down...")


app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description="API backend pour la plateforme de télémédecine MedIA Care - Congo Brazzaville",
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_origin_regex=settings.CORS_ORIGIN_REGEX or None,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

if os.path.isdir(settings.UPLOAD_DIR):
    app.mount("/uploads", StaticFiles(directory=settings.UPLOAD_DIR), name="uploads")

API_PREFIX = "/api/v1"

app.include_router(auth_router, prefix=API_PREFIX)
app.include_router(doctors_router, prefix=API_PREFIX)
app.include_router(patients_router, prefix=API_PREFIX)
app.include_router(consultations_router, prefix=API_PREFIX)
app.include_router(dashboard_router, prefix=API_PREFIX)
app.include_router(emergency_router, prefix=API_PREFIX)
app.include_router(mobile_router, prefix=API_PREFIX)
app.include_router(admin_router, prefix=API_PREFIX)
app.include_router(teleconsultation_router, prefix=API_PREFIX)
app.include_router(hospital_router, prefix=API_PREFIX)
app.include_router(notifications_router, prefix=API_PREFIX)
app.include_router(messaging_router, prefix=API_PREFIX)
app.include_router(billing_router, prefix=API_PREFIX)
app.include_router(ai_router, prefix=API_PREFIX)
app.include_router(contact_router, prefix=API_PREFIX)
app.include_router(prescriptions_router, prefix=API_PREFIX)
app.include_router(contracts_router, prefix=API_PREFIX)


@app.get("/")
def root():
    return {
        "app": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "status": "running",
        "docs": "/docs",
        "endpoints": {
            "dashboard": f"{API_PREFIX}/dashboard",
            "doctors": f"{API_PREFIX}/doctors",
            "patients": f"{API_PREFIX}/patients",
            "consultations": f"{API_PREFIX}/consultations",
            "appointments": f"{API_PREFIX}/appointments",
            "hospital": f"{API_PREFIX}/hospital",
            "emergency": f"{API_PREFIX}/emergency (deprecated v1)",
            "mobile": f"{API_PREFIX}/mobile (deprecated v1)",
            "teleconsultation": f"{API_PREFIX}/teleconsultation",
        },
    }


@app.get("/health")
def health_check():
    return {"status": "healthy"}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
