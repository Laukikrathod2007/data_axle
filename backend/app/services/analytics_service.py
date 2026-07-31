"""Module 12 — Hiring Analytics. Pure aggregation over what other modules already store.

No new data pipeline: every number here is a SQL aggregate over existing tables. The only
LLM call is the narrative insight, which is cached in `analytics_snapshots` rather than
regenerated per page load.

Answers process health ("how is our hiring going") as distinct from Module 5's
"who fits this job".
"""

from __future__ import annotations

import logging
import statistics
from collections import Counter
from datetime import datetime, timezone

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.analytics import (
    PIPELINE_STAGES,
    AnalyticsSnapshot,
    PipelineStatus,
    PipelineTransition,
)
from app.models.fraud import FraudSignal
from app.models.hackathon import OfferDraft, Ranking, Submission
from app.models.pitch import PitchAnalysis
from app.models.trust import AuthenticityScore

logger = logging.getLogger(__name__)


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


# ----------------------------------------------------------------------------- funnel


def funnel(db: Session, *, job_id: str | None = None) -> dict:
    """Stage-by-stage counts and conversion, from transition history."""
    stmt = select(PipelineTransition.candidate_id, PipelineTransition.to_stage)
    if job_id:
        stmt = stmt.where(PipelineTransition.job_id == job_id)
    reached_rows = db.execute(stmt).all()

    # "Reached" counts distinct candidates who ever hit the stage, not who sit there now.
    reached: dict[str, set[str]] = {}
    for candidate_id, stage in reached_rows:
        reached.setdefault(stage, set()).add(candidate_id)

    current_stmt = select(PipelineStatus.stage, func.count()).group_by(PipelineStatus.stage)
    if job_id:
        current_stmt = current_stmt.where(PipelineStatus.job_id == job_id)
    current = {stage: count for stage, count in db.execute(current_stmt).all()}

    stages = []
    previous_count: int | None = None
    for stage in PIPELINE_STAGES:
        count = len(reached.get(stage, set()))
        conversion = None
        if previous_count:
            conversion = round(count / previous_count * 100, 1)
        stages.append(
            {
                "stage": stage,
                "reached": count,
                "currently_here": current.get(stage, 0),
                "conversion_from_previous_pct": conversion,
            }
        )
        previous_count = count

    total_entered = len(reached.get("applied", set()))
    hired = len(reached.get("hired", set()))
    rejected = len(reached.get("rejected", set()))

    return {
        "job_id": job_id,
        "stages": stages,
        "terminal": {
            "hired": hired,
            "rejected": rejected,
            "withdrawn": len(reached.get("withdrawn", set())),
            "in_progress": sum(
                count for stage, count in current.items() if stage not in ("hired", "rejected", "withdrawn")
            ),
        },
        "total_entered": total_entered,
        "offer_to_hire_pct": _safe_pct(hired, len(reached.get("offer", set()))),
        "overall_hire_rate_pct": _safe_pct(hired, total_entered),
        "time_to_hire": time_to_hire(db, job_id=job_id),
    }


def time_to_hire(db: Session, *, job_id: str | None = None) -> dict:
    """Days from entering the pipeline to being hired, per candidate."""
    stmt = select(PipelineTransition).order_by(PipelineTransition.occurred_at)
    if job_id:
        stmt = stmt.where(PipelineTransition.job_id == job_id)
    transitions = list(db.scalars(stmt))

    first_seen: dict[tuple[str, str], datetime] = {}
    hired_at: dict[tuple[str, str], datetime] = {}
    for transition in transitions:
        key = (transition.candidate_id, transition.job_id)
        first_seen.setdefault(key, transition.occurred_at)
        if transition.to_stage == "hired":
            hired_at[key] = transition.occurred_at

    durations = [
        (hired_at[key] - first_seen[key]).total_seconds() / 86400.0
        for key in hired_at
        if key in first_seen
    ]

    if not durations:
        return {
            "hires_measured": 0,
            "median_days": None,
            "mean_days": None,
            "fastest_days": None,
            "slowest_days": None,
            "note": "No completed hires yet.",
        }

    return {
        "hires_measured": len(durations),
        "median_days": round(statistics.median(durations), 2),
        "mean_days": round(sum(durations) / len(durations), 2),
        "fastest_days": round(min(durations), 2),
        "slowest_days": round(max(durations), 2),
    }


# ---------------------------------------------------------------------------- quality


