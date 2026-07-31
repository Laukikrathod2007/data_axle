"""Module 10 — Data Axle Trust & Git-Forensics Fraud Guard: persistence models.

The shared `fraud_signals` table lives in models/fraud.py because every module
writes to it. These tables are Module 10's own evidence stores.
"""

import uuid
from datetime import datetime, timezone

from sqlalchemy import JSON, Boolean, DateTime, Float, Index, Integer, String, Text
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base

JsonColumn = JSON().with_variant(JSONB, "postgresql")


def _uuid() -> str:
    return str(uuid.uuid4())


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


class CommitForensicsLog(Base):
    """One Git-Forensics run over one repository."""

    __tablename__ = "commit_forensics_log"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    candidate_id: Mapped[str | None] = mapped_column(String(64), index=True, nullable=True)
    submission_id: Mapped[str | None] = mapped_column(String(64), index=True, nullable=True)

    repo_full_name: Mapped[str] = mapped_column(String(255), index=True)  # owner/repo
    default_branch: Mapped[str] = mapped_column(String(120), default="")

    commits_analyzed: Mapped[int] = mapped_column(Integer, default=0)
    contributors: Mapped[int] = mapped_column(Integer, default=0)
    total_additions: Mapped[int] = mapped_column(Integer, default=0)
    total_deletions: Mapped[int] = mapped_column(Integer, default=0)

    # Commit-velocity outcome
    dump_commits: Mapped[int] = mapped_column(Integer, default=0)
    history_span_hours: Mapped[float] = mapped_column(Float, default=0.0)
    # 0-100, higher = more organic. NULL for an empty repo (no evidence, not "suspicious").
    organic_score: Mapped[float | None] = mapped_column(Float, nullable=True)

    # Cryptographic signature outcome
    signed_commits: Mapped[int] = mapped_column(Integer, default=0)
    verified_signatures: Mapped[int] = mapped_column(Integer, default=0)

    findings_json: Mapped[list] = mapped_column(JsonColumn, default=list)
    velocity_json: Mapped[list] = mapped_column(JsonColumn, default=list)
    signature_json: Mapped[dict] = mapped_column(JsonColumn, default=dict)

    analyzed_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, index=True)


class CertificateVerification(Base):
    """SHA-256 fingerprint plus issuer-verifier outcome for one certificate."""

    __tablename__ = "certificate_verifications"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    candidate_id: Mapped[str | None] = mapped_column(String(64), index=True, nullable=True)

    filename: Mapped[str] = mapped_column(String(255), default="")
    content_type: Mapped[str] = mapped_column(String(120), default="")
    file_sha256: Mapped[str] = mapped_column(String(64), index=True)
    file_size_bytes: Mapped[int] = mapped_column(Integer, default=0)

    issuer: Mapped[str] = mapped_column(String(120), default="unknown")
    credential_id: Mapped[str] = mapped_column(String(190), default="")
    title: Mapped[str] = mapped_column(String(255), default="")

    # verified | unverifiable | verifier_unreachable | contradicted | duplicate_hash
    status: Mapped[str] = mapped_column(String(32), index=True, default="unverifiable")
    verifier_url: Mapped[str] = mapped_column(Text, default="")
    has_public_verifier: Mapped[bool] = mapped_column(Boolean, default=False)
    requires_manual_review: Mapped[bool] = mapped_column(Boolean, default=True)

    evidence_json: Mapped[dict] = mapped_column(JsonColumn, default=dict)
    verified_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, index=True)


class CandidateIdentity(Base):
    """Minimal identity record used for duplicate-profile detection.

    STAND-IN: Module 1 owns the real `profiles` table. Once it lands, either point
    duplicate_detection at `profiles` or have Module 1's fusion step write here too.
    """

    __tablename__ = "candidate_identities"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    candidate_id: Mapped[str] = mapped_column(String(64), index=True)

    full_name: Mapped[str] = mapped_column(String(190), default="")
    email: Mapped[str] = mapped_column(String(190), default="", index=True)
    phone: Mapped[str] = mapped_column(String(40), default="", index=True)
    github_username: Mapped[str] = mapped_column(String(120), default="", index=True)

    # Normalised forms, so exact matching is not defeated by formatting.
    email_normalized: Mapped[str] = mapped_column(String(190), default="", index=True)
    phone_normalized: Mapped[str] = mapped_column(String(40), default="", index=True)
    name_normalized: Mapped[str] = mapped_column(String(190), default="", index=True)

    resume_text: Mapped[str] = mapped_column(Text, default="")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)

    __table_args__ = (Index("ix_candidate_identities_lookup", "email_normalized", "phone_normalized"),)


class AuthenticityScore(Base):
    """Aggregated Candidate Authenticity Score — a risk score, never a verdict."""

    __tablename__ = "authenticity_scores"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    candidate_id: Mapped[str] = mapped_column(String(64), index=True)

    score: Mapped[float] = mapped_column(Float, default=100.0)  # 100 = no concerns found
    severity: Mapped[str] = mapped_column(String(16), default="clear")  # clear|low|medium|high
    recommendation: Mapped[str] = mapped_column(String(32), default="proceed")

    signals_considered: Mapped[int] = mapped_column(Integer, default=0)
    deductions_json: Mapped[list] = mapped_column(JsonColumn, default=list)
    components_json: Mapped[dict] = mapped_column(JsonColumn, default=dict)
    coverage_json: Mapped[dict] = mapped_column(JsonColumn, default=dict)

    summary: Mapped[str] = mapped_column(Text, default="")
    summary_source: Mapped[str] = mapped_column(String(32), default="deterministic")

    computed_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, index=True)
