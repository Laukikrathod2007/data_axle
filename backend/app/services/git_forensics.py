"""Git-Forensics: commit-velocity analysis and cryptographic signature verification.

Fully deterministic — no AI. Two independent signal sources:

1. Commit velocity. For consecutive commits, Δt = t[i+1] − t[i]. A commit that lands
   thousands of lines seconds after the previous one is not plausible human authorship;
   it is a paste, a merge of purchased code, or a squashed import.

2. Signature verification. GitHub verifies GPG/SSH commit signatures against the
   author's registered public keys and exposes the result per commit. We read that
   rather than shelling out to `gpg --verify`, which would need a local keyring and
   key fetching we cannot do reliably.

Both produce advisory signals for a human reviewer, never verdicts.
"""

from __future__ import annotations

import logging
import re
from dataclasses import dataclass, field
from datetime import datetime

from app.core.config import settings
from app.services.github_client import GitHubClient, parse_repo

logger = logging.getLogger(__name__)

# Generated/vendored files inflate line counts and would cause false "code dump" hits.
VENDORED_PATTERNS = (
    re.compile(r"(^|/)node_modules/"),
    re.compile(r"(^|/)(dist|build|out|vendor|\.next|target)/"),
    re.compile(r"(^|/)(package-lock\.json|yarn\.lock|pnpm-lock\.yaml|poetry\.lock|Gemfile\.lock|composer\.lock)$"),
    re.compile(r"\.(min\.js|min\.css|map|lock)$"),
    re.compile(r"(^|/)(migrations|__snapshots__)/"),
    re.compile(r"\.(png|jpe?g|gif|svg|ico|woff2?|ttf|eot|pdf|zip|mp4)$"),
)


@dataclass
class CommitRecord:
    sha: str
    short_sha: str
    author: str
    authored_at: datetime
    message: str
    additions: int = 0
    deletions: int = 0
    source_additions: int = 0  # excluding vendored/generated files
    files_changed: int = 0
    vendored_files: int = 0
    signature_verified: bool = False
    signature_reason: str = "unsigned"
    is_merge: bool = False


@dataclass
class ForensicsResult:
    repo_full_name: str
    default_branch: str
    commits: list[CommitRecord] = field(default_factory=list)
    velocity: list[dict] = field(default_factory=list)
    findings: list[dict] = field(default_factory=list)
    signature: dict = field(default_factory=dict)
    history_span_hours: float = 0.0
    organic_score: float | None = None
    contributors: int = 0
    truncated: bool = False


def analyze_repository(repo_reference: str, *, max_commits: int | None = None) -> ForensicsResult:
    """Pull commit history and derive velocity + signature signals."""
    owner, repo = parse_repo(repo_reference)
    limit = max_commits or settings.FORENSICS_MAX_COMMITS

    with GitHubClient() as client:
        meta = client.repo(owner, repo)
        listing = client.commit_list(owner, repo, per_page=100)

        result = ForensicsResult(
            repo_full_name=meta.get("full_name", f"{owner}/{repo}"),
            default_branch=meta.get("default_branch", ""),
            truncated=len(listing) > limit,
        )

        # Newest-first from the API; analyse the most recent `limit` commits.
        selected = listing[:limit]
        for entry in selected:
            record = _base_record(entry)
            if record is None:
                continue
            # Line stats require a per-commit call; this is the expensive part.
            try:
                detail = client.commit_detail(owner, repo, record.sha)
                _apply_detail(record, detail)
            except Exception as exc:  # a single unreadable commit must not fail the run
                logger.warning("Could not read commit %s: %s", record.short_sha, exc)
            result.commits.append(record)

    # Oldest-first makes the deltas read naturally.
    result.commits.sort(key=lambda c: c.authored_at)

    result.contributors = len({c.author for c in result.commits if c.author})
    result.velocity = _velocity(result.commits)
    result.history_span_hours = _span_hours(result.commits)
    result.signature = _signature_summary(result.commits)
    result.findings = _findings(result)
    result.organic_score = _organic_score(result)
    return result


# ------------------------------------------------------------------ commit parsing


