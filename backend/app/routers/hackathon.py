"""Module 11 — Hackathon-to-Hiring Pipeline endpoints."""

from __future__ import annotations

from fastapi import APIRouter, Depends, Query
from sqlalchemy import select
from sqlalchemy.orm import Session
from starlette.concurrency import run_in_threadpool

from app.core.database import get_db
from app.core.errors import ApiError
from app.models.hackathon import HackathonEvent, OfferDraft, Ranking, Submission
from app.schemas.hackathon import (
    ConsentUpdate,
    EventCreate,
    EventResponse,
    MemberCreate,
    MemberResponse,
    OfferRequest,
    OfferResponse,
    OfferStatusUpdate,
    RankingResponse,
    SubmissionCreate,
    SubmissionResponse,
)
from app.services import hackathon_service

router = APIRouter(prefix="/hackathon", tags=["Module 11 — Hackathon-to-Hiring"])


# ---------------------------------------------------------------------------- events


@router.post("/events", response_model=EventResponse, status_code=201)
def create_event(payload: EventCreate, db: Session = Depends(get_db)):
    event = hackathon_service.create_event(
        db,
        slug=payload.slug,
        name=payload.name,
        description=payload.description,
        organizer=payload.organizer,
        starts_at=payload.starts_at,
        ends_at=payload.ends_at,
    )
    return EventResponse.model_validate(event)


@router.get("/events", response_model=list[EventResponse])
def list_events(limit: int = Query(default=50, ge=1, le=200), db: Session = Depends(get_db)):
    events = db.scalars(select(HackathonEvent).order_by(HackathonEvent.created_at.desc()).limit(limit)).all()
    return [EventResponse.model_validate(e) for e in events]


@router.get("/events/{event_ref}", response_model=EventResponse)
def get_event(event_ref: str, db: Session = Depends(get_db)):
    return EventResponse.model_validate(hackathon_service.get_event(db, event_ref))


# ----------------------------------------------------------------------- submissions


@router.post("/events/{event_ref}/submissions", response_model=SubmissionResponse, status_code=201)
def create_submission(event_ref: str, payload: SubmissionCreate, db: Session = Depends(get_db)):
    """`submission_key` is the handle Module 9 and Module 10 use to attach their evidence."""
    event = hackathon_service.get_event(db, event_ref)
    submission = hackathon_service.create_submission(
        db,
        event=event,
        submission_key=payload.submission_key,
        team_name=payload.team_name,
        project_title=payload.project_title,
        problem_statement=payload.problem_statement,
        solution_summary=payload.solution_summary,
        tech_stack=payload.tech_stack,
        repo_url=payload.repo_url,
        demo_url=payload.demo_url,
    )
    return SubmissionResponse.model_validate(submission)


@router.get("/events/{event_ref}/submissions", response_model=list[SubmissionResponse])
def list_submissions(event_ref: str, db: Session = Depends(get_db)):
    event = hackathon_service.get_event(db, event_ref)
    submissions = db.scalars(
        select(Submission).where(Submission.event_id == event.id).order_by(Submission.created_at.asc())
    ).all()
    return [SubmissionResponse.model_validate(s) for s in submissions]


@router.get("/submissions/{submission_ref}", response_model=SubmissionResponse)
def get_submission(submission_ref: str, db: Session = Depends(get_db)):
    return SubmissionResponse.model_validate(hackathon_service.get_submission(db, submission_ref))


@router.get("/submissions/{submission_ref}/score")
def get_submission_score(submission_ref: str, db: Session = Depends(get_db)):
    """Live ProjectScore breakdown, showing which modules supplied which component."""
    from app.services import project_scoring

    submission = hackathon_service.get_submission(db, submission_ref)
    breakdown = project_scoring.compute(db, submission)
    ranking = db.scalar(
        select(Ranking).where(
            Ranking.event_id == submission.event_id, Ranking.submission_id == submission.id
        )
    )
    return {
        "submission_id": submission.id,
        "submission_key": submission.submission_key,
        "team_name": submission.team_name,
        "formula": "ProjectScore = pitch x 0.5 + technical_execution x 0.3 + verified_skills x 0.2",
        **breakdown,
        "stored_rank": ranking.rank if ranking else None,
        "stored_innovation_score": ranking.innovation_score if ranking else None,
    }


# --------------------------------------------------------------------------- members


@router.post("/submissions/{submission_ref}/members", response_model=MemberResponse, status_code=201)
def add_member(submission_ref: str, payload: MemberCreate, db: Session = Depends(get_db)):
    submission = hackathon_service.get_submission(db, submission_ref)
    member = hackathon_service.add_member(
        db,
        submission=submission,
        candidate_id=payload.candidate_id,
        display_name=payload.display_name,
        claimed_role=payload.claimed_role,
        github_username=payload.github_username,
        consent_to_share=payload.consent_to_share,
    )
    return MemberResponse.model_validate(member)


@router.patch(
    "/submissions/{submission_ref}/members/{candidate_id}/consent", response_model=MemberResponse
)
def update_consent(
    submission_ref: str, candidate_id: str, payload: ConsentUpdate, db: Session = Depends(get_db)
):
    """Candidate-controlled recruiter visibility for this event. Revocable at any time."""
    submission = hackathon_service.get_submission(db, submission_ref)
    member = hackathon_service.set_consent(
        db, submission=submission, candidate_id=candidate_id, consent=payload.consent_to_share
    )
    return MemberResponse.model_validate(member)


