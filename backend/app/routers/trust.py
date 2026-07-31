"""Module 10 — Data Axle Trust & Git-Forensics Fraud Guard endpoints."""

from __future__ import annotations

from fastapi import APIRouter, Depends, File, Form, Query, UploadFile
from sqlalchemy import and_, func, select
from sqlalchemy.orm import Session
from starlette.concurrency import run_in_threadpool

from app.core.database import get_db
from app.core.errors import ApiError
from app.models.fraud import FraudSignal
from app.models.trust import AuthenticityScore, CertificateVerification, CommitForensicsLog
from app.schemas.trust import (
    AuthenticityResponse,
    CertificateResponse,
    DuplicateScanRequest,
    GitForensicsRequest,
    GitForensicsResponse,
    SignalItem,
)
from app.services import authenticity, certificate_verification, github_client, trust_service

router = APIRouter(prefix="/trust", tags=["Module 10 — Trust & Fraud Guard"])


# ------------------------------------------------------------------ git forensics


@router.post("/git-forensics", response_model=GitForensicsResponse, status_code=201)
async def run_git_forensics(payload: GitForensicsRequest, db: Session = Depends(get_db)):
    """Analyse a repository's commit velocity and signature status.

    Costs one GitHub call per commit for line stats, so `max_commits` is capped.
    """
    log = await run_in_threadpool(
        trust_service.run_git_forensics,
        db,
        repo_reference=payload.repo,
        candidate_id=payload.candidate_id,
        submission_id=payload.submission_id,
        max_commits=payload.max_commits,
    )
    return GitForensicsResponse.model_validate(log)


