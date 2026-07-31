"""Request/response models for Module 10 — Trust & Git-Forensics Fraud Guard."""

from __future__ import annotations

from datetime import datetime, timezone
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_serializer, field_validator

Severity = Literal["ok", "info", "warning", "critical"]


def _iso_utc(value: datetime) -> str:
    if value.tzinfo is None:
        value = value.replace(tzinfo=timezone.utc)
    return value.isoformat()


def _blank_to_none(value):
    if isinstance(value, str) and not value.strip():
        return None
    return value


# ------------------------------------------------------------------------ requests


class GitForensicsRequest(BaseModel):
    repo: str = Field(min_length=3, max_length=300, description="GitHub URL or owner/repo")
    candidate_id: str | None = Field(default=None, max_length=64)
    submission_id: str | None = Field(default=None, max_length=64)
    max_commits: int | None = Field(default=None, ge=5, le=100)

    _norm = field_validator("candidate_id", "submission_id", mode="before")(_blank_to_none)


class DuplicateScanRequest(BaseModel):
    candidate_id: str = Field(min_length=1, max_length=64)
    full_name: str | None = Field(default=None, max_length=190)
    email: str | None = Field(default=None, max_length=190)
    phone: str | None = Field(default=None, max_length=40)
    github_username: str | None = Field(default=None, max_length=120)
    resume_text: str | None = Field(default=None, max_length=40_000)

    _norm = field_validator(
        "full_name", "email", "phone", "github_username", "resume_text", mode="before"
    )(_blank_to_none)


# ----------------------------------------------------------------------- responses


class GitForensicsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    candidate_id: str | None = None
    submission_id: str | None = None
    repo_full_name: str
    default_branch: str
    commits_analyzed: int
    contributors: int
    total_additions: int
    total_deletions: int
    dump_commits: int
    history_span_hours: float
    organic_score: float | None = None
    signed_commits: int
    verified_signatures: int
    findings: list = Field(validation_alias="findings_json")
    velocity: list = Field(validation_alias="velocity_json")
    signature: dict = Field(validation_alias="signature_json")
    analyzed_at: datetime

    @field_serializer("analyzed_at")
    def _ser(self, value: datetime) -> str:
        return _iso_utc(value)


class CertificateResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    candidate_id: str | None = None
    filename: str
    file_sha256: str
    file_size_bytes: int
    issuer: str
    credential_id: str
    title: str
    status: str
    verifier_url: str
    has_public_verifier: bool
    requires_manual_review: bool
    evidence: dict = Field(validation_alias="evidence_json")
    verified_at: datetime

    @field_serializer("verified_at")
    def _ser(self, value: datetime) -> str:
        return _iso_utc(value)


class AuthenticityResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    candidate_id: str
    score: float
    severity: str
    recommendation: str
    signals_considered: int
    deductions: list = Field(validation_alias="deductions_json")
    components: dict = Field(validation_alias="components_json")
    coverage: dict = Field(validation_alias="coverage_json")
    summary: str
    summary_source: str
    computed_at: datetime

    @field_serializer("computed_at")
    def _ser(self, value: datetime) -> str:
        return _iso_utc(value)


class SignalItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    module: str
    signal_type: str
    severity: Severity
    source: str
    detail: str
    candidate_id: str | None = None
    submission_id: str | None = None
    reference_id: str | None = None
    evidence: dict = Field(validation_alias="evidence_json")
    created_at: datetime

    @field_serializer("created_at")
    def _ser(self, value: datetime) -> str:
        return _iso_utc(value)
