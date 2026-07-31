"""Module 10 orchestration: run a check, persist its evidence, publish its signals.

Every check follows the same shape — do the deterministic work, store the evidence in
this module's own table, then write advisory flags to the shared `fraud_signals` table
so the authenticity score can aggregate them.
"""

from __future__ import annotations

import logging
from datetime import datetime, timezone

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.trust import CandidateIdentity, CertificateVerification, CommitForensicsLog


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)
from app.services import (
    certificate_verification,
    duplicate_detection,
    fraud_signals,
    git_forensics,
)

logger = logging.getLogger(__name__)

MODULE = "module_10_trust"


def run_git_forensics(
    db: Session,
    *,
    repo_reference: str,
    candidate_id: str | None,
    submission_id: str | None = None,
    max_commits: int | None = None,
) -> CommitForensicsLog:
    result = git_forensics.analyze_repository(repo_reference, max_commits=max_commits)

    # One row per (candidate, repo) — updated in place on re-analysis. A new row each
    # run would leave the old signals attached to a stale reference_id, so the
    # authenticity score would count the same repo twice.
    log = db.scalar(
        select(CommitForensicsLog).where(
            CommitForensicsLog.candidate_id == candidate_id,
            CommitForensicsLog.repo_full_name == result.repo_full_name,
        )
    )
    if log is None:
        log = CommitForensicsLog(candidate_id=candidate_id, repo_full_name=result.repo_full_name)
        db.add(log)

    log.submission_id = submission_id or log.submission_id
    log.default_branch = result.default_branch
    log.commits_analyzed = len(result.commits)
    log.contributors = result.contributors
    log.total_additions = sum(c.additions for c in result.commits)
    log.total_deletions = sum(c.deletions for c in result.commits)
    log.dump_commits = sum(1 for row in result.velocity if row["severity"] == "critical")
    log.history_span_hours = result.history_span_hours
    log.organic_score = result.organic_score
    log.signed_commits = result.signature.get("signed", 0)
    log.verified_signatures = result.signature.get("verified", 0)
    log.findings_json = result.findings
    log.velocity_json = result.velocity
    log.signature_json = result.signature
    log.analyzed_at = _utcnow()
    db.flush()

    _publish(
        db,
        flags=result.findings,
        reference_id=log.id,
        candidate_id=candidate_id,
        submission_id=submission_id,
        evidence={
            "repo": result.repo_full_name,
            "commits_analyzed": len(result.commits),
            "organic_score": result.organic_score,
            "history_span_hours": result.history_span_hours,
        },
    )
    db.commit()
    db.refresh(log)
    return log


def run_certificate_check(
    db: Session,
    *,
    filename: str,
    content: bytes,
    candidate_id: str | None,
    issuer: str | None = None,
    credential_id: str | None = None,
    title: str | None = None,
    holder: str | None = None,
) -> CertificateVerification:
    record = certificate_verification.verify(
        db,
        filename=filename,
        content=content,
        candidate_id=candidate_id,
        issuer=issuer,
        credential_id=credential_id,
        title=title,
        holder=holder,
    )

    _publish(
        db,
        flags=certificate_verification.to_flags(record),
        reference_id=record.id,
        candidate_id=candidate_id,
        evidence={
            "issuer": record.issuer,
            "credential_id": record.credential_id,
            "status": record.status,
            "file_sha256": record.file_sha256,
            "verifier_url": record.verifier_url,
        },
    )
    db.commit()
    db.refresh(record)
    return record


def run_duplicate_scan(
    db: Session,
    *,
    candidate_id: str,
    full_name: str | None = None,
    email: str | None = None,
    phone: str | None = None,
    github_username: str | None = None,
    resume_text: str | None = None,
) -> dict:
    identity = duplicate_detection.upsert_identity(
        db,
        candidate_id=candidate_id,
        full_name=full_name,
        email=email,
        phone=phone,
        github_username=github_username,
        resume_text=resume_text,
    )
    matches = duplicate_detection.find_duplicates(db, identity)

    peer_count = (
        db.scalar(
            select(func.count())
            .select_from(CandidateIdentity)
            .where(CandidateIdentity.candidate_id != candidate_id)
        )
        or 0
    )

    _publish(
        db,
        flags=duplicate_detection.to_flags(matches),
        reference_id=identity.id,
        candidate_id=candidate_id,
        evidence={"duplicate_count": len(matches), "identity_id": identity.id},
    )
    db.commit()
    return duplicate_detection.to_report(identity, matches, peer_count)


def _publish(
    db: Session,
    *,
    flags: list[dict],
    reference_id: str,
    candidate_id: str | None,
    submission_id: str | None = None,
    evidence: dict | None = None,
) -> None:
    written = fraud_signals.record(
        db,
        module=MODULE,
        flags=flags,
        reference_id=reference_id,
        candidate_id=candidate_id,
        submission_id=submission_id,
        evidence=evidence,
    )
    logger.info("Module 10 published %d signals for reference %s", written, reference_id)
