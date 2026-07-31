"""Module 11 orchestration: events, submissions, ranking, leaderboards, offers.

Ranking is pure aggregation over other modules' output plus a deterministic
cross-submission comparison — no AI. The only LLM call in Module 11 is the offer draft.
"""

from __future__ import annotations

import logging
from datetime import datetime, timezone

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.errors import ApiError
from app.models.hackathon import HackathonEvent, OfferDraft, Ranking, Submission, SubmissionMember
from app.models.pitch import PitchAnalysis
from app.models.trust import AuthenticityScore
from app.services import authenticity, fraud_signals, innovation, project_scoring

logger = logging.getLogger(__name__)

# Cross-submission overlap is a Module 10 concern, so it is filed under that module's
# namespace in the shared table rather than Module 11's.
PLAGIARISM_MODULE = "module_10_trust"


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


# ---------------------------------------------------------------------------- events


def create_event(db: Session, *, slug: str, name: str, **fields) -> HackathonEvent:
    if db.scalar(select(HackathonEvent).where(HackathonEvent.slug == slug)):
        raise ApiError(f"An event with slug '{slug}' already exists.", code="duplicate_slug", status_code=409)
    event = HackathonEvent(slug=slug, name=name, **fields)
    db.add(event)
    db.commit()
    db.refresh(event)
    return event


def get_event(db: Session, event_ref: str) -> HackathonEvent:
    """Resolve by id or slug, whichever the caller used."""
    event = db.get(HackathonEvent, event_ref) or db.scalar(
        select(HackathonEvent).where(HackathonEvent.slug == event_ref)
    )
    if not event:
        raise ApiError(f"Event '{event_ref}' not found.", code="not_found", status_code=404)
    return event


# ----------------------------------------------------------------------- submissions


def create_submission(db: Session, *, event: HackathonEvent, submission_key: str, team_name: str, **fields) -> Submission:
    existing = db.scalar(
        select(Submission).where(
            Submission.event_id == event.id, Submission.submission_key == submission_key
        )
    )
    if existing:
        raise ApiError(
            f"Submission '{submission_key}' already exists for this event.",
            code="duplicate_submission",
            status_code=409,
        )
    submission = Submission(event_id=event.id, submission_key=submission_key, team_name=team_name, **fields)
    db.add(submission)
    db.commit()
    db.refresh(submission)
    return submission


def get_submission(db: Session, submission_ref: str) -> Submission:
    submission = db.get(Submission, submission_ref) or db.scalar(
        select(Submission).where(Submission.submission_key == submission_ref)
    )
    if not submission:
        raise ApiError(f"Submission '{submission_ref}' not found.", code="not_found", status_code=404)
    return submission


def add_member(db: Session, *, submission: Submission, candidate_id: str, **fields) -> SubmissionMember:
    member = db.scalar(
        select(SubmissionMember).where(
            SubmissionMember.submission_id == submission.id,
            SubmissionMember.candidate_id == candidate_id,
        )
    )
    if member is None:
        member = SubmissionMember(submission_id=submission.id, candidate_id=candidate_id)
        db.add(member)

    for key, value in fields.items():
        if value is not None:
            setattr(member, key, value)
    if "consent_to_share" in fields and fields["consent_to_share"] is not None:
        member.consent_updated_at = _utcnow()

    db.commit()
    db.refresh(member)
    return member


def set_consent(db: Session, *, submission: Submission, candidate_id: str, consent: bool) -> SubmissionMember:
    member = db.scalar(
        select(SubmissionMember).where(
            SubmissionMember.submission_id == submission.id,
            SubmissionMember.candidate_id == candidate_id,
        )
    )
    if not member:
        raise ApiError(
            f"Candidate '{candidate_id}' is not on this submission.", code="not_found", status_code=404
        )
    member.consent_to_share = consent
    member.consent_updated_at = _utcnow()
    db.commit()
    db.refresh(member)
    return member


# --------------------------------------------------------------------------- ranking


def rank_event(db: Session, event: HackathonEvent) -> list[Ranking]:
    """Recompute ProjectScore + innovation for every submission, then rank the event."""
    submissions = list(db.scalars(select(Submission).where(Submission.event_id == event.id)))
    if not submissions:
        raise ApiError("This event has no submissions to rank.", code="no_submissions", status_code=422)

    entries = [
        innovation.SubmissionText(
            submission_id=s.id,
            submission_key=s.submission_key,
            team_name=s.team_name,
            text=" ".join(filter(None, [s.project_title, s.problem_statement, s.solution_summary, s.tech_stack])),
        )
        for s in submissions
    ]
    innovation_results = innovation.score_event(entries)

    scored: list[tuple[Submission, dict, innovation.InnovationResult]] = []
    for submission in submissions:
        breakdown = project_scoring.compute(db, submission)
        scored.append((submission, breakdown, innovation_results[submission.id]))

    # Unscoreable submissions sort last rather than being treated as zero.
    scored.sort(key=lambda item: (item[1]["project_score"] is None, -(item[1]["project_score"] or 0.0)))

    rankings: list[Ranking] = []
    for position, (submission, breakdown, innovation_result) in enumerate(scored, start=1):
        ranking = db.scalar(
            select(Ranking).where(Ranking.event_id == event.id, Ranking.submission_id == submission.id)
        )
        if ranking is None:
            ranking = Ranking(event_id=event.id, submission_id=submission.id)
            db.add(ranking)

        ranking.project_score = breakdown["project_score"] or 0.0
        ranking.innovation_score = innovation_result.innovation_score
        ranking.rank = position
        ranking.components_json = breakdown
        ranking.similarity_json = {
            "mean_similarity": innovation_result.mean_similarity,
            "max_similarity": innovation_result.max_similarity,
            "nearest": innovation_result.nearest,
            "peer_count": innovation_result.peer_count,
            "method": "shingle + keyword Jaccard (pgvector pending Module 5)",
        }
        ranking.computed_at = _utcnow()
        rankings.append(ranking)

        _publish_overlap_signals(db, submission, entries, innovation_result)

    db.commit()
    for ranking in rankings:
        db.refresh(ranking)
    return rankings