def quality_metrics(db: Session) -> dict:
    """Do the people we hire actually score well? Self-validates the platform.

    The PRD specifies Talent Score (Module 2) and Match % (Module 5). Neither exists yet,
    so this uses the quality signals that do: Module 11's ProjectScore and Module 10's
    authenticity. Missing sources are named rather than silently omitted.
    """
    hired = _candidates_at_stage(db, "hired")
    all_tracked = {row[0] for row in db.execute(select(PipelineStatus.candidate_id)).all()}

    return {
        "hired_count": len(hired),
        "tracked_count": len(all_tracked),
        "project_score": _compare_group(_project_scores(db, hired), _project_scores(db, all_tracked - hired)),
        "authenticity": _compare_group(
            _authenticity_scores(db, hired), _authenticity_scores(db, all_tracked - hired)
        ),
        "pitch_score": _compare_group(_pitch_scores(db, hired), _pitch_scores(db, all_tracked - hired)),
        "available_sources": ["module_11_project_score", "module_10_authenticity", "module_9_pitch"],
        "missing_sources": [
            {"metric": "talent_score", "module": "module_2", "status": "not implemented"},
            {"metric": "match_pct", "module": "module_5", "status": "not implemented"},
        ],
        "caveat": (
            "Comparing hires against non-hires only means something once there are enough of "
            "both. Treat small samples as directional."
        ),
    }


def _compare_group(hired_values: list[float], other_values: list[float]) -> dict:
    return {
        "hired_avg": round(sum(hired_values) / len(hired_values), 1) if hired_values else None,
        "hired_n": len(hired_values),
        "not_hired_avg": round(sum(other_values) / len(other_values), 1) if other_values else None,
        "not_hired_n": len(other_values),
        "delta": (
            round(sum(hired_values) / len(hired_values) - sum(other_values) / len(other_values), 1)
            if hired_values and other_values
            else None
        ),
    }


# ----------------------------------------------------------------------------- sources


def source_analytics(db: Session) -> dict:
    """Which channels produce candidates, and which produce hires."""
    rows = db.execute(select(PipelineStatus.source, PipelineStatus.stage)).all()
    per_source: dict[str, dict] = {}
    for source, stage in rows:
        bucket = per_source.setdefault(source, {"candidates": 0, "hired": 0, "rejected": 0, "in_progress": 0})
        bucket["candidates"] += 1
        if stage == "hired":
            bucket["hired"] += 1
        elif stage in ("rejected", "withdrawn"):
            bucket["rejected"] += 1
        else:
            bucket["in_progress"] += 1

    channels = [
        {
            "source": source,
            **bucket,
            "hire_rate_pct": _safe_pct(bucket["hired"], bucket["candidates"]),
        }
        for source, bucket in sorted(per_source.items(), key=lambda kv: -kv[1]["candidates"])
    ]

    hackathon_supplied = db.scalar(
        select(func.count()).select_from(PipelineStatus).where(PipelineStatus.source == "hackathon")
    ) or 0
    offers_from_hackathon = db.scalar(select(func.count()).select_from(OfferDraft)) or 0

    return {
        "channels": channels,
        "hackathon_pipeline": {
            "candidates_supplied": hackathon_supplied,
            "offer_drafts_generated": offers_from_hackathon,
            "note": "Module 11 attributes any candidate on a submission to the hackathon channel.",
        },
    }


# ------------------------------------------------------------------------- trust panel


def trust_overview(db: Session) -> dict:
    """Fraud/trust summary. Reads Module 10's tables directly — no duplicate logic."""
    newest = (
        select(
            AuthenticityScore.candidate_id.label("candidate_id"),
            func.max(AuthenticityScore.computed_at).label("computed_at"),
        )
        .group_by(AuthenticityScore.candidate_id)
        .subquery()
    )
    scores = list(
        db.scalars(
            select(AuthenticityScore).join(
                newest,
                (AuthenticityScore.candidate_id == newest.c.candidate_id)
                & (AuthenticityScore.computed_at == newest.c.computed_at),
            )
        )
    )
    latest: dict[str, AuthenticityScore] = {}
    for score in scores:
        latest.setdefault(score.candidate_id, score)

    by_severity = Counter(score.severity for score in latest.values())
    signal_rows = db.execute(
        select(FraudSignal.signal_type, FraudSignal.severity, func.count()).group_by(
            FraudSignal.signal_type, FraudSignal.severity
        )
    ).all()

    by_type: dict[str, int] = {}
    by_signal_severity: dict[str, int] = {}
    for signal_type, severity, count in signal_rows:
        by_type[signal_type] = by_type.get(signal_type, 0) + count
        by_signal_severity[severity] = by_signal_severity.get(severity, 0) + count

    values = [score.score for score in latest.values()]

    return {
        "candidates_scored": len(latest),
        "average_authenticity": round(sum(values) / len(values), 1) if values else None,
        "by_severity": dict(by_severity),
        "signals_by_severity": by_signal_severity,
        "top_signal_types": dict(sorted(by_type.items(), key=lambda kv: -kv[1])[:8]),
        "needs_review": [
            {"candidate_id": s.candidate_id, "score": s.score, "severity": s.severity}
            for s in sorted(latest.values(), key=lambda s: s.score)[:10]
            if s.severity in ("medium", "high")
        ],
        "caveat": "Authenticity is advisory. A high score with low coverage means little evidence.",
    }


