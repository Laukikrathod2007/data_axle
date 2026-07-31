"""ProjectScore — the weighted aggregation at the heart of Module 11.

PRD formula:
    ProjectScore = (Pitch Score x 0.5) + (Technical execution x 0.3) + (Verified skills x 0.2)

Every term is read from another module's already-computed output, so this costs no AI.
Weights renormalise over whatever is actually available, which is the same dynamic
redistribution pattern the PRD specifies for the Talent Score.

Component sources, and where they will come from once teammates land their modules:

    pitch                -> Module 9  `pitch_analyses.overall_score`      (available now)
    technical_execution  -> Module 10 `commit_forensics_log.organic_score` (available now;
                            Module 8's team-contribution signal should supersede this)
    verified_skills      -> Module 6  verifications                        (not built yet)
"""

from __future__ import annotations

import logging

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.hackathon import Submission
from app.models.pitch import PitchAnalysis
from app.models.trust import CommitForensicsLog

logger = logging.getLogger(__name__)

WEIGHTS = {"pitch": 0.5, "technical_execution": 0.3, "verified_skills": 0.2}


def component_values(db: Session, submission: Submission) -> dict[str, dict]:
    """Collect each component, marking clearly which ones had no data."""
    components: dict[str, dict] = {}

    # --- Module 9: latest pitch analysis for this submission key -------------------
    pitch = db.scalar(
        select(PitchAnalysis)
        .where(PitchAnalysis.submission_id == submission.submission_key)
        .order_by(PitchAnalysis.analyzed_at.desc())
        .limit(1)
    )
    components["pitch"] = (
        {
            "value": pitch.overall_score,
            "available": True,
            "source": "module_9_pitch",
            "reference_id": pitch.id,
            "detail": f"Pitch analysis {pitch.overall_score}/100 ({pitch.analysis_mode})",
        }
        if pitch
        else {
            "value": None,
            "available": False,
            "source": "module_9_pitch",
            "detail": "No pitch deck analysed for this submission.",
        }
    )

    # --- Module 10: Git-Forensics organic score for the team's repo ----------------
    forensics = None
    if submission.repo_url:
        forensics = db.scalar(
            select(CommitForensicsLog)
            .where(CommitForensicsLog.submission_id == submission.submission_key)
            .order_by(CommitForensicsLog.analyzed_at.desc())
            .limit(1)
        )
    components["technical_execution"] = (
        {
            "value": forensics.organic_score,
            "available": forensics.organic_score is not None,
            "source": "module_10_git_forensics",
            "reference_id": forensics.id,
            "detail": (
                f"Commit history looks {forensics.organic_score}/100 organic across "
                f"{forensics.commits_analyzed} commits"
            ),
        }
        if forensics and forensics.organic_score is not None
        else {
            "value": None,
            "available": False,
            "source": "module_10_git_forensics",
            "detail": (
                "No Git-Forensics run for this submission's repo. "
                "Run POST /trust/git-forensics with this submission_id."
            ),
        }
    )

    # --- Module 6: not built yet ---------------------------------------------------
    components["verified_skills"] = {
        "value": None,
        "available": False,
        "source": "module_6_skill_verification",
        "detail": "Module 6 (Skill Verification) is not implemented yet; weight redistributed.",
    }

    return components


def compute(db: Session, submission: Submission) -> dict:
    """Weighted ProjectScore with weights renormalised over available components."""
    components = component_values(db, submission)

    available = {key: data for key, data in components.items() if data["available"]}
    total_weight = sum(WEIGHTS[key] for key in available)

    if not available:
        return {
            "project_score": None,
            "components": components,
            "effective_weights": {},
            "coverage_pct": 0.0,
            "note": "No component data available — ProjectScore cannot be computed yet.",
        }

    weighted = sum(WEIGHTS[key] * float(data["value"]) for key, data in available.items())
    project_score = round(weighted / total_weight, 1)

    effective = {key: round(WEIGHTS[key] / total_weight, 4) for key in available}

    return {
        "project_score": project_score,
        "components": components,
        "effective_weights": effective,
        "coverage_pct": round(total_weight / sum(WEIGHTS.values()) * 100, 1),
        "note": (
            "Weights renormalised over available components. "
            f"Missing: {', '.join(k for k in components if k not in available) or 'none'}."
        ),
    }