def _publish_overlap_signals(
    db: Session,
    submission: Submission,
    entries: list[innovation.SubmissionText],
    result: innovation.InnovationResult,
) -> None:
    """Write description-overlap findings into the shared table for Module 10."""
    entry = next(e for e in entries if e.submission_id == submission.id)
    flags = innovation.near_duplicate_flags(entry, result)

    # Attach to every consenting-or-not member, since the signal concerns the team's work.
    member_ids = list(
        db.scalars(select(SubmissionMember.candidate_id).where(SubmissionMember.submission_id == submission.id))
    )

    if not member_ids:
        fraud_signals.record(
            db,
            module=PLAGIARISM_MODULE,
            flags=flags,
            reference_id=submission.id,
            submission_id=submission.submission_key,
            evidence={"team_name": submission.team_name, "nearest": result.nearest[:2]},
        )
        return

    for candidate_id in member_ids:
        fraud_signals.record(
            db,
            module=PLAGIARISM_MODULE,
            flags=flags,
            reference_id=f"{submission.id}:{candidate_id}",
            candidate_id=candidate_id,
            submission_id=submission.submission_key,
            evidence={"team_name": submission.team_name, "nearest": result.nearest[:2]},
        )


# ----------------------------------------------------------------------- leaderboard


def leaderboard(db: Session, event: HackathonEvent, *, recruiter_view: bool = False) -> dict:
    """Ranked submissions. In recruiter view, only consenting members are named."""
    rows = list(
        db.scalars(
            select(Ranking).where(Ranking.event_id == event.id).order_by(Ranking.rank.asc())
        )
    )
    if not rows:
        return {
            "event": {"id": event.id, "slug": event.slug, "name": event.name},
            "ranked": False,
            "message": "No rankings computed yet. POST /hackathon/events/{ref}/rank first.",
            "entries": [],
        }

    entries = []
    for ranking in rows:
        submission = db.get(Submission, ranking.submission_id)
        if submission is None:
            continue
        members = list(
            db.scalars(select(SubmissionMember).where(SubmissionMember.submission_id == submission.id))
        )
        visible = [m for m in members if m.consent_to_share] if recruiter_view else members

        entries.append(
            {
                "rank": ranking.rank,
                "submission_id": submission.id,
                "submission_key": submission.submission_key,
                "team_name": submission.team_name,
                "project_title": submission.project_title,
                "project_score": ranking.components_json.get("project_score"),
                "innovation_score": ranking.innovation_score,
                "score_coverage_pct": ranking.components_json.get("coverage_pct"),
                "components": ranking.components_json.get("components"),
                "effective_weights": ranking.components_json.get("effective_weights"),
                "similarity": ranking.similarity_json,
                "members": [
                    {
                        "candidate_id": m.candidate_id,
                        "display_name": m.display_name,
                        "claimed_role": m.claimed_role,
                        "consent_to_share": m.consent_to_share,
                        "authenticity": _authenticity_summary(db, m.candidate_id),
                    }
                    for m in visible
                ],
                "members_withheld": len(members) - len(visible) if recruiter_view else 0,
                "computed_at": ranking.computed_at.isoformat(),
            }
        )

    return {
        "event": {"id": event.id, "slug": event.slug, "name": event.name},
        "ranked": True,
        "recruiter_view": recruiter_view,
        "entries": entries,
        "note": (
            "Members are listed only with explicit consent in recruiter view. "
            "Authenticity is an advisory signal from Module 10, not a hiring decision."
        ),
    }


def _authenticity_summary(db: Session, candidate_id: str) -> dict | None:
    """Surface Module 10's score next to fit, per the Recruiter Studio spec."""
    score = db.scalar(
        select(AuthenticityScore)
        .where(AuthenticityScore.candidate_id == candidate_id)
        .order_by(AuthenticityScore.computed_at.desc())
        .limit(1)
    )
    if score is None:
        return None
    return {
        "score": score.score,
        "severity": score.severity,
        "recommendation": score.recommendation,
        "coverage_pct": (score.coverage_json or {}).get("coverage_pct"),
    }


