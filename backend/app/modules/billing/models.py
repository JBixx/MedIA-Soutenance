"""
Paiement d'une téléconsultation : l'établissement (payeur) règle le spécialiste (bénéficiaire).
Distinct de `payments` (paiements patients de l'application mobile).
"""

import uuid
from datetime import datetime, timezone

from sqlalchemy import Column, String, DateTime, Integer, ForeignKey, Index
from sqlalchemy.dialects.postgresql import UUID

from app.core.database import Base


class TeleconsultPayment(Base):
    __tablename__ = "teleconsult_payments"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    appointment_id = Column(
        UUID(as_uuid=True), ForeignKey("appointments.id", ondelete="CASCADE"), nullable=False, unique=True
    )
    payer_id = Column(UUID(as_uuid=True), ForeignKey("doctors.id"), nullable=False, index=True)
    payee_id = Column(UUID(as_uuid=True), ForeignKey("doctors.id"), nullable=False, index=True)
    amount = Column(Integer, nullable=False)  # en XAF (pas de centimes)
    currency = Column(String(10), nullable=False, default="XAF")
    # mtn_momo | airtel_money | card | invoice
    method = Column(String(30), nullable=False)
    payer_phone = Column(String(30), nullable=True)
    # pending | paid | refunded | cancelled
    status = Column(String(20), nullable=False, default="pending")
    reference = Column(String(40), nullable=False, unique=True)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)
    paid_at = Column(DateTime(timezone=True), nullable=True)
    refunded_at = Column(DateTime(timezone=True), nullable=True)

    __table_args__ = (Index("ix_teleconsult_payments_payee_created", "payee_id", "created_at"),)
