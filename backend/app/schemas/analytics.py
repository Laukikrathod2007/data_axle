"""Request/response models for Module 12 — Hiring Analytics."""

from __future__ import annotations

from datetime import datetime, timezone

from pydantic import BaseModel, ConfigDict, Field, field_serializer, field_validator

from app.models.analytics import ALL_STAGES, SOURCES


def _iso_utc(value: datetime) -> str:
    if value.tzinfo is None:
        value = value.replace(tzinfo=timezone.utc)
    return value.isoformat()


# ------------------------------------------------------------------------ requests


class PipelineEntryCreate(BaseModel):
    candidate_id: str = Field(min_length=1, max_length=64)
    job_id: str = Field(min_length=1, max_length=64)
    stage: str = "applied"
    source: str | None = None
    event_id: str | None = Field(default=None, max_length=64)
    submission_key: str | None = Field(default=None, max_length=64)
    changed_by: str = Field(default="", max_length=120)
    notes: str = ""

    @field_validator("stage")
    @classmethod
    def _valid_stage(cls, value: str) -> str:
        if value not in ALL_STAGES:
            raise ValueError(f"stage must be one of: {', '.join(ALL_STAGES)}")
        return value

    @field_validator("source")
    @classmethod
    def _valid_source(cls, value):
        if value is None or not str(value).strip():
            return None
        if value not in SOURCES:
            raise ValueError(f"source must be one of: {', '.join(SOURCES)}")
        return value


class StageUpdate(BaseModel):
    stage: str
    changed_by: str = Field(default="", max_length=120)
    notes: str = ""

    @field_validator("stage")
    @classmethod
    def _valid_stage(cls, value: str) -> str:
        if value not in ALL_STAGES:
            raise ValueError(f"stage must be one of: {', '.join(ALL_STAGES)}")
        return value


# ----------------------------------------------------------------------- responses


class TransitionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    from_stage: str | None = None
    to_stage: str
    changed_by: str
    occurred_at: datetime

    @field_serializer("occurred_at")
    def _ser(self, value: datetime) -> str:
        return _iso_utc(value)


class PipelineEntryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    candidate_id: str
    job_id: str
    stage: str
    source: str
    event_id: str | None = None
    submission_key: str | None = None
    changed_by: str
    notes: str
    entered_at: datetime
    updated_at: datetime
    transitions: list[TransitionResponse] = Field(default_factory=list)

    @field_serializer("entered_at", "updated_at")
    def _ser(self, value: datetime) -> str:
        return _iso_utc(value)


class SnapshotResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    scope: str
    metrics: dict = Field(validation_alias="metrics_json")
    narrative: str
    narrative_source: str
    candidates_tracked: int
    hires: int
    median_time_to_hire_days: float | None = None
    generated_at: datetime

    @field_serializer("generated_at")
    def _ser(self, value: datetime) -> str:
        return _iso_utc(value)