def top_performers(db: Session, event: HackathonEvent, *, limit: int = 10) -> dict:
    """Consenting individuals from the highest-ranked teams — the recruiter entry point."""
    board = leaderboard(db, event, recruiter_view=True)
    if not board.get("ranked"):
        return {**board, "performers": []}

    performers = []
    for entry in board["entries"]:
        for member in entry["members"]:
            performers.append(
                {
                    "candidate_id": member["candidate_id"],
                    "display_name": member["display_name"],
                    "claimed_role": member["claimed_role"],
                    "team_name": entry["team_name"],
                    "submission_id": entry["submission_id"],
                    "submission_key": entry["submission_key"],
                    "project_title": entry["project_title"],
                    "rank": entry["rank"],
                    "project_score": entry["project_score"],
                    "innovation_score": entry["innovation_score"],
                    "authenticity": member["authenticity"],
                }
            )
            if len(performers) >= limit:
                break
        if len(performers) >= limit:
            break

    return {
        "event": board["event"],
        "performers": performers,
        "consent_note": "Only candidates who opted in to recruiter visibility appear here.",
    }


# ---------------------------------------------------------------------------- offers


def draft_offer(
    db: Session,
    *,
    submission: Submission,
    candidate_id: str,
    role_title: str,
    company: str,
    recruiter_notes: str = "",
) -> OfferDraft:
    """Generate a personalised outreach draft grounded in this team's actual result."""
    from app.agents.offer_drafting_agent import OfferInput, agent

    member = db.scalar(
        select(SubmissionMember).where(
            SubmissionMember.submission_id == submission.id,
            SubmissionMember.candidate_id == candidate_id,
        )
    )
    if not member:
        raise ApiError(
            f"Candidate '{candidate_id}' is not listed on submission '{submission.submission_key}'.",
            code="not_a_member",
            status_code=404,
        )
    if not member.consent_to_share:
        raise ApiError(
            f"Candidate '{candidate_id}' has not consented to recruiter contact for this event.",
            code="consent_required",
            status_code=403,
        )

    event = db.get(HackathonEvent, submission.event_id)
    ranking = db.scalar(
        select(Ranking).where(Ranking.event_id == submission.event_id, Ranking.submission_id == submission.id)
    )
    pitch = db.scalar(
        select(PitchAnalysis)
        .where(PitchAnalysis.submission_id == submission.submission_key)
        .order_by(PitchAnalysis.analyzed_at.desc())
        .limit(1)
    )
    highlights = ((pitch.scores_json or {}).get("strengths") or []) if pitch else []

    payload = OfferInput(
        candidate_name=member.display_name or candidate_id,
        role_title=role_title,
        company=company,
        event_name=event.name if event else "the hackathon",
        team_name=submission.team_name,
        project_title=submission.project_title,
        problem_statement=submission.problem_statement,
        solution_summary=submission.solution_summary,
        tech_stack=submission.tech_stack,
        rank=ranking.rank if ranking else None,
        project_score=ranking.components_json.get("project_score") if ranking else None,
        pitch_highlights=highlights,
        recruiter_notes=recruiter_notes,
    )

    result = agent.run(payload)

    draft = OfferDraft(
        submission_id=submission.id,
        candidate_id=candidate_id,
        role_title=role_title,
        company=company,
        subject=result.draft.subject,
        body=result.draft.body,
        status="draft",
        grounding_json={
            "referenced_facts": result.draft.referenced_facts,
            "rank": payload.rank,
            "project_score": payload.project_score,
            "pitch_analysis_id": pitch.id if pitch else None,
            "consent_verified_at": member.consent_updated_at.isoformat() if member.consent_updated_at else None,
        },
        model_used=result.model_used,
    )
    db.add(draft)
    db.commit()
    db.refresh(draft)
    return draft


def update_offer_status(db: Session, offer_id: str, status: str) -> OfferDraft:
    allowed = {"draft", "approved", "sent", "discarded"}
    if status not in allowed:
        raise ApiError(
            f"Invalid status '{status}'. Use one of: {', '.join(sorted(allowed))}.",
            code="invalid_status",
            status_code=422,
        )
    offer = db.get(OfferDraft, offer_id)
    if not offer:
        raise ApiError(f"Offer draft '{offer_id}' not found.", code="not_found", status_code=404)

    # Approval must precede sending; nothing skips review.
    if status == "sent" and offer.status not in ("approved", "sent"):
        raise ApiError(
            "An offer must be approved before it can be marked sent.",
            code="approval_required",
            status_code=409,
        )

    offer.status = status
    offer.updated_at = _utcnow()
    db.commit()
    db.refresh(offer)
    return offer


def refresh_member_authenticity(db: Session, submission: Submission) -> list[dict]:
    """Recompute Module 10 scores for everyone on a submission."""
    results = []
    for member in db.scalars(select(SubmissionMember).where(SubmissionMember.submission_id == submission.id)):
        record = authenticity.compute(db, member.candidate_id, with_summary=False)
        results.append(
            {
                "candidate_id": member.candidate_id,
                "score": record.score,
                "severity": record.severity,
                "signals_considered": record.signals_considered,
            }
        )
    return results