@router.get("/git-forensics", response_model=list[GitForensicsResponse])
def list_git_forensics(
    candidate_id: str | None = Query(default=None),
    repo: str | None = Query(default=None),
    limit: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    stmt = select(CommitForensicsLog)
    if candidate_id:
        stmt = stmt.where(CommitForensicsLog.candidate_id == candidate_id)
    if repo:
        stmt = stmt.where(CommitForensicsLog.repo_full_name == repo)
    logs = db.scalars(stmt.order_by(CommitForensicsLog.analyzed_at.desc()).limit(limit)).all()
    return [GitForensicsResponse.model_validate(log) for log in logs]


@router.get("/git-forensics/{log_id}", response_model=GitForensicsResponse)
def get_git_forensics(log_id: str, db: Session = Depends(get_db)):
    log = db.get(CommitForensicsLog, log_id)
    if not log:
        raise ApiError(f"Forensics run '{log_id}' not found.", code="not_found", status_code=404)
    return GitForensicsResponse.model_validate(log)


# -------------------------------------------------------------------- certificates


@router.post("/certificates", response_model=CertificateResponse, status_code=201)
async def verify_certificate(
    file: UploadFile = File(..., description="Certificate as PDF or image"),
    candidate_id: str | None = Form(default=None),
    issuer: str | None = Form(default=None, description="e.g. coursera, credly, udemy"),
    credential_id: str | None = Form(default=None),
    title: str | None = Form(default=None),
    holder: str | None = Form(default=None, description="Issuer username, where the verifier needs it"),
    db: Session = Depends(get_db),
):
    """Hash a certificate and check it against the issuer's public verifier when one exists."""
    content = await file.read()
    record = await run_in_threadpool(
        trust_service.run_certificate_check,
        db,
        filename=file.filename or "certificate.pdf",
        content=content,
        candidate_id=candidate_id,
        issuer=issuer,
        credential_id=credential_id,
        title=title,
        holder=holder,
    )
    return CertificateResponse.model_validate(record)


@router.get("/certificates", response_model=list[CertificateResponse])
def list_certificates(
    candidate_id: str | None = Query(default=None),
    status: str | None = Query(default=None),
    limit: int = Query(default=50, ge=1, le=200),
    db: Session = Depends(get_db),
):
    stmt = select(CertificateVerification)
    if candidate_id:
        stmt = stmt.where(CertificateVerification.candidate_id == candidate_id)
    if status:
        stmt = stmt.where(CertificateVerification.status == status)
    records = db.scalars(stmt.order_by(CertificateVerification.verified_at.desc()).limit(limit)).all()
    return [CertificateResponse.model_validate(r) for r in records]


@router.get("/certificates/issuers")
def list_supported_issuers():
    """Which issuers can be checked automatically, and which need manual review."""
    return {
        "issuers": [
            {
                "key": key,
                "name": spec.issuer,
                "has_public_verifier": spec.url_template is not None,
                "notes": spec.notes,
            }
            for key, spec in certificate_verification.VERIFIERS.items()
            if key != "unknown"
        ],
        "statuses": {
            "verified": "Issuer verifier corroborated the credential.",
            "contradicted": "Verifier returned 404 — no such credential.",
            "verifier_inconclusive": "Verifier reachable but did not corroborate; manual review.",
            "verifier_unreachable": "Verifier could not be reached; retry before concluding.",
            "unverifiable": "No public verifier, or no credential ID supplied; manual review.",
            "duplicate_hash": "Byte-identical file already submitted by another candidate.",
        },
    }


# ---------------------------------------------------------------------- duplicates


@router.post("/duplicate-scan", status_code=201)
async def scan_for_duplicates(payload: DuplicateScanRequest, db: Session = Depends(get_db)):
    """Record a candidate identity and compare it against all others."""
    return await run_in_threadpool(
        trust_service.run_duplicate_scan,
        db,
        candidate_id=payload.candidate_id,
        full_name=payload.full_name,
        email=payload.email,
        phone=payload.phone,
        github_username=payload.github_username,
        resume_text=payload.resume_text,
    )


# -------------------------------------------------------------------- authenticity


@router.post("/candidates/{candidate_id}/authenticity", response_model=AuthenticityResponse, status_code=201)
async def recompute_authenticity(
    candidate_id: str,
    with_summary: bool = Query(default=False, description="Generate an LLM narrative (costs one Gemini call)"),
    db: Session = Depends(get_db),
):
    """Aggregate every signal for a candidate into a Candidate Authenticity Score."""
    record = await run_in_threadpool(authenticity.compute, db, candidate_id, with_summary=with_summary)
    return AuthenticityResponse.model_validate(record)


@router.get("/candidates/{candidate_id}/authenticity", response_model=AuthenticityResponse)
def get_authenticity(
    candidate_id: str,
    recompute_if_missing: bool = Query(default=True),
    db: Session = Depends(get_db),
):
    """Latest stored score. Computes one on first request unless told not to."""
    record = authenticity.latest(db, candidate_id)
    if record is None:
        if not recompute_if_missing:
            raise ApiError(
                f"No authenticity score stored for candidate '{candidate_id}'.",
                code="not_found",
                status_code=404,
            )
        record = authenticity.compute(db, candidate_id, with_summary=False)
    return AuthenticityResponse.model_validate(record)


@router.get("/candidates/{candidate_id}/signals", response_model=list[SignalItem])
def list_candidate_signals(
    candidate_id: str,
    severity: str | None = Query(default=None),
    module: str | None = Query(default=None),
    limit: int = Query(default=100, ge=1, le=500),
    db: Session = Depends(get_db),
):
    """Every signal any module recorded for this candidate — the aggregation input."""
    stmt = select(FraudSignal).where(FraudSignal.candidate_id == candidate_id)
    if severity:
        stmt = stmt.where(FraudSignal.severity == severity)
    if module:
        stmt = stmt.where(FraudSignal.module == module)
    signals = db.scalars(stmt.order_by(FraudSignal.created_at.desc()).limit(limit)).all()
    return [SignalItem.model_validate(s) for s in signals]


@router.get("/overview")
def trust_overview(
    limit: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    """Fleet-wide trust summary. Module 12's fraud/trust panel reads this."""
    # Latest score per candidate, resolved in SQL. Scanning the newest N rows instead
    # would drop candidates entirely as soon as one candidate is recomputed often.
    newest = (
        select(
            AuthenticityScore.candidate_id.label("candidate_id"),
            func.max(AuthenticityScore.computed_at).label("computed_at"),
        )
        .group_by(AuthenticityScore.candidate_id)
        .subquery()
    )
    scores = db.scalars(
        select(AuthenticityScore).join(
            newest,
            and_(
                AuthenticityScore.candidate_id == newest.c.candidate_id,
                AuthenticityScore.computed_at == newest.c.computed_at,
            ),
        )
    ).all()

    # Ties on computed_at can yield two rows for one candidate; keep one.
    latest_by_candidate: dict[str, AuthenticityScore] = {}
    for score in scores:
        latest_by_candidate.setdefault(score.candidate_id, score)

    by_severity: dict[str, int] = {}
    for score in latest_by_candidate.values():
        by_severity[score.severity] = by_severity.get(score.severity, 0) + 1

    # Counted in SQL rather than by pulling rows, so the totals stay accurate at any size.
    type_rows = db.execute(
        select(FraudSignal.signal_type, func.count()).group_by(FraudSignal.signal_type)
    ).all()
    by_type = {signal_type: count for signal_type, count in type_rows}
    total_signals = sum(by_type.values())

    ranked = sorted(latest_by_candidate.values(), key=lambda s: s.score)[:limit]

    return {
        "candidates_scored": len(latest_by_candidate),
        "by_severity": by_severity,
        "total_signals": total_signals,
        "signals_by_type": dict(sorted(by_type.items(), key=lambda kv: -kv[1])),
        "needs_review": [
            {
                "candidate_id": s.candidate_id,
                "score": s.score,
                "severity": s.severity,
                "recommendation": s.recommendation,
                "signals_considered": s.signals_considered,
                "coverage_pct": (s.coverage_json or {}).get("coverage_pct"),
            }
            for s in ranked
        ],
    }


@router.get("/capabilities")
def trust_capabilities():
    """What this deployment can actually verify — so the UI never overstates it."""
    return {
        "git_forensics": {
            "enabled": True,
            "github_token_configured": github_client.token_configured(),
            "rate_limit_per_hour": 5000 if github_client.token_configured() else 60,
            "note": "Line stats need one API call per commit; set GITHUB_TOKEN for real headroom.",
        },
        "commit_signatures": {
            "method": "GitHub signature verification (GPG/SSH against the author's registered keys)",
            "note": "Unsigned commits are normal and are not treated as fraud.",
        },
        "certificates": {
            "hashing": "SHA-256",
            "issuers_with_public_verifier": sorted(
                spec.issuer
                for spec in certificate_verification.VERIFIERS.values()
                if spec.url_template is not None
            ),
            "note": "Issuers without a public verifier are routed to manual review, never auto-passed.",
        },
        "duplicate_detection": {
            "exact": ["normalised email", "normalised phone", "github username"],
            "fuzzy": ["token-sorted name ratio", "5-word resume shingles"],
            "note": "pgvector embeddings will replace shingles once Module 5 lands.",
        },
        "limitations": [
            "No AI-authorship detection — genericness scoring is used instead (see Module 9).",
            "Plagiarism is scoped to description/documentation similarity, not source code.",
            "All output is an advisory risk score; a human recruiter always decides.",
            "A high score with low coverage means little evidence, not proven authenticity.",
        ],
    }
