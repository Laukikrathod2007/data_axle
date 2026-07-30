"""Request / response models and AI-output validation for Module 9."""

from __future__ import annotations

from datetime import datetime, timezone
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_serializer, field_validator

Severity = Literal["ok", "info", "warning", "critical"]
Priority = Literal["high", "medium", "low"]


def _iso_utc(value: datetime) -> str:
    """SQLite drops tzinfo; timestamps are always stored as UTC, so re-stamp it."""
    if value.tzinfo is None:
        value = value.replace(tzinfo=timezone.utc)
    return value.isoformat()


# --------------------------------------------------------------- validated AI output


class AxisScore(BaseModel):
    level: int = Field(ge=0, le=3)
    score: float = Field(ge=0, le=100)
    evidence: str = ""
    slide_refs: list[str] = Field(default_factory=list)


class AxisScores(BaseModel):
    problem_understanding: AxisScore
    solution_clarity: AxisScore
    business_impact: AxisScore
    innovation: AxisScore
    technical_depth: AxisScore
    feasibility: AxisScore
    presentation_quality: AxisScore


class DriftFinding(BaseModel):
    slides: str
    severity: Severity = "info"
    issue: str


class DriftReport(BaseModel):
    verdict: Literal["aligned", "minor_drift", "major_drift"] = "aligned"
    drift_score: float = Field(default=0.0, ge=0, le=100)
    tech_stack_alignment: Literal["consistent", "partially_consistent", "inconsistent", "not_stated"] = "not_stated"
    findings: list[DriftFinding] = Field(default_factory=list)


class SlideSummary(BaseModel):
    slide_range: str
    title: str
    summary: str


class Suggestion(BaseModel):
    slide_ref: str
    priority: Priority = "medium"
    suggestion: str


class ContentOriginality(BaseModel):
    overused_phrases: list[str] = Field(default_factory=list)
    unsupported_claims: list[str] = Field(default_factory=list)
    observations: list[str] = Field(default_factory=list)


class PitchAIAnalysis(BaseModel):
    """Exactly what the Presentation Evaluation Agent is allowed to return."""

    model_config = ConfigDict(extra="ignore")

    deck_title: str = ""
    detected_slide_count: int = 0
    scores: AxisScores
    drift: DriftReport
    summary: str
    slide_summaries: list[SlideSummary] = Field(default_factory=list)
    suggestions: list[Suggestion] = Field(default_factory=list)
    content_originality: ContentOriginality = Field(default_factory=ContentOriginality)
    strengths: list[str] = Field(default_factory=list)
    risks: list[str] = Field(default_factory=list)


# ------------------------------------------------------------------------ requests


class AnalyzeDeckRequest(BaseModel):
    """Multipart form fields accompanying the uploaded deck."""

    submission_id: str | None = Field(default=None, max_length=64)
    candidate_id: str | None = Field(default=None, max_length=64)
    event_id: str | None = Field(default=None, max_length=64)
    context_notes: str | None = Field(default=None, max_length=2000)

    @field_validator("submission_id", "candidate_id", "event_id", "context_notes", mode="before")
    @classmethod
    def _blank_to_none(cls, value):
        if isinstance(value, str) and not value.strip():
            return None
        return value


# ----------------------------------------------------------------------- responses


class Flag(BaseModel):
    type: str
    severity: Severity
    detail: str
    source: Literal["ai", "deterministic"]


class DeckInfo(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    filename: str
    source_kind: str
    content_type: str
    slide_count: int
    file_sha256: str
    file_size_bytes: int
    submission_id: str | None = None
    candidate_id: str | None = None
    event_id: str | None = None
    extraction_meta: dict = Field(default_factory=dict)
    created_at: datetime

    @field_serializer("created_at")
    def _serialize_created_at(self, value: datetime) -> str:
        return _iso_utc(value)


class PitchAnalysisResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    deck_id: str
    submission_id: str | None = None
    overall_score: float
    scores: dict = Field(validation_alias="scores_json", serialization_alias="scores")
    drift: dict = Field(validation_alias="drift_json", serialization_alias="drift")
    genericness: dict = Field(validation_alias="genericness_json", serialization_alias="genericness")
    template_plagiarism: dict = Field(validation_alias="plagiarism_json", serialization_alias="template_plagiarism")
    slide_summaries: list = Field(validation_alias="slide_summaries_json", serialization_alias="slide_summaries")
    suggestions: list = Field(validation_alias="suggestions_json", serialization_alias="suggestions")
    flags: list = Field(validation_alias="flags_json", serialization_alias="flags")
    summary: str
    model_used: str
    analysis_mode: str
    analyzed_at: datetime

    @field_serializer("analyzed_at")
    def _serialize_analyzed_at(self, value: datetime) -> str:
        return _iso_utc(value)


class PitchAnalysisDetail(PitchAnalysisResponse):
    deck: DeckInfo


class PitchAnalysisListItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    deck_id: str
    submission_id: str | None = None
    overall_score: float
    summary: str
    flag_count: int = 0
    analyzed_at: datetime

    @field_serializer("analyzed_at")
    def _serialize_analyzed_at(self, value: datetime) -> str:
        return _iso_utc(value)
