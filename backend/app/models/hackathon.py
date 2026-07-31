"""Module 11 — Hackathon-to-Hiring Pipeline: persistence models."""

import uuid
from datetime import datetime, timezone

from sqlalchemy import JSON, Boolean, DateTime, Float, ForeignKey, Index, Integer, String, Text
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base

JsonColumn = JSON().with_variant(JSONB, "postgresql")


def _uuid() -> str:
    return str(uuid.uuid4())


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


class HackathonEvent(Base):
    __tablename__ = "hackathon_events"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    slug: Mapped[str] = mapped_column(String(80), unique=True, index=True)
    name: Mapped[str] = mapped_column(String(190))
    description: Mapped[str] = mapped_column(Text, default="")
    organizer: Mapped[str] = mapped_column(String(190), default="")
    starts_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    ends_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)

    submissions: Mapped[list["Submission"]] = relationship(
        back_populates="event", cascade="all, delete-orphan"
    )


class Submission(Base):
    """One team's hackathon entry. Links out to Module 9 and Module 10 evidence."""

    __tablename__ = "submissions"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    event_id: Mapped[str] = mapped_column(ForeignKey("hackathon_events.id", ondelete="CASCADE"), index=True)

    # Stable public handle used by Module 9 (`pitch_analyses.submission_id`) and Module 10.
    submission_key: Mapped[str] = mapped_column(String(64), index=True)

    team_name: Mapped[str] = mapped_column(String(190))
    project_title: Mapped[str] = mapped_column(String(255), default="")
    problem_statement: Mapped[str] = mapped_column(Text, default="")
    solution_summary: Mapped[str] = mapped_column(Text, default="")
    tech_stack: Mapped[str] = mapped_column(String(500), default="")
    repo_url: Mapped[str] = mapped_column(String(300), default="")
    demo_url: Mapped[str] = mapped_column(String(300), default="")

    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)

    event: Mapped[HackathonEvent] = relationship(back_populates="submissions")
    members: Mapped[list["SubmissionMember"]] = relationship(
        back_populates="submission", cascade="all, delete-orphan"
    )

    __table_args__ = (Index("ix_submissions_event_key", "event_id", "submission_key", unique=True),)


class SubmissionMember(Base):
    """A team member, with their own recruiter-visibility consent.

    Consent is per submission, not global: agreeing to be visible for one hackathon
    does not opt a candidate into every event.
    """

    __tablename__ = "submission_members"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    submission_id: Mapped[str] = mapped_column(ForeignKey("submissions.id", ondelete="CASCADE"), index=True)
    candidate_id: Mapped[str] = mapped_column(String(64), index=True)

    display_name: Mapped[str] = mapped_column(String(190), default="")
    claimed_role: Mapped[str] = mapped_column(String(120), default="")
    github_username: Mapped[str] = mapped_column(String(120), default="")

    # Explicit opt-in. Defaults to False so nobody is exposed by accident.
    consent_to_share: Mapped[bool] = mapped_column(Boolean, default=False)
    consent_updated_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    submission: Mapped[Submission] = relationship(back_populates="members")

    __table_args__ = (Index("ix_member_submission_candidate", "submission_id", "candidate_id", unique=True),)


class Ranking(Base):
    """Computed ProjectScore for one submission within one event."""

    __tablename__ = "rankings"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    event_id: Mapped[str] = mapped_column(String(36), index=True)
    submission_id: Mapped[str] = mapped_column(String(36), index=True)

    project_score: Mapped[float] = mapped_column(Float, default=0.0)
    innovation_score: Mapped[float | None] = mapped_column(Float, nullable=True)
    rank: Mapped[int] = mapped_column(Integer, default=0)

    # Which inputs were available, their values, and the renormalised weights.
    components_json: Mapped[dict] = mapped_column(JsonColumn, default=dict)
    similarity_json: Mapped[dict] = mapped_column(JsonColumn, default=dict)

    computed_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, index=True)

    __table_args__ = (Index("ix_rankings_event_submission", "event_id", "submission_id", unique=True),)


class OfferDraft(Base):
    """AI-drafted outreach/offer, held for recruiter approval before it goes anywhere."""

    __tablename__ = "offer_drafts"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    submission_id: Mapped[str] = mapped_column(String(36), index=True)
    candidate_id: Mapped[str] = mapped_column(String(64), index=True)

    role_title: Mapped[str] = mapped_column(String(190), default="")
    company: Mapped[str] = mapped_column(String(190), default="")
    subject: Mapped[str] = mapped_column(String(255), default="")
    body: Mapped[str] = mapped_column(Text, default="")

    # draft -> approved -> sent, or discarded. Nothing is ever auto-sent.
    status: Mapped[str] = mapped_column(String(16), default="draft", index=True)
    grounding_json: Mapped[dict] = mapped_column(JsonColumn, default=dict)
    model_used: Mapped[str] = mapped_column(String(64), default="")

    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, index=True)
    updated_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
