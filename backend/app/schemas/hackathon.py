"""Request/response models for Module 11 — Hackathon-to-Hiring Pipeline."""

from __future__ import annotations

import re
from datetime import datetime, timezone

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    field_serializer,
    field_validator,
    model_validator,
)

SLUG_PATTERN = re.compile(r"^[a-z0-9][a-z0-9-]{1,78}[a-z0-9]$")


def _iso_utc(value: datetime) -> str:
    if value.tzinfo is None:
        value = value.replace(tzinfo=timezone.utc)
    return value.isoformat()


def _blank_to_none(value):
    if isinstance(value, str) and not value.strip():
        return None
    return value


# ------------------------------------------------------------------------ requests


class EventCreate(BaseModel):
    slug: str = Field(min_length=3, max_length=80, description="URL-safe identifier, e.g. logic-loop-2026")
    name: str = Field(min_length=2, max_length=190)
    description: str = ""
    organizer: str = ""
    starts_at: datetime | None = None
    ends_at: datetime | None = None

    @field_validator("slug")
    @classmethod
    def _valid_slug(cls, value: str) -> str:
        slug = value.strip().lower()
        if not SLUG_PATTERN.match(slug):
            raise ValueError("slug must be lowercase alphanumeric with hyphens, e.g. 'logic-loop-2026'")
        return slug

    @field_validator("ends_at")
    @classmethod
    def _ends_after_starts(cls, value, info):
        starts = info.data.get("starts_at")
        if value and starts and value < starts:
            raise ValueError("ends_at must be after starts_at")
        return value


class SubmissionCreate(BaseModel):
    submission_key: str = Field(min_length=2, max_length=64, description="Stable handle shared with Modules 9 and 10")
    team_name: str = Field(min_length=1, max_length=190)
    project_title: str = Field(default="", max_length=255)
    problem_statement: str = ""
    solution_summary: str = ""
    tech_stack: str = Field(default="", max_length=500)
    repo_url: str = Field(default="", max_length=300)
    demo_url: str = Field(default="", max_length=300)


class MemberCreate(BaseModel):
    candidate_id: str = Field(min_length=1, max_length=64)
    display_name: str = Field(default="", max_length=190)
    claimed_role: str = Field(default="", max_length=120)
    github_username: str = Field(default="", max_length=120)
    consent_to_share: bool = False


class ConsentUpdate(BaseModel):
    consent_to_share: bool


class OfferRequest(BaseModel):
    candidate_id: str = Field(min_length=1, max_length=64)
    role_title: str = Field(min_length=2, max_length=190)
    company: str = Field(min_length=1, max_length=190)
    recruiter_notes: str | None = Field(default=None, max_length=1500)

    _norm = field_validator("recruiter_notes", mode="before")(_blank_to_none)


class OfferStatusUpdate(BaseModel):
    status: str = Field(description="draft | approved | sent | discarded")


# ----------------------------------------------------------------------- responses


class EventResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    slug: str
    name: str
    description: str
    organizer: str
    starts_at: datetime | None = None
    ends_at: datetime | None = None
    created_at: datetime

    @field_serializer("created_at", "starts_at", "ends_at")
    def _ser(self, value: datetime | None) -> str | None:
        return _iso_utc(value) if value else None


class MemberResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    candidate_id: str
    display_name: str
    claimed_role: str
    github_username: str
    consent_to_share: bool
    consent_updated_at: datetime | None = None

    @field_serializer("consent_updated_at")
    def _ser(self, value: datetime | None) -> str | None:
        return _iso_utc(value) if value else None


class SubmissionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    event_id: str
    submission_key: str
    team_name: str
    project_title: str
    problem_statement: str
    solution_summary: str
    tech_stack: str
    repo_url: str
    demo_url: str
    created_at: datetime
    members: list[MemberResponse] = Field(default_factory=list)

    @field_serializer("created_at")
    def _ser(self, value: datetime) -> str:
        return _iso_utc(value)


class RankingResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    event_id: str
    submission_id: str
    rank: int
    # Null when no component data was available. The column stores 0.0 for sortability,
    # so the true value is read back out of components_json.
    project_score: float | None = None
    innovation_score: float | None = None
    components: dict = Field(validation_alias="components_json")
    similarity: dict = Field(validation_alias="similarity_json")
    computed_at: datetime

    @model_validator(mode="after")
    def _true_project_score(self):
        """Report the real score, so an unscoreable submission reads null not 0.0."""
        if isinstance(self.components, dict) and "project_score" in self.components:
            object.__setattr__(self, "project_score", self.components["project_score"])
        return self

    @field_serializer("computed_at")
    def _ser(self, value: datetime) -> str:
        return _iso_utc(value)


class OfferResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    submission_id: str
    candidate_id: str
    role_title: str
    company: str
    subject: str
    body: str
    status: str
    grounding: dict = Field(validation_alias="grounding_json")
    model_used: str
    created_at: datetime
    updated_at: datetime | None = None

    @field_serializer("created_at", "updated_at")
    def _ser(self, value: datetime | None) -> str | None:
        return _iso_utc(value) if value else None
