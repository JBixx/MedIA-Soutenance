"""
Consultation & Appointment SQLAlchemy models.
"""

import uuid
from datetime import datetime, timezone

from sqlalchemy import Column, String, Boolean, DateTime, Text, Integer, ForeignKey, Float
from sqlalchemy.dialects.postgresql import UUID, JSONB
from sqlalchemy.orm import relationship

from app.core.database import Base


class Consultation(Base):
    __tablename__ = "consultations"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    doctor_id = Column(UUID(as_uuid=True), ForeignKey("doctors.id"), nullable=False, index=True)
    patient_id = Column(UUID(as_uuid=True), ForeignKey("patients.id"), nullable=False, index=True)

    date = Column(DateTime(timezone=True), nullable=False)
    duration = Column(Integer, nullable=True, default=30)
    type = Column(String(30), nullable=False, default="general")
    status = Column(String(20), nullable=False, default="scheduled")

    notes = Column(Text, nullable=True)
    diagnosis = Column(Text, nullable=True)
    prescriptions = Column(JSONB, default=list)
    ai_summary = Column(Text, nullable=True)

    video_room_id = Column(String(255), nullable=True)
    recording_url = Column(String(500), nullable=True)

    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)
    updated_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc),
                        onupdate=lambda: datetime.now(timezone.utc), nullable=False)

    doctor = relationship("Doctor", back_populates="consultations")
    patient = relationship("Patient", back_populates="consultations")

    def __repr__(self):
        return f"<Consultation {self.id} - {self.type}>"


class Appointment(Base):
    __tablename__ = "appointments"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    doctor_id = Column(UUID(as_uuid=True), ForeignKey("doctors.id"), nullable=False, index=True)
    patient_id = Column(UUID(as_uuid=True), ForeignKey("patients.id"), nullable=True, index=True)

    title = Column(String(255), nullable=False)
    patient_name = Column(String(200), nullable=True)
    date = Column(DateTime(timezone=True), nullable=False)
    start_time = Column(String(10), nullable=False)
    end_time = Column(String(10), nullable=False)
    type = Column(String(30), nullable=False, default="consultation")
    location = Column(String(200), nullable=True)
    notes = Column(Text, nullable=True)
    status = Column(String(20), nullable=False, default="scheduled")
    # v2 hospital booking: low | medium | high | critical
    priority = Column(String(20), nullable=False, default="medium")
    requesting_facility = Column(String(200), nullable=True)
    requesting_doctor_id = Column(UUID(as_uuid=True), ForeignKey("doctors.id"), nullable=True, index=True)
    ai_summary = Column(Text, nullable=True)
    ai_prediagnosis = Column(Text, nullable=True)
    exams_notes = Column(Text, nullable=True)
    # Pré-analyse IA structurée (triage, hypothèses, examens…) — voir app/modules/ai.
    ai_prediction = Column(JSONB, nullable=True)

    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)
    updated_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc),
                        onupdate=lambda: datetime.now(timezone.utc), nullable=False)

    def __repr__(self):
        return f"<Appointment {self.title} - {self.date}>"
