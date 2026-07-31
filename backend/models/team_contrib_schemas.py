from pydantic import BaseModel
from typing import List, Optional, Dict, Any


# ─────────────────────────────────────────────────────────────────────────────
# REQUEST SCHEMAS
# ─────────────────────────────────────────────────────────────────────────────

class TeamContribRequest(BaseModel):
    repo_url: str
    team_members: List[str]                   # GitHub usernames
    claimed_roles: Optional[Dict[str, str]] = {}   # username -> claimed role
    hackathon_name: Optional[str] = "Hackathon Project"


# ─────────────────────────────────────────────────────────────────────────────
# RESPONSE SUB-SCHEMAS
# ─────────────────────────────────────────────────────────────────────────────

class CommitTimelinePoint(BaseModel):
    date: str           # ISO date string  e.g. "2026-07-01"
    commits: int
    lines_changed: int


class RoleConsistencyCheck(BaseModel):
    claimed_role: str
    actual_evidence: str          # human-readable summary
    verdict: str                  # "CONSISTENT" | "PARTIAL_MISMATCH" | "FLAGGED"
    confidence: int               # 0-100
    flag_reason: Optional[str] = None   # filled only when FLAGGED / PARTIAL_MISMATCH
    top_file_types: List[str] = []


class RadarDimension(BaseModel):
    subject: str
    score: int          # 0-100
    full_mark: int = 100


class MemberContribution(BaseModel):
    username: str
    display_name: str
    avatar_url: str
    claimed_role: Optional[str] = "Unknown"

    # Raw GitHub stats
    total_commits: int
    lines_added: int
    lines_deleted: int
    files_changed: int
    prs_opened: int
    prs_merged: int
    pr_merge_rate: float        # 0-1
    pr_reviews_given: int       # teammate PRs reviewed
    avg_pr_size: str            # "small" | "medium" | "large"
    issues_closed: int
    issues_assigned: int

    # Derived / weighted
    weighted_contribution_score: int    # 0-100
    commit_message_quality: int         # 0-100  (LLM scored)
    is_last_minute: bool                # true if >50% commits in last 48h
    leadership_signal: str              # "High" | "Medium" | "Low"

    # Consistency check
    role_consistency: RoleConsistencyCheck

    # Per-member radar
    radar_data: List[RadarDimension]

    # Timeline (weekly buckets)
    commit_timeline: List[CommitTimelinePoint]

    # LLM qualitative insight
    ai_qualitative_verdict: str


class TeamHealthInsight(BaseModel):
    label: str
    value: str
    status: str     # "good" | "warning" | "critical"


class TeamContribResponse(BaseModel):
    repo_name: str
    hackathon_name: str
    owner: str
    total_commits: int
    total_prs: int
    analysis_period_days: int
    team_health_score: int          # 0-100
    last_minute_risk_flag: bool
    last_minute_risk_reason: Optional[str] = None

    members: List[MemberContribution]
    team_insights: List[TeamHealthInsight]

    # LLM overall team verdict
    ai_team_verdict: str
    ai_standout_contributor: str
    ai_risk_summary: str

    demo_mode: bool = False
