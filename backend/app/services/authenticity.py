"""Candidate Authenticity Score — the aggregation half of Module 10.

Reads every signal other modules wrote to the shared `fraud_signals` table and folds
them into one 0-100 score. 100 means nothing concerning was found; it is *not* a claim
of innocence, because absence of signal mostly means absence of evidence. That is why
the response also reports coverage: which modules have actually contributed data.

The score is computed in Python and is fully reproducible. The optional narrative
summary is the only place an LLM is involved, and the score never depends on it.
"""

from __future__ import annotations

import logging

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.fraud import FraudSignal
from app.models.pitch import PitchDeck
from app.models.trust import (
    AuthenticityScore,
    CandidateIdentity,
    CertificateVerification,
    CommitForensicsLog,
)

logger = logging.getLogger(__name__)

# Deduction per signal, by severity. Repeated signals of the same type taper off so a
# single noisy check cannot dominate the score.
SEVERITY_WEIGHTS = {"critical": 22.0, "warning": 9.0, "info": 2.5}
REPEAT_DECAY = 0.55
MAX_DEDUCTION_PER_TYPE = 34.0

# Signals that describe context rather than risk — recorded, but never scored.
NON_PENALTY_TYPES = {
    "single_contributor_repo",
    "large_initial_commit",
    "layout_signal_weak",
    "certificate_verifier_unreachable",
}

SEVERITY_BANDS = (
    (85.0, "clear", "proceed"),
    (65.0, "low", "proceed_with_note"),
    (40.0, "medium", "manual_review"),
    (0.0, "high", "manual_review_required"),
)


