"""Module 12 — Hiring Analytics Dashboard endpoints (plus pipeline tracking)."""

from __future__ import annotations

from fastapi import APIRouter, Depends, Query
from sqlalchemy import select
from sqlalchemy.orm import Session
from starlette.concurrency import run_in_threadpool

from app.core.database import get_db
from app.core.errors import ApiError
from app.models.analytics import ALL_STAGES, PIPELINE_STAGES, SOURCES, PipelineStatus
from app.schemas.analytics import (
    PipelineEntryCreate,
    PipelineEntryResponse,
    SnapshotResponse,
    StageUpdate,
)
from app.services import analytics_service, pipeline_service

router = APIRouter(prefix="/analytics", tags=["Module 12 — Hiring Analytics"])


# -------------------------------------------------------------------------- pipeline


@router.post("/pipeline", response_model=PipelineEntryResponse, status_code=201)
def add_to_pipeline(payload: PipelineEntryCreate, db: Session = Depends(get_db)):
    """Put a candidate into a job's pipeline. Idempotent per (candidate, job)."""
    status = pipeline_service.enter_pipeline(
        db,
        candidate_id=payload.candidate_id,
        job_id=payload.job_id,
        stage=payload.stage,
        source=payload.source,
        event_id=payload.event_id,
        submission_key=payload.submission_key,
        changed_by=payload.changed_by,
        notes=payload.notes,
    )
    return PipelineEntryResponse.model_validate(status)


@router.patch(
    "/pipeline/{candidate_id}/{job_id}", response_model=PipelineEntryResponse
)
def move_stage(candidate_id: str, job_id: str, payload: StageUpdate, db: Session = Depends(get_db)):
    """Move a candidate to a new stage. Every change is logged for the funnel."""
    status = pipeline_service.get_status(db, candidate_id=candidate_id, job_id=job_id)
    updated = pipeline_service.advance(
        db, status=status, stage=payload.stage, changed_by=payload.changed_by, notes=payload.notes
    )
    return PipelineEntryResponse.model_validate(updated)


@router.get("/pipeline", response_model=list[PipelineEntryResponse])
def list_pipeline(
    job_id: str | None = Query(default=None),
    candidate_id: str | None = Query(default=None),
    stage: str | None = Query(default=None),
    limit: int = Query(default=100, ge=1, le=500),
    db: Session = Depends(get_db),
):
    """Kanban data source: current stage for every tracked candidate."""
    stmt = select(PipelineStatus)
    if job_id:
        stmt = stmt.where(PipelineStatus.job_id == job_id)
    if candidate_id:
        stmt = stmt.where(PipelineStatus.candidate_id == candidate_id)
    if stage:
        if stage not in ALL_STAGES:
            raise ApiError(
                f"Unknown stage '{stage}'. Valid: {', '.join(ALL_STAGES)}.",
                code="invalid_stage",
                status_code=422,
            )
        stmt = stmt.where(PipelineStatus.stage == stage)
    rows = db.scalars(stmt.order_by(PipelineStatus.updated_at.desc()).limit(limit)).all()
    return [PipelineEntryResponse.model_validate(r) for r in rows]


@router.get("/pipeline/{candidate_id}/{job_id}", response_model=PipelineEntryResponse)
def get_pipeline_entry(candidate_id: str, job_id: str, db: Session = Depends(get_db)):
    status = pipeline_service.get_status(db, candidate_id=candidate_id, job_id=job_id)
    return PipelineEntryResponse.model_validate(status)


# --------------------------------------------------------------------------- reports


@router.get("/funnel")
def get_funnel(job_id: str | None = Query(default=None), db: Session = Depends(get_db)):
    """Stage counts, conversion between stages, and time-to-hire."""
    return analytics_service.funnel(db, job_id=job_id)


@router.get("/quality")
def get_quality(db: Session = Depends(get_db)):
    """Do the people we hire score better than those we don't?"""
    return analytics_service.quality_metrics(db)


@router.get("/sources")
def get_sources(db: Session = Depends(get_db)):
    return analytics_service.source_analytics(db)


@router.get("/trust")
def get_trust(db: Session = Depends(get_db)):
    """Fraud/trust panel, aggregated from Module 10."""
    return analytics_service.trust_overview(db)


@router.get("/skill-demand")
def get_skill_demand(limit: int = Query(default=15, ge=1, le=50), db: Session = Depends(get_db)):
    return analytics_service.skill_demand(db, limit=limit)


@router.get("/dashboard")
def get_dashboard(job_id: str | None = Query(default=None), db: Session = Depends(get_db)):
    """Everything in one call, computed live. Use snapshots for demo performance."""
    return analytics_service.dashboard(db, job_id=job_id)


# -------------------------------------------------------------------------- snapshots


@router.post("/snapshots", response_model=SnapshotResponse, status_code=201)
async def create_snapshot(
    scope: str = Query(default="global", max_length=64),
    with_narrative: bool = Query(default=False, description="Generate the LLM narrative (one Gemini call)"),
    db: Session = Depends(get_db),
):
    """Cache the dashboard. The PRD wants the narrative generated on a schedule, not per view."""
    snapshot = await run_in_threadpool(
        analytics_service.build_snapshot, db, scope=scope, with_narrative=with_narrative
    )
    return SnapshotResponse.model_validate(snapshot)


@router.get("/snapshots/latest", response_model=SnapshotResponse)
def get_latest_snapshot(scope: str = Query(default="global"), db: Session = Depends(get_db)):
    snapshot = analytics_service.latest_snapshot(db, scope=scope)
    if snapshot is None:
        raise ApiError(
            f"No snapshot stored for scope '{scope}'. POST /analytics/snapshots first.",
            code="not_found",
            status_code=404,
        )
    return SnapshotResponse.model_validate(snapshot)


@router.get("/capabilities")
def analytics_capabilities():
    """Which metrics have real data behind them in this deployment."""
    return {
        "stages": list(PIPELINE_STAGES) + ["rejected", "withdrawn"],
        "sources": list(SOURCES),
        "metrics": {
            "hiring_funnel": {"available": True, "source": "pipeline_transitions"},
            "time_to_hire": {"available": True, "source": "pipeline_transitions"},
            "quality_project_score": {"available": True, "source": "module_11"},
            "quality_authenticity": {"available": True, "source": "module_10"},
            "quality_pitch_score": {"available": True, "source": "module_9"},
            "quality_talent_score": {"available": False, "source": "module_2", "status": "not implemented"},
            "quality_match_pct": {"available": False, "source": "module_5", "status": "not implemented"},
            "source_analytics": {"available": True, "source": "pipeline_status"},
            "fraud_trust_overview": {"available": True, "source": "module_10"},
            "skill_demand": {
                "available": True,
                "source": "module_11 submission tech stacks",
                "note": "Candidate-side demand. Module 4's role benchmarks will add the employer side.",
            },
        },
        "narrative": "Cached in analytics_snapshots; generated on request, not per page load.",
        "limitations": [
            "Every metric reflects only what has been tracked; small samples are directional.",
            "pipeline_status is owned here because Module 12 is its only consumer.",
        ],
    }
