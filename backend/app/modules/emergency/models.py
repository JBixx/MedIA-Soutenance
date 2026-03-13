"""
Emergency alert model.
"""

import uuid
from datetime import datetime, timezone

from sqlalchemy import Column, String, DateTime, Text, Float, ForeignKey
from sqlalchemy.dialects.postgresql import UUID

from app.core.database import Base


class EmergencyAlert(Base):
    __tablename__ = "emergency_alerts"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    patient_id = Column(UUID(as_uuid=True), ForeignKey("patients.id"), nullable=True, index=True)
    patient_name = Column(String(200), nullable=False)
    patient_phone = Column(String(30), nullable=True)
    description = Column(Text, nullable=False)
    severity = Column(String(20), nullable=False, default="medium")
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)
    address = Column(Text, nullable=True)
    status = Column(String(20), nullable=False, default="pending")
    assigned_doctor_id = Column(UUID(as_uuid=True), ForeignKey("doctors.id"), nullable=True)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)
    resolved_at = Column(DateTime(timezone=True), nullable=True)