# --------------------------------------------------------------------------- ranking


@router.post("/events/{event_ref}/rank", response_model=list[RankingResponse], status_code=201)
def rank_event(event_ref: str, db: Session = Depends(get_db)):
    """Recompute ProjectScore + innovation for the whole event. No AI cost."""
    event = hackathon_service.get_event(db, event_ref)
    rankings = hackathon_service.rank_event(db, event)
    return [RankingResponse.model_validate(r) for r in rankings]


@router.get("/events/{event_ref}/leaderboard")
def get_leaderboard(
    event_ref: str,
    recruiter_view: bool = Query(default=False, description="Hide members who have not opted in"),
    db: Session = Depends(get_db),
):
    event = hackathon_service.get_event(db, event_ref)
    return hackathon_service.leaderboard(db, event, recruiter_view=recruiter_view)


@router.get("/events/{event_ref}/top-performers")
def get_top_performers(
    event_ref: str,
    limit: int = Query(default=10, ge=1, le=50),
    db: Session = Depends(get_db),
):
    """Consenting individuals from the highest-ranked teams — the recruiter entry point."""
    event = hackathon_service.get_event(db, event_ref)
    return hackathon_service.top_performers(db, event, limit=limit)


@router.post("/submissions/{submission_ref}/refresh-authenticity")
def refresh_authenticity(submission_ref: str, db: Session = Depends(get_db)):
    """Recompute Module 10 authenticity for every member of a team."""
    submission = hackathon_service.get_submission(db, submission_ref)
    return {
        "submission_key": submission.submission_key,
        "members": hackathon_service.refresh_member_authenticity(db, submission),
    }


# ---------------------------------------------------------------------------- offers


@router.post("/submissions/{submission_ref}/offer", response_model=OfferResponse, status_code=201)
async def draft_offer(submission_ref: str, payload: OfferRequest, db: Session = Depends(get_db)):
    """1-click AI offer draft. Requires the candidate's consent; never auto-sends."""
    submission = hackathon_service.get_submission(db, submission_ref)
    draft = await run_in_threadpool(
        hackathon_service.draft_offer,
        db,
        submission=submission,
        candidate_id=payload.candidate_id,
        role_title=payload.role_title,
        company=payload.company,
        recruiter_notes=payload.recruiter_notes or "",
    )
    return OfferResponse.model_validate(draft)


@router.get("/offers", response_model=list[OfferResponse])
def list_offers(
    candidate_id: str | None = Query(default=None),
    status: str | None = Query(default=None),
    limit: int = Query(default=50, ge=1, le=200),
    db: Session = Depends(get_db),
):
    stmt = select(OfferDraft)
    if candidate_id:
        stmt = stmt.where(OfferDraft.candidate_id == candidate_id)
    if status:
        stmt = stmt.where(OfferDraft.status == status)
    offers = db.scalars(stmt.order_by(OfferDraft.created_at.desc()).limit(limit)).all()
    return [OfferResponse.model_validate(o) for o in offers]


@router.get("/offers/{offer_id}", response_model=OfferResponse)
def get_offer(offer_id: str, db: Session = Depends(get_db)):
    offer = db.get(OfferDraft, offer_id)
    if not offer:
        raise ApiError(f"Offer draft '{offer_id}' not found.", code="not_found", status_code=404)
    return OfferResponse.model_validate(offer)


@router.patch("/offers/{offer_id}", response_model=OfferResponse)
def update_offer(offer_id: str, payload: OfferStatusUpdate, db: Session = Depends(get_db)):
    """Recruiter approval gate. `sent` is rejected unless the draft was approved first."""
    return OfferResponse.model_validate(hackathon_service.update_offer_status(db, offer_id, payload.status))


@router.get("/capabilities")
def hackathon_capabilities():
    """Which ProjectScore components are wired up in this deployment."""
    return {
        "project_score_formula": "pitch x 0.5 + technical_execution x 0.3 + verified_skills x 0.2",
        "components": {
            "pitch": {"source": "module_9_pitch", "available": True},
            "technical_execution": {
                "source": "module_10_git_forensics",
                "available": True,
                "note": "Uses commit organic score. Module 8's team-contribution signal should supersede this.",
            },
            "verified_skills": {
                "source": "module_6_skill_verification",
                "available": False,
                "note": "Not implemented yet; its weight is redistributed across available components.",
            },
        },
        "weight_redistribution": "Weights renormalise over available components; coverage_pct reports how much was scored.",
        "innovation_scoring": "Relative to other submissions in the same event (shingle + keyword Jaccard; pgvector pending Module 5).",
        "consent": "Recruiter visibility is per-submission opt-in, defaults to off, and is revocable.",
        "offers": "AI-drafted, grounded in verified project facts, held for recruiter approval. Never auto-sent.",
        "limitations": [
            "Team per-member contribution breakdown needs Module 8.",
            "Cross-submission comparison is write-up level, not source code.",
            "Offer drafts never state salary, equity or start date.",
        ],
    }
