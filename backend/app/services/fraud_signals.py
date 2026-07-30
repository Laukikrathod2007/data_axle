"""Writer for the shared `fraud_signals` table.

Reusable by any module that produces integrity signals. Deterministic —
no AI involved in the write itself.
"""

from __future__ import annotations

from sqlalchemy import delete
from sqlalchemy.orm import Session

from app.models.fraud import FraudSignal

# 'ok' findings are confirmations, not risks, so they are not stored as signals.
STORED_SEVERITIES = {"info", "warning", "critical"}


def record(
    db: Session,
    *,
    module: str,
    flags: list[dict],
    reference_id: str,
    candidate_id: str | None = None,
    submission_id: str | None = None,
    event_id: str | None = None,
    evidence: dict | None = None,
) -> int:
    """Persist a module's flags as shared signals. Returns the number written.

    Re-running a module replaces its previous signals for the same reference so
    Module 10 never aggregates stale duplicates.
    """
    db.execute(
        delete(FraudSignal).where(
            FraudSignal.module == module,
            FraudSignal.reference_id == reference_id,
        )
    )

    written = 0
    for flag in flags:
        severity = flag.get("severity", "info")
        if severity not in STORED_SEVERITIES:
            continue
        db.add(
            FraudSignal(
                module=module,
                signal_type=flag.get("type", "unknown"),
                severity=severity,
                source=flag.get("source", "deterministic"),
                candidate_id=candidate_id,
                submission_id=submission_id,
                event_id=event_id,
                reference_id=reference_id,
                detail=flag.get("detail", ""),
                evidence_json=evidence or {},
            )
        )
        written += 1

    return written