def compute(db: Session, candidate_id: str, *, with_summary: bool = False) -> AuthenticityScore:
    """Aggregate all signals for a candidate into a persisted authenticity score."""
    signals = list(
        db.scalars(
            select(FraudSignal)
            .where(FraudSignal.candidate_id == candidate_id)
            .order_by(FraudSignal.created_at.desc())
        )
    )

    deductions, score = _score_signals(signals)
    severity, recommendation = _band(score)
    components = _components(signals)
    coverage = _coverage(db, candidate_id, signals)

    summary, summary_source = _summary(
        candidate_id, score, severity, deductions, coverage, with_summary=with_summary
    )

    record = AuthenticityScore(
        candidate_id=candidate_id,
        score=score,
        severity=severity,
        recommendation=recommendation,
        signals_considered=len(signals),
        deductions_json=deductions,
        components_json=components,
        coverage_json=coverage,
        summary=summary,
        summary_source=summary_source,
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    return record


def latest(db: Session, candidate_id: str) -> AuthenticityScore | None:
    return db.scalar(
        select(AuthenticityScore)
        .where(AuthenticityScore.candidate_id == candidate_id)
        .order_by(AuthenticityScore.computed_at.desc())
        .limit(1)
    )


# ------------------------------------------------------------------------ scoring


def _score_signals(signals: list[FraudSignal]) -> tuple[list[dict], float]:
    """Deduct from 100. Deterministic and order-independent."""
    grouped: dict[str, list[FraudSignal]] = {}
    for signal in signals:
        if signal.signal_type in NON_PENALTY_TYPES:
            continue
        grouped.setdefault(signal.signal_type, []).append(signal)

    deductions: list[dict] = []
    total = 0.0

    for signal_type, group in sorted(grouped.items()):
        # Worst severity first so the full weight applies to the most serious instance.
        group.sort(key=lambda s: SEVERITY_WEIGHTS.get(s.severity, 0.0), reverse=True)

        subtotal = 0.0
        for index, signal in enumerate(group):
            weight = SEVERITY_WEIGHTS.get(signal.severity, 0.0)
            subtotal += weight * (REPEAT_DECAY**index)

        subtotal = min(subtotal, MAX_DEDUCTION_PER_TYPE)
        total += subtotal

        worst = group[0]
        deductions.append(
            {
                "signal_type": signal_type,
                "occurrences": len(group),
                "worst_severity": worst.severity,
                "modules": sorted({s.module for s in group}),
                "sources": sorted({s.source for s in group}),
                "points": round(subtotal, 1),
                "example": worst.detail[:300],
            }
        )

    deductions.sort(key=lambda d: -d["points"])
    return deductions, round(max(0.0, 100.0 - total), 1)


def _band(score: float) -> tuple[str, str]:
    for threshold, severity, recommendation in SEVERITY_BANDS:
        if score >= threshold:
            return severity, recommendation
    return "high", "manual_review_required"


def _components(signals: list[FraudSignal]) -> dict:
    by_module: dict[str, int] = {}
    by_severity: dict[str, int] = {}
    by_source: dict[str, int] = {}
    for signal in signals:
        by_module[signal.module] = by_module.get(signal.module, 0) + 1
        by_severity[signal.severity] = by_severity.get(signal.severity, 0) + 1
        by_source[signal.source] = by_source.get(signal.source, 0) + 1
    return {"by_module": by_module, "by_severity": by_severity, "by_source": by_source}


def _coverage(db: Session, candidate_id: str, signals: list[FraudSignal]) -> dict:
    """What was actually checked — so a high score is never mistaken for a clean bill of health."""
    forensics_runs = db.scalar(
        select(func.count()).select_from(CommitForensicsLog).where(CommitForensicsLog.candidate_id == candidate_id)
    ) or 0
    certificates = db.scalar(
        select(func.count())
        .select_from(CertificateVerification)
        .where(CertificateVerification.candidate_id == candidate_id)
    ) or 0
    # `verified` is unreachable from an HTTP probe by design (see
    # certificate_verification), so reporting a "verified" count would always read 0
    # and imply the checks are failing. Report the outcomes that can actually occur.
    contradicted_certificates = db.scalar(
        select(func.count())
        .select_from(CertificateVerification)
        .where(
            CertificateVerification.candidate_id == candidate_id,
            CertificateVerification.status == "contradicted",
        )
    ) or 0
    certificates_pending_review = db.scalar(
        select(func.count())
        .select_from(CertificateVerification)
        .where(
            CertificateVerification.candidate_id == candidate_id,
            CertificateVerification.requires_manual_review.is_(True),
        )
    ) or 0

    # Coverage must reflect whether a check *ran*, not whether it found something.
    # A clean scan is still evidence, so these are counted from the evidence tables
    # rather than from the presence of signals.
    identity_recorded = (
        db.scalar(
            select(func.count())
            .select_from(CandidateIdentity)
            .where(CandidateIdentity.candidate_id == candidate_id)
        )
        or 0
    ) > 0
    decks_analyzed = (
        db.scalar(select(func.count()).select_from(PitchDeck).where(PitchDeck.candidate_id == candidate_id)) or 0
    )

    contributing_modules = sorted({s.module for s in signals})
    checks = {
        "git_forensics": forensics_runs > 0,
        "certificates": certificates > 0,
        "pitch_analysis": decks_analyzed > 0,
        "duplicate_scan": identity_recorded,
    }
    performed = sum(1 for done in checks.values() if done)

    return {
        "checks": checks,
        "checks_performed": performed,
        "checks_available": len(checks),
        "coverage_pct": round(performed / len(checks) * 100, 1),
        "repos_analyzed": forensics_runs,
        "decks_analyzed": decks_analyzed,
        "certificates_submitted": certificates,
        "certificates_contradicted": contradicted_certificates,
        "certificates_pending_manual_review": certificates_pending_review,
        "contributing_modules": contributing_modules,
        "caveat": (
            "Score reflects only the checks that were run. Low coverage means little evidence, "
            "not proven authenticity."
        ),
    }


# ------------------------------------------------------------------------ summary


def _summary(
    candidate_id: str,
    score: float,
    severity: str,
    deductions: list[dict],
    coverage: dict,
    *,
    with_summary: bool,
) -> tuple[str, str]:
    """Deterministic summary by default; an LLM narrative only when explicitly asked for."""
    deterministic = _deterministic_summary(score, severity, deductions, coverage)
    if not with_summary:
        return deterministic, "deterministic"

    try:
        narrative = _llm_summary(candidate_id, score, severity, deductions, coverage)
        return narrative, "gemini"
    except Exception as exc:
        # Quota exhaustion or a model error must never break the score.
        logger.info("Falling back to the deterministic summary: %s", exc)
        return deterministic, "deterministic_fallback"


def _deterministic_summary(score: float, severity: str, deductions: list[dict], coverage: dict) -> str:
    if not deductions:
        return (
            f"No integrity signals recorded. Authenticity {score}/100 ({severity}). "
            f"Coverage {coverage['coverage_pct']}% — {coverage['checks_performed']} of "
            f"{coverage['checks_available']} checks run, so this reflects limited evidence."
        )

    lead = ", ".join(f"{d['signal_type'].replace('_', ' ')} ({d['occurrences']}×)" for d in deductions[:3])
    return (
        f"Authenticity {score}/100 ({severity}). Main concerns: {lead}. "
        f"Coverage {coverage['coverage_pct']}% across {', '.join(coverage['contributing_modules']) or 'no modules'}. "
        "Advisory only — a human recruiter makes the final call."
    )


def _llm_summary(
    candidate_id: str, score: float, severity: str, deductions: list[dict], coverage: dict
) -> str:
    from app.services import gemini_client

    findings = "\n".join(
        f"- {d['signal_type']} ({d['worst_severity']}, {d['occurrences']}×, -{d['points']} pts): {d['example']}"
        for d in deductions
    ) or "- none recorded"

    prompt = (
        "You are the Fraud Detection Agent for a hiring platform, writing a short note for a human "
        "recruiter. Summarise the integrity findings below in 2-3 sentences.\n\n"
        "Rules:\n"
        "- Do NOT recommend rejecting anyone. You are flagging what a human should look at.\n"
        "- Do not invent findings. Only use what is listed.\n"
        "- State plainly if coverage is low, because that means weak evidence rather than a clean record.\n"
        "- Neutral, factual tone. No speculation about motive.\n\n"
        f"Authenticity score: {score}/100 (severity: {severity})\n"
        f"Checks run: {coverage['checks_performed']}/{coverage['checks_available']} "
        f"({coverage['coverage_pct']}% coverage)\n"
        f"Findings:\n{findings}\n"
    )

    schema = {
        "type": "OBJECT",
        "properties": {"summary": {"type": "STRING"}},
        "required": ["summary"],
    }
    # 8192, not a tight budget: thinking tokens count toward the limit and would
    # otherwise truncate the JSON.
    result = gemini_client.generate_json(
        prompt=prompt, response_schema=schema, temperature=0.2, max_output_tokens=8192
    )
    summary = (result.data.get("summary") or "").strip()
    if not summary:
        raise ValueError("empty summary returned")
    return summary
