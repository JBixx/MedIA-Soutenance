import uuid
from datetime import datetime, timezone

from sqlalchemy import Boolean, Column, DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.dialects.postgresql import JSONB, UUID

from app.core.database import Base


class Prescription(Base):
    """Ordonnance rédigée par le spécialiste pour une téléconsultation."""

    __tablename__ = "prescriptions"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    reference = Column(String(30), nullable=False, unique=True)
    appointment_id = Column(UUID(as_uuid=True), ForeignKey("appointments.id", ondelete="CASCADE"), nullable=False, index=True)
    doctor_id = Column(UUID(as_uuid=True), ForeignKey("doctors.id"), nullable=False, index=True)
    hospital_id = Column(UUID(as_uuid=True), ForeignKey("doctors.id"), nullable=True, index=True)
    patient_id = Column(UUID(as_uuid=True), ForeignKey("patients.id", ondelete="SET NULL"), nullable=True)

    # Instantané des informations patient au moment de la prescription
    patient_name = Column(String(200), nullable=False)
    patient_age = Column(Integer, nullable=True)
    patient_gender = Column(String(10), nullable=True)
    patient_weight = Column(String(20), nullable=True)

    # [{medication, dosage, posology, duration, instructions}]
    items = Column(JSONB, nullable=False)
    recommendations = Column(Text, nullable=True)
    is_long_term_condition = Column(Boolean, nullable=False, default=False)  # ALD
    renewals = Column(Integer, nullable=False, default=0)

    patient_email = Column(String(255), nullable=True)
    emailed_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)
