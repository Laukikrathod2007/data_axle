"""Shared trust/integrity signal table (Module 10's aggregation input).

Deliberately minimal and module-agnostic: every module that produces a
consistency or authenticity signal writes rows here as a side effect of its own
processing, and Module 10 aggregates them into a Candidate Authenticity Score.
Module 9 is the first writer.
"""

import uuid
from datetime import datetime, timezone

from sqlalchemy import JSON, DateTime, Index, String, Text
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base

JsonColumn = JSON().with_variant(JSONB, "postgresql")


def _uuid() -> str:
    return str(uuid.uuid4())


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


class FraudSignal(Base):
    __tablename__ = "fraud_signals"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)

    # Which module produced the signal, e.g. 'module_9_pitch'.
    module: Mapped[str] = mapped_column(String(32), index=True)
    signal_type: Mapped[str] = mapped_column(String(64), index=True)
    severity: Mapped[str] = mapped_column(String(16), index=True)  # ok | info | warning | critical
    # 'ai' for semantic judgment, 'deterministic' for reproducible computation.
    source: Mapped[str] = mapped_column(String(16), default="deterministic")

    candidate_id: Mapped[str | None] = mapped_column(String(64), index=True, nullable=True)
    submission_id: Mapped[str | None] = mapped_column(String(64), index=True, nullable=True)
    event_id: Mapped[str | None] = mapped_column(String(64), index=True, nullable=True)

    # Row in the producing module's own table (here: pitch_analyses.id).
    reference_id: Mapped[str | None] = mapped_column(String(36), index=True, nullable=True)

    detail: Mapped[str] = mapped_column(Text, default="")
    evidence_json: Mapped[dict] = mapped_column(JsonColumn, default=dict)

    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, index=True)

    __table_args__ = (Index("ix_fraud_signals_scope", "candidate_id", "submission_id"),)
