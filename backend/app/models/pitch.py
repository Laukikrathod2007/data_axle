"""Module 9 — AI PPT Analyzer & Presentation Intelligence: persistence models."""

import uuid
from datetime import datetime, timezone

from sqlalchemy import JSON, DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base

# JSONB on Postgres/Supabase, plain JSON on SQLite for local runs.
JsonColumn = JSON().with_variant(JSONB, "postgresql")


def _uuid() -> str:
    return str(uuid.uuid4())


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


class PitchDeck(Base):
    """An uploaded pitch deck plus everything extracted deterministically from it."""

    __tablename__ = "pitch_decks"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)

    # Loose links — Module 11 owns `submissions`, Module 1 owns `profiles`.
    submission_id: Mapped[str | None] = mapped_column(String(64), index=True, nullable=True)
    candidate_id: Mapped[str | None] = mapped_column(String(64), index=True, nullable=True)
    event_id: Mapped[str | None] = mapped_column(String(64), index=True, nullable=True)

    filename: Mapped[str] = mapped_column(String(255))
    content_type: Mapped[str] = mapped_column(String(120))
    source_kind: Mapped[str] = mapped_column(String(16))  # 'pdf' | 'pptx'
    file_size_bytes: Mapped[int] = mapped_column(Integer)
    file_sha256: Mapped[str] = mapped_column(String(64), index=True)

    slide_count: Mapped[int] = mapped_column(Integer, default=0)
    extracted_text: Mapped[str] = mapped_column(Text, default="")
    slide_texts: Mapped[list] = mapped_column(JsonColumn, default=list)
    layout_fingerprints: Mapped[list] = mapped_column(JsonColumn, default=list)
    extraction_meta: Mapped[dict] = mapped_column(JsonColumn, default=dict)

    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)

    analyses: Mapped[list["PitchAnalysis"]] = relationship(
        back_populates="deck",
        cascade="all, delete-orphan",
        order_by="PitchAnalysis.analyzed_at.desc()",
    )


class PitchAnalysis(Base):
    """Scores, drift findings, flags and suggestions for one analysis run of a deck."""

    __tablename__ = "pitch_analyses"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    deck_id: Mapped[str] = mapped_column(ForeignKey("pitch_decks.id", ondelete="CASCADE"), index=True)
    submission_id: Mapped[str | None] = mapped_column(String(64), index=True, nullable=True)

    overall_score: Mapped[float] = mapped_column(default=0.0)
    scores_json: Mapped[dict] = mapped_column(JsonColumn, default=dict)
    drift_json: Mapped[dict] = mapped_column(JsonColumn, default=dict)
    genericness_json: Mapped[dict] = mapped_column(JsonColumn, default=dict)
    plagiarism_json: Mapped[dict] = mapped_column(JsonColumn, default=dict)
    slide_summaries_json: Mapped[list] = mapped_column(JsonColumn, default=list)
    suggestions_json: Mapped[list] = mapped_column(JsonColumn, default=list)
    flags_json: Mapped[list] = mapped_column(JsonColumn, default=list)

    summary: Mapped[str] = mapped_column(Text, default="")
    model_used: Mapped[str] = mapped_column(String(64), default="")
    analysis_mode: Mapped[str] = mapped_column(String(32), default="")  # native_pdf | extracted_text
    analyzed_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, index=True)

    deck: Mapped[PitchDeck] = relationship(back_populates="analyses")
