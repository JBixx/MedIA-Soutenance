"""Ensure additive v2 columns exist on already-created tables (no Alembic)."""

from sqlalchemy import text
from sqlalchemy.engine import Engine


def ensure_v2_schema(engine: Engine) -> None:
    statements = [
        "ALTER TABLE doctors ADD COLUMN IF NOT EXISTS account_role VARCHAR(20) NOT NULL DEFAULT 'specialist'",
        "ALTER TABLE appointments ADD COLUMN IF NOT EXISTS priority VARCHAR(20) NOT NULL DEFAULT 'medium'",
        "ALTER TABLE appointments ADD COLUMN IF NOT EXISTS requesting_facility VARCHAR(200)",
        "ALTER TABLE appointments ADD COLUMN IF NOT EXISTS requesting_doctor_id UUID",
        "ALTER TABLE appointments ADD COLUMN IF NOT EXISTS ai_summary TEXT",
        "ALTER TABLE appointments ADD COLUMN IF NOT EXISTS ai_prediagnosis TEXT",
        "ALTER TABLE appointments ADD COLUMN IF NOT EXISTS exams_notes TEXT",
        "ALTER TABLE doctors ADD COLUMN IF NOT EXISTS token_version INTEGER NOT NULL DEFAULT 0",
        "ALTER TABLE doctors ADD COLUMN IF NOT EXISTS preferences JSONB",
        "ALTER TABLE appointments ADD COLUMN IF NOT EXISTS ai_prediction JSONB",
        "ALTER TABLE doctors ADD COLUMN IF NOT EXISTS contract_status VARCHAR(20) NOT NULL DEFAULT 'approved'",
        "ALTER TABLE doctors ADD COLUMN IF NOT EXISTS contract_path VARCHAR(500)",
        "ALTER TABLE doctors ADD COLUMN IF NOT EXISTS contract_submitted_at TIMESTAMPTZ",
        "ALTER TABLE doctors ADD COLUMN IF NOT EXISTS contract_reviewed_at TIMESTAMPTZ",
        "ALTER TABLE doctors ADD COLUMN IF NOT EXISTS contract_note TEXT",
        "ALTER TABLE messages ADD COLUMN IF NOT EXISTS prescription_id UUID REFERENCES prescriptions(id) ON DELETE SET NULL",
    ]
    with engine.begin() as conn:
        for stmt in statements:
            try:
                conn.execute(text(stmt))
            except Exception:
                # SQLite / older engines: ignore if unsupported
                pass
