"""
Patient SQLAlchemy model - supports mobile auth and medical data.
"""

import uuid
from datetime import datetime, timezone

from sqlalchemy import Column, String, Boolean, DateTime, Text, Integer, ForeignKey, Float
from sqlalchemy.dialects.postgresql import UUID, JSONB
from sqlalchemy.orm import relationship

from app.core.database import Base


class Patient(Base):
    __tablename__ = "patients"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    doctor_id = Column(
        UUID(as_uuid=True), ForeignKey("doctors.id"), nullable=True, index=True
    )

    # Auth fields for mobile app
    email = Column(String(255), unique=True, nullable=True, index=True)
    hashed_password = Column(String(255), nullable=True)
    phone = Column(String(30), nullable=True)

    # Identity
    first_name = Column(String(100), nullable=False)
    last_name = Column(String(100), nullable=False)
    gender = Column(String(10), nullable=True)
    date_of_birth = Column(DateTime, nullable=True)
    age = Column(Integer, nullable=True)
    avatar = Column(String(500), nullable=True)
    address = Column(Text, nullable=True)
    city = Column(String(100), nullable=True)

    # Medical
    blood_group = Column(String(10), nullable=True)
    allergies = Column(JSONB, default=list)
    chronic_conditions = Column(JSONB, default=list)
    current_medications = Column(JSONB, default=list)
    insurance_number = Column(String(100), nullable=True)

    # Vital signs (latest snapshot)
    vital_signs = Column(JSONB, nullable=True)

    # Emergency contact
    emergency_contact = Column(JSONB, nullable=True)

    # Status
    status = Column(String(20), nullable=False, default="active")
    is_active = Column(Boolean, default=True)
    last_visit = Column(DateTime(timezone=True), nullable=True)
    next_appointment = Column(DateTime(timezone=True), nullable=True)

    created_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )
    updated_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
        nullable=False,
    )

    # Relationships
    doctor = relationship("Doctor", back_populates="patients")
    consultations = relationship(
        "Consultation", back_populates="patient", lazy="dynamic"
    )
    favorites = relationship("Favorite", back_populates="patient", lazy="dynamic")
    reviews = relationship("Review", back_populates="patient", lazy="dynamic")
    payments = relationship("Payment", back_populates="patient", lazy="dynamic")

    def __repr__(self):
        return f"<Patient {self.first_name} {self.last_name}>"


class Favorite(Base):
    __tablename__ = "favorites"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    patient_id = Column(UUID(as_uuid=True), ForeignKey("patients.id"), nullable=False, index=True)
    doctor_id = Column(UUID(as_uuid=True), ForeignKey("doctors.id"), nullable=False, index=True)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)

    patient = relationship("Patient", back_populates="favorites")
    doctor = relationship("Doctor")

    def __repr__(self):
        return f"<Favorite patient={self.patient_id} doctor={self.doctor_id}>"


class Review(Base):
    __tablename__ = "reviews"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    patient_id = Column(UUID(as_uuid=True), ForeignKey("patients.id"), nullable=False, index=True)
    doctor_id = Column(UUID(as_uuid=True), ForeignKey("doctors.id"), nullable=False, index=True)
    rating = Column(Float, nullable=False)
    comment = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)

    patient = relationship("Patient", back_populates="reviews")
    doctor = relationship("Doctor")


class Payment(Base):
    __tablename__ = "payments"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    patient_id = Column(UUID(as_uuid=True), ForeignKey("patients.id"), nullable=False, index=True)
    doctor_id = Column(UUID(as_uuid=True), ForeignKey("doctors.id"), nullable=False, index=True)
    appointment_id = Column(UUID(as_uuid=True), ForeignKey("appointments.id"), nullable=True, index=True)
    amount = Column(Float, nullable=False)
    currency = Column(String(10), nullable=False, default="XAF")
    method = Column(String(50), nullable=False, default="card")
    status = Column(String(20), nullable=False, default="pending")
    transaction_ref = Column(String(255), nullable=True)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)
    paid_at = Column(DateTime(timezone=True), nullable=True)

    patient = relationship("Patient", back_populates="payments")
    doctor = relationship("Doctor")