def _base_record(entry: dict) -> CommitRecord | None:
    commit = entry.get("commit") or {}
    author_block = commit.get("author") or {}
    raw_date = author_block.get("date")
    if not raw_date:
        return None
    try:
        authored_at = datetime.fromisoformat(raw_date.replace("Z", "+00:00"))
    except ValueError:
        return None

    verification = commit.get("verification") or {}
    author_login = ((entry.get("author") or {}) or {}).get("login") or author_block.get("name") or ""

    return CommitRecord(
        sha=entry.get("sha", ""),
        short_sha=(entry.get("sha") or "")[:7],
        author=author_login,
        authored_at=authored_at,
        message=(commit.get("message") or "").splitlines()[0][:160],
        signature_verified=bool(verification.get("verified")),
        signature_reason=verification.get("reason") or "unsigned",
        is_merge=len(entry.get("parents") or []) > 1,
    )


def _apply_detail(record: CommitRecord, detail: dict) -> None:
    stats = detail.get("stats") or {}
    record.additions = int(stats.get("additions") or 0)
    record.deletions = int(stats.get("deletions") or 0)

    files = detail.get("files") or []
    record.files_changed = len(files)

    source_additions = 0
    vendored = 0
    for file_entry in files:
        path = file_entry.get("filename", "")
        additions = int(file_entry.get("additions") or 0)
        if _is_vendored(path):
            vendored += 1
        else:
            source_additions += additions
    record.source_additions = source_additions
    record.vendored_files = vendored


def _is_vendored(path: str) -> bool:
    return any(pattern.search(path) for pattern in VENDORED_PATTERNS)


# ----------------------------------------------------------------- velocity math


def _velocity(commits: list[CommitRecord]) -> list[dict]:
    """Δt between consecutive commits, paired with hand-written lines added."""
    rows: list[dict] = []
    for index, commit in enumerate(commits):
        previous = commits[index - 1] if index else None
        delta_seconds = (commit.authored_at - previous.authored_at).total_seconds() if previous else None

        rows.append(
            {
                "sha": commit.short_sha,
                "author": commit.author,
                "authored_at": commit.authored_at.isoformat(),
                "delta_seconds": None if delta_seconds is None else round(delta_seconds, 1),
                "additions": commit.additions,
                "source_additions": commit.source_additions,
                "deletions": commit.deletions,
                "files_changed": commit.files_changed,
                "is_initial_commit": index == 0,
                "is_merge": commit.is_merge,
                "severity": _commit_severity(commit, delta_seconds, is_initial=index == 0),
                "message": commit.message,
            }
        )
    return rows


def _commit_severity(commit: CommitRecord, delta_seconds: float | None, *, is_initial: bool) -> str:
    """Classify one commit against the code-dump thresholds.

    Merges are excluded (they legitimately carry other people's lines) and the initial
    commit is downgraded, because scaffolding a project genuinely produces one large
    first commit.
    """
    if commit.is_merge:
        return "ok"

    lines = commit.source_additions or commit.additions

    if is_initial:
        return "info" if lines > settings.DUMP_CRITICAL_LINES else "ok"

    if delta_seconds is None:
        return "ok"

    if delta_seconds < settings.DUMP_CRITICAL_SECONDS and lines > settings.DUMP_CRITICAL_LINES:
        return "critical"
    if delta_seconds < settings.DUMP_WARNING_SECONDS and lines > settings.DUMP_WARNING_LINES:
        return "warning"
    return "ok"


def _span_hours(commits: list[CommitRecord]) -> float:
    if len(commits) < 2:
        return 0.0
    span = (commits[-1].authored_at - commits[0].authored_at).total_seconds()
    return round(span / 3600.0, 2)


# -------------------------------------------------------------------- signatures


def _signature_summary(commits: list[CommitRecord]) -> dict:
    total = len(commits)
    verified = sum(1 for c in commits if c.signature_verified)
    signed = sum(1 for c in commits if c.signature_reason not in ("unsigned", ""))
    reasons: dict[str, int] = {}
    for commit in commits:
        reasons[commit.signature_reason] = reasons.get(commit.signature_reason, 0) + 1

    return {
        "commits": total,
        "signed": signed,
        "verified": verified,
        "verified_pct": round(verified / total * 100, 1) if total else 0.0,
        "reasons": reasons,
        "method": "github_signature_verification",
        "note": (
            "GitHub validates GPG/SSH signatures against the author's registered public keys. "
            "Unsigned commits are normal and are not evidence of fraud; a signature that fails "
            "validation is the signal worth reviewing."
        ),
    }


