"""Recruitment pipeline tracking — the data source for Module 12's funnel.

Every stage change is appended to `pipeline_transitions`, which is what makes
time-to-hire and stage-to-stage conversion answerable.
"""

from __future__ import annotations

import logging
from datetime import datetime, timezone

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.errors import ApiError
from app.models.analytics import ALL_STAGES, PipelineStatus, PipelineTransition
from app.models.hackathon import SubmissionMember

logger = logging.getLogger(__name__)


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


def enter_pipeline(
    db: Session,
    *,
    candidate_id: str,
    job_id: str,
    stage: str = "applied",
    source: str | None = None,
    event_id: str | None = None,
    submission_key: str | None = None,
    changed_by: str = "",
    notes: str = "",
) -> PipelineStatus:
    """Add a candidate to a job's pipeline, or move them if already present."""
    _validate_stage(stage)

    existing = db.scalar(
        select(PipelineStatus).where(
            PipelineStatus.candidate_id == candidate_id, PipelineStatus.job_id == job_id
        )
    )
    if existing:
        return advance(db, status=existing, stage=stage, changed_by=changed_by, notes=notes)

    resolved_source = source or _infer_source(db, candidate_id, submission_key)

    status = PipelineStatus(
        candidate_id=candidate_id,
        job_id=job_id,
        stage=stage,
        source=resolved_source,
        event_id=event_id,
        submission_key=submission_key,
        changed_by=changed_by,
        notes=notes,
    )
    db.add(status)
    db.flush()

    db.add(
        PipelineTransition(
            status_id=status.id,
            candidate_id=candidate_id,
            job_id=job_id,
            from_stage=None,
            to_stage=stage,
            changed_by=changed_by,
        )
    )
    db.commit()
    db.refresh(status)
    return status


def advance(
    db: Session, *, status: PipelineStatus, stage: str, changed_by: str = "", notes: str = ""
) -> PipelineStatus:
    """Move a candidate to a new stage, recording the transition."""
    _validate_stage(stage)

    if stage == status.stage:
        return status  # idempotent; no phantom transition

    previous = status.stage
    status.stage = stage
    status.updated_at = _utcnow()
    if changed_by:
        status.changed_by = changed_by
    if notes:
        status.notes = notes

    db.add(
        PipelineTransition(
            status_id=status.id,
            candidate_id=status.candidate_id,
            job_id=status.job_id,
            from_stage=previous,
            to_stage=stage,
            changed_by=changed_by,
        )
    )
    db.commit()
    db.refresh(status)
    return status


def get_status(db: Session, *, candidate_id: str, job_id: str) -> PipelineStatus:
    status = db.scalar(
        select(PipelineStatus).where(
            PipelineStatus.candidate_id == candidate_id, PipelineStatus.job_id == job_id
        )
    )
    if not status:
        raise ApiError(
            f"Candidate '{candidate_id}' is not in the pipeline for job '{job_id}'.",
            code="not_found",
            status_code=404,
        )
    return status


def _validate_stage(stage: str) -> None:
    if stage not in ALL_STAGES:
        raise ApiError(
            f"Unknown stage '{stage}'. Valid stages: {', '.join(ALL_STAGES)}.",
            code="invalid_stage",
            status_code=422,
        )


def _infer_source(db: Session, candidate_id: str, submission_key: str | None) -> str:
    """A candidate on any Module 11 submission is attributed to the hackathon channel."""
    if submission_key:
        return "hackathon"
    member = db.scalar(
        select(SubmissionMember).where(SubmissionMember.candidate_id == candidate_id).limit(1)
    )
    return "hackathon" if member else "unknown"
