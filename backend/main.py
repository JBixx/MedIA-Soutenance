"""
MedIA Care - FastAPI Backend Entry Point
"""

import os
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.core.config import settings
from app.core.database import engine, Base

from app.modules.doctors.models import Doctor
from app.modules.admin.models import Admin
from app.modules.patients.models import Patient, Favorite, Review, Payment
from app.modules.consultations.models import Consultation, Appointment
from app.modules.emergency.models import EmergencyAlert

from app.modules.auth.router import router as auth_router
from app.modules.doctors.router import router as doctors_router
from app.modules.patients.router import router as patients_router
from app.modules.consultations.router import router as consultations_router
from app.modules.dashboard.router import router as dashboard_router
from app.modules.emergency.router import router as emergency_router
from app.modules.mobile.router import router as mobile_router
from app.modules.admin.router import router as admin_router
from app.modules.teleconsultation.router import router as teleconsultation_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
    print(f"  MedIA Care API v{settings.APP_VERSION} started")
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
            "emergency": f"{API_PREFIX}/emergency",
            "mobile": f"{API_PREFIX}/mobile",
            "teleconsultation": f"{API_PREFIX}/teleconsultation",
        },
    }


@app.get("/health")
def health_check():
    return {"status": "healthy"}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