# ---------------------------------------------------------------------- findings


def _findings(result: ForensicsResult) -> list[dict]:
    """Advisory flags in the shape the shared fraud_signals table expects."""
    findings: list[dict] = []

    dumps = [row for row in result.velocity if row["severity"] == "critical"]
    suspicious = [row for row in result.velocity if row["severity"] == "warning"]

    for row in dumps:
        findings.append(
            {
                "type": "commit_code_dump",
                "severity": "critical",
                "detail": (
                    f"Commit {row['sha']} added {row['source_additions']} hand-written lines "
                    f"{row['delta_seconds']}s after the previous commit — implausible for organic authorship."
                ),
                "source": "deterministic",
            }
        )

    if suspicious:
        findings.append(
            {
                "type": "commit_velocity_anomaly",
                "severity": "warning",
                "detail": (
                    f"{len(suspicious)} commit(s) landed large changes unusually fast "
                    f"(e.g. {suspicious[0]['sha']}: {suspicious[0]['source_additions']} lines in "
                    f"{suspicious[0]['delta_seconds']}s)."
                ),
                "source": "deterministic",
            }
        )

    # A whole project's history inside one short sitting is worth a look.
    if len(result.commits) >= 5 and 0 < result.history_span_hours < 2:
        findings.append(
            {
                "type": "single_session_history",
                "severity": "warning",
                "detail": (
                    f"All {len(result.commits)} analysed commits fall within "
                    f"{result.history_span_hours}h — consistent with a bulk import rather than iterative work."
                ),
                "source": "deterministic",
            }
        )

    initial = next((row for row in result.velocity if row["is_initial_commit"]), None)
    if initial and initial["source_additions"] > settings.DUMP_CRITICAL_LINES:
        findings.append(
            {
                "type": "large_initial_commit",
                "severity": "info",
                "detail": (
                    f"Initial commit {initial['sha']} contains {initial['source_additions']} lines. "
                    "Common for project scaffolding — verify it is not an imported codebase."
                ),
                "source": "deterministic",
            }
        )

    failed = {
        reason: count
        for reason, count in (result.signature.get("reasons") or {}).items()
        if reason not in ("valid", "unsigned", "")
    }
    if failed:
        findings.append(
            {
                "type": "commit_signature_invalid",
                "severity": "warning",
                "detail": (
                    "Commit signatures present but not validated by GitHub: "
                    + ", ".join(f"{reason} ({count})" for reason, count in failed.items())
                    + ". Possible author spoofing."
                ),
                "source": "deterministic",
            }
        )

    if result.contributors == 1 and len(result.commits) >= 10:
        findings.append(
            {
                "type": "single_contributor_repo",
                "severity": "info",
                "detail": (
                    f"All {len(result.commits)} commits are from one author. Expected for solo work; "
                    "cross-check against any claim of team collaboration."
                ),
                "source": "deterministic",
            }
        )

    return findings


def _organic_score(result: ForensicsResult) -> float | None:
    """0-100, higher = development pattern looks more organic. Deterministic.

    Returns None for an empty repository — no commits means no evidence, and 0 would
    read as "maximally suspicious" instead of "nothing to judge".
    """
    if not result.commits:
        return None

    score = 100.0
    total = len(result.velocity)

    dumps = sum(1 for row in result.velocity if row["severity"] == "critical")
    warnings = sum(1 for row in result.velocity if row["severity"] == "warning")

    score -= min(dumps / total, 1.0) * 55
    score -= min(warnings / total, 1.0) * 25

    if len(result.commits) >= 5 and 0 < result.history_span_hours < 2:
        score -= 15

    # Steady work across several days is the strongest organic signal available.
    distinct_days = len({c.authored_at.date() for c in result.commits})
    if distinct_days >= 5:
        score += 8
    elif distinct_days == 1 and len(result.commits) >= 5:
        score -= 8

    return round(max(0.0, min(100.0, score)), 1)
