"""
Doctor SQLAlchemy model.
"""

import uuid
from datetime import datetime, timezone

from sqlalchemy import (
    Column,
    String,
    Boolean,
    DateTime,
    Text,
    Integer,
    Enum as SAEnum,
)
from sqlalchemy.dialects.postgresql import UUID, JSONB
from sqlalchemy.orm import relationship

from app.core.database import Base


class Doctor(Base):
    __tablename__ = "doctors"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    email = Column(String(255), unique=True, nullable=False, index=True)
    hashed_password = Column(String(255), nullable=False)

    # Personal info (step 1)
    first_name = Column(String(100), nullable=False)
    last_name = Column(String(100), nullable=False)
    phone = Column(String(30), nullable=True)
    gender = Column(String(10), nullable=True)
    date_of_birth = Column(DateTime, nullable=True)
    city = Column(String(100), nullable=True)
    address = Column(Text, nullable=True)

    # Professional info (step 2)
    specialty = Column(String(150), nullable=True)
    license_number = Column(String(100), nullable=True)
    experience_years = Column(Integer, nullable=True, default=0)
    hospital = Column(String(200), nullable=True)
    bio = Column(Text, nullable=True)
    consultation_fee = Column(Integer, nullable=True)
    languages = Column(String(300), nullable=True)

    # Availability (step 3)
    available_days = Column(String(200), nullable=True)
    start_time = Column(String(10), nullable=True)
    end_time = Column(String(10), nullable=True)
    accepts_emergency = Column(Boolean, default=False)
    consultation_types = Column(String(200), nullable=True)

    # Documents (step 4)
    cv_path = Column(String(500), nullable=True)
    motivation_letter_path = Column(String(500), nullable=True)
    diploma_path = Column(String(500), nullable=True)
    license_doc_path = Column(String(500), nullable=True)

    # Account status
    status = Column(
        String(20), nullable=False, default="pending"
    )  # pending | validated | rejected
    # v2: specialist (médecin) | hospital (personnel centre de santé)
    account_role = Column(String(20), nullable=False, default="specialist")
    is_active = Column(Boolean, default=True)
    must_change_password = Column(Boolean, default=False, nullable=False)
    # Contrat de collaboration (accueil d'un médecin validé) :
    # none (à fournir) | submitted (reçu, à vérifier) | approved | rejected (à renvoyer)
    # Les comptes antérieurs à cette étape sont considérés comme « approved ».
    contract_status = Column(String(20), nullable=False, default="approved", server_default="approved")
    contract_path = Column(String(500), nullable=True)
    contract_submitted_at = Column(DateTime(timezone=True), nullable=True)
    contract_reviewed_at = Column(DateTime(timezone=True), nullable=True)
    contract_note = Column(Text, nullable=True)
    avatar = Column(String(500), nullable=True)
    # Incrémentée pour invalider toutes les sessions (changement de mot de passe, « déconnecter partout »).
    token_version = Column(Integer, nullable=False, default=0)
    # Préférences de notification : {"requests": bool, "payments": bool, "messages": bool}
    preferences = Column(JSONB, nullable=True)

    # Timestamps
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
    patients = relationship("Patient", back_populates="doctor", lazy="dynamic")
    consultations = relationship(
        "Consultation", back_populates="doctor", lazy="dynamic"
    )

    def __repr__(self):
        return f"<Doctor {self.first_name} {self.last_name}>"