# ------------------------------------------------------------------------ skill demand


def skill_demand(db: Session, *, limit: int = 15) -> dict:
    """Which technologies actually show up in the work being submitted.

    Closes the loop with Module 4 (Career Guidance) once that module can consume it.
    """
    stacks = db.execute(select(Submission.tech_stack)).all()
    counter: Counter[str] = Counter()
    for (tech_stack,) in stacks:
        for token in _split_stack(tech_stack):
            counter[token] += 1

    # Which skills appear in the work of people who actually got hired.
    hired = _candidates_at_stage(db, "hired")
    hired_counter: Counter[str] = Counter()
    if hired:
        from app.models.hackathon import SubmissionMember

        rows = db.execute(
            select(Submission.tech_stack)
            .join(SubmissionMember, SubmissionMember.submission_id == Submission.id)
            .where(SubmissionMember.candidate_id.in_(hired))
        ).all()
        for (tech_stack,) in rows:
            for token in _split_stack(tech_stack):
                hired_counter[token] += 1

    return {
        "submissions_analyzed": len(stacks),
        "skills": [
            {
                "skill": skill,
                "submissions": count,
                "share_pct": _safe_pct(count, len(stacks)),
                "among_hires": hired_counter.get(skill, 0),
            }
            for skill, count in counter.most_common(limit)
        ],
        "source": "Module 11 submission tech stacks",
        "note": (
            "Demand here reflects what candidates build, not what employers post. "
            "Module 4's role benchmarks will supply the employer-side view."
        ),
    }


def _split_stack(tech_stack: str | None) -> list[str]:
    if not tech_stack:
        return []
    parts = [p.strip() for chunk in tech_stack.split(",") for p in chunk.split("/")]
    return [p for p in parts if 1 < len(p) <= 40 and p.lower() != "unspecified"]


# -------------------------------------------------------------------------- aggregate


def dashboard(db: Session, *, job_id: str | None = None) -> dict:
    """Everything the dashboard needs in one call."""
    return {
        "generated_at": _utcnow().isoformat(),
        "funnel": funnel(db, job_id=job_id),
        "quality": quality_metrics(db),
        "sources": source_analytics(db),
        "trust": trust_overview(db),
        "skill_demand": skill_demand(db),
    }


def build_snapshot(db: Session, *, scope: str = "global", with_narrative: bool = False) -> AnalyticsSnapshot:
    """Compute and cache the dashboard, optionally with an LLM narrative."""
    metrics = dashboard(db)
    narrative, source = _narrative(metrics, with_narrative=with_narrative)

    snapshot = AnalyticsSnapshot(
        scope=scope,
        metrics_json=metrics,
        narrative=narrative,
        narrative_source=source,
        candidates_tracked=metrics["quality"]["tracked_count"],
        hires=metrics["funnel"]["terminal"]["hired"],
        median_time_to_hire_days=metrics["funnel"]["time_to_hire"]["median_days"],
    )
    db.add(snapshot)
    db.commit()
    db.refresh(snapshot)
    return snapshot


def latest_snapshot(db: Session, *, scope: str = "global") -> AnalyticsSnapshot | None:
    return db.scalar(
        select(AnalyticsSnapshot)
        .where(AnalyticsSnapshot.scope == scope)
        .order_by(AnalyticsSnapshot.generated_at.desc())
        .limit(1)
    )


# --------------------------------------------------------------------------- narrative


def _narrative(metrics: dict, *, with_narrative: bool) -> tuple[str, str]:
    deterministic = _deterministic_narrative(metrics)
    if not with_narrative:
        return deterministic, "deterministic"
    try:
        return _llm_narrative(metrics), "gemini"
    except Exception as exc:
        logger.info("Falling back to the deterministic narrative: %s", exc)
        return deterministic, "deterministic_fallback"


