"""Module 12 — Hiring Analytics: pipeline tracking + cached snapshots.

`pipeline_status` is specified under Recruiter Studio in the PRD, not as a numbered
module, and Module 12 is its only consumer ("each stage transition feeds Module 12's
hiring funnel directly"), so it lives here.

`pipeline_transitions` is an addition: a current-stage column alone cannot answer
time-to-hire or stage-to-stage conversion, both of which Module 12 is required to report.
"""

import uuid
from datetime import datetime, timezone

from sqlalchemy import JSON, DateTime, Float, ForeignKey, Index, Integer, String, Text
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base

JsonColumn = JSON().with_variant(JSONB, "postgresql")

# Ordered funnel. Terminal states are handled separately from progression.
PIPELINE_STAGES = (
    "applied",
    "shortlisted",
    "interview_scheduled",
    "interviewed",
    "offer",
    "hired",
)
TERMINAL_STAGES = ("hired", "rejected", "withdrawn")
ALL_STAGES = PIPELINE_STAGES + ("rejected", "withdrawn")

# Where the candidate entered from. 'hackathon' is derived from Module 11 membership.
SOURCES = ("hackathon", "direct", "referral", "inbound", "agency", "unknown")


def _uuid() -> str:
    return str(uuid.uuid4())


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


class PipelineStatus(Base):
    """Current stage for one candidate against one job."""

    __tablename__ = "pipeline_status"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    candidate_id: Mapped[str] = mapped_column(String(64), index=True)
    job_id: Mapped[str] = mapped_column(String(64), index=True)

    stage: Mapped[str] = mapped_column(String(32), index=True, default="applied")
    source: Mapped[str] = mapped_column(String(24), index=True, default="unknown")

    # Set when Module 11 supplied the candidate, so source analytics can attribute them.
    event_id: Mapped[str | None] = mapped_column(String(64), index=True, nullable=True)
    submission_key: Mapped[str | None] = mapped_column(String(64), index=True, nullable=True)

    entered_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, index=True)
    changed_by: Mapped[str] = mapped_column(String(120), default="")

    notes: Mapped[str] = mapped_column(Text, default="")

    transitions: Mapped[list["PipelineTransition"]] = relationship(
        back_populates="status",
        cascade="all, delete-orphan",
        order_by="PipelineTransition.occurred_at",
    )

    __table_args__ = (Index("ix_pipeline_candidate_job", "candidate_id", "job_id", unique=True),)


class PipelineTransition(Base):
    """One stage change. The basis for time-to-hire and conversion rates."""

    __tablename__ = "pipeline_transitions"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    status_id: Mapped[str] = mapped_column(ForeignKey("pipeline_status.id", ondelete="CASCADE"), index=True)

    candidate_id: Mapped[str] = mapped_column(String(64), index=True)
    job_id: Mapped[str] = mapped_column(String(64), index=True)

    from_stage: Mapped[str | None] = mapped_column(String(32), nullable=True)
    to_stage: Mapped[str] = mapped_column(String(32), index=True)
    changed_by: Mapped[str] = mapped_column(String(120), default="")
    occurred_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, index=True)

    status: Mapped[PipelineStatus] = relationship(back_populates="transitions")


class AnalyticsSnapshot(Base):
    """Cached dashboard payload, including the LLM narrative.

    The PRD is explicit that the narrative is generated on a schedule rather than per
    page load, so it is stored rather than recomputed on every request.
    """

    __tablename__ = "analytics_snapshots"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    scope: Mapped[str] = mapped_column(String(64), index=True, default="global")

    metrics_json: Mapped[dict] = mapped_column(JsonColumn, default=dict)
    narrative: Mapped[str] = mapped_column(Text, default="")
    narrative_source: Mapped[str] = mapped_column(String(32), default="deterministic")

    candidates_tracked: Mapped[int] = mapped_column(Integer, default=0)
    hires: Mapped[int] = mapped_column(Integer, default=0)
    median_time_to_hire_days: Mapped[float | None] = mapped_column(Float, nullable=True)

    generated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, index=True)