def _deterministic_narrative(metrics: dict) -> str:
    funnel_data = metrics["funnel"]
    tth = funnel_data["time_to_hire"]
    trust = metrics["trust"]

    parts = [
        f"{funnel_data['total_entered']} candidates entered the pipeline, "
        f"{funnel_data['terminal']['hired']} hired "
        f"({funnel_data['overall_hire_rate_pct'] or 0}% hire rate)."
    ]
    if tth["median_days"] is not None:
        parts.append(f"Median time-to-hire {tth['median_days']} days across {tth['hires_measured']} hires.")
    if trust["candidates_scored"]:
        parts.append(
            f"Average authenticity {trust['average_authenticity']}/100 across "
            f"{trust['candidates_scored']} scored candidates."
        )
    top_channel = (metrics["sources"]["channels"] or [{}])[0].get("source")
    if top_channel:
        parts.append(f"Largest channel: {top_channel}.")
    return " ".join(parts)


def _llm_narrative(metrics: dict) -> str:
    from app.services import gemini_client

    funnel_data = metrics["funnel"]
    stages = "; ".join(
        f"{s['stage']}: {s['reached']} reached"
        + (f" ({s['conversion_from_previous_pct']}% of previous)" if s["conversion_from_previous_pct"] else "")
        for s in funnel_data["stages"]
    )
    quality = metrics["quality"]

    prompt = (
        "You are writing a short weekly hiring-health note for a recruiting team. "
        "Summarise the numbers below in 3-4 sentences.\n\n"
        "Rules:\n"
        "- Only use the numbers given. Invent nothing.\n"
        "- Call out the weakest conversion step if one stands out.\n"
        "- If sample sizes are small, say the read is directional rather than conclusive.\n"
        "- Neutral and factual. No buzzwords, no recommendations about individual people.\n\n"
        f"Funnel: {stages}\n"
        f"Hired: {funnel_data['terminal']['hired']} of {funnel_data['total_entered']} entered "
        f"({funnel_data['overall_hire_rate_pct']}%)\n"
        f"Time to hire (days): {funnel_data['time_to_hire']}\n"
        f"Quality of hires vs non-hires: project_score {quality['project_score']}, "
        f"authenticity {quality['authenticity']}\n"
        f"Channels: {[c['source'] + ': ' + str(c['candidates']) for c in metrics['sources']['channels']]}\n"
        f"Trust: average authenticity {metrics['trust']['average_authenticity']}, "
        f"severity spread {metrics['trust']['by_severity']}\n"
    )

    schema = {"type": "OBJECT", "properties": {"narrative": {"type": "STRING"}}, "required": ["narrative"]}
    result = gemini_client.generate_json(
        prompt=prompt, response_schema=schema, temperature=0.2, max_output_tokens=8192
    )
    narrative = (result.data.get("narrative") or "").strip()
    if not narrative:
        raise ValueError("empty narrative returned")
    return narrative


# --------------------------------------------------------------------------- internals


def _candidates_at_stage(db: Session, stage: str) -> set[str]:
    return {
        row[0]
        for row in db.execute(
            select(PipelineStatus.candidate_id).where(PipelineStatus.stage == stage)
        ).all()
    }


def _project_scores(db: Session, candidate_ids: set[str]) -> list[float]:
    """ProjectScore of the teams these candidates belonged to (Module 11)."""
    if not candidate_ids:
        return []
    from app.models.hackathon import SubmissionMember

    rows = db.execute(
        select(Ranking.project_score)
        .join(SubmissionMember, SubmissionMember.submission_id == Ranking.submission_id)
        .where(SubmissionMember.candidate_id.in_(candidate_ids), Ranking.project_score > 0)
    ).all()
    return [row[0] for row in rows]


def _authenticity_scores(db: Session, candidate_ids: set[str]) -> list[float]:
    if not candidate_ids:
        return []
    newest = (
        select(
            AuthenticityScore.candidate_id.label("candidate_id"),
            func.max(AuthenticityScore.computed_at).label("computed_at"),
        )
        .where(AuthenticityScore.candidate_id.in_(candidate_ids))
        .group_by(AuthenticityScore.candidate_id)
        .subquery()
    )
    rows = db.execute(
        select(AuthenticityScore.score).join(
            newest,
            (AuthenticityScore.candidate_id == newest.c.candidate_id)
            & (AuthenticityScore.computed_at == newest.c.computed_at),
        )
    ).all()
    return [row[0] for row in rows]


def _pitch_scores(db: Session, candidate_ids: set[str]) -> list[float]:
    if not candidate_ids:
        return []
    from app.models.pitch import PitchDeck

    rows = db.execute(
        select(PitchAnalysis.overall_score)
        .join(PitchDeck, PitchDeck.id == PitchAnalysis.deck_id)
        .where(PitchDeck.candidate_id.in_(candidate_ids))
    ).all()
    return [row[0] for row in rows]


def _safe_pct(part: int, whole: int) -> float | None:
    return round(part / whole * 100, 1) if whole else None
