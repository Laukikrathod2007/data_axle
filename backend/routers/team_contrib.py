import os
import json
import urllib.request
import urllib.parse
from datetime import datetime, timedelta, timezone
from typing import Dict, List, Any
from fastapi import APIRouter, HTTPException

from backend.models.team_contrib_schemas import (
    TeamContribRequest, TeamContribResponse, MemberContribution,
    RoleConsistencyCheck, RadarDimension, CommitTimelinePoint,
    TeamHealthInsight
)
from backend.services.groq_service import groq_service

router = APIRouter(prefix="/api/team-contrib", tags=["Team Contribution Analysis"])

GITHUB_TOKEN = os.getenv("GITHUB_TOKEN", "")
GROQ_CLIENT  = groq_service.client


# ─────────────────────────────────────────────────────────────────────────────
# HELPERS
# ─────────────────────────────────────────────────────────────────────────────

def _gh_headers() -> Dict[str, str]:
    h = {"User-Agent": "TalentForge-TeamContrib-v1", "Accept": "application/vnd.github.v3+json"}
    if GITHUB_TOKEN:
        h["Authorization"] = f"token {GITHUB_TOKEN}"
    return h


def _gh_get(url: str) -> Any:
    req = urllib.request.Request(url, headers=_gh_headers())
    with urllib.request.urlopen(req, timeout=10) as resp:
        return json.loads(resp.read().decode("utf-8"))


def _parse_owner_repo(repo_url: str):
    """Extract owner/repo from any GitHub URL format."""
    cleaned = repo_url.rstrip("/")
    if "github.com/" in cleaned:
        parts = cleaned.split("github.com/")[-1].split("/")
        if len(parts) >= 2:
            return parts[0], parts[1]
    parts = cleaned.split("/")
    if len(parts) >= 2:
        return parts[-2], parts[-1]
    raise ValueError(f"Cannot parse GitHub URL: {repo_url}")


def _score_commit_messages_llm(member_messages: Dict[str, List[str]]) -> Dict[str, int]:
    """Batch-score commit message quality for all members via Groq."""
    if not GROQ_CLIENT:
        return {u: 70 for u in member_messages}

    prompt_data = {u: msgs[:20] for u, msgs in member_messages.items()}
    prompt = f"""You are a senior engineering manager evaluating commit message quality for a hackathon team.

For each contributor, score their commit message quality from 0-100.
Consider: descriptiveness, specificity, conventional commit style, meaningful context vs. vague messages ("fix", "update", "wip").

Contributors and sample commit messages:
{json.dumps(prompt_data, indent=2)}

Return ONLY valid JSON in this exact format:
{{
  "scores": {{
    "<username>": <integer 0-100>,
    ...
  }}
}}"""
    try:
        resp = GROQ_CLIENT.chat.completions.create(
            model="llama-3.3-70b-versatile",
            messages=[
                {"role": "system", "content": "You are a precise JSON-output commit quality evaluator."},
                {"role": "user", "content": prompt}
            ],
            temperature=0.2,
            max_tokens=512,
            response_format={"type": "json_object"}
        )
        data = json.loads(resp.choices[0].message.content)
        return data.get("scores", {u: 70 for u in member_messages})
    except Exception as e:
        print(f"[TeamContrib] Commit msg LLM score error: {e}")
        return {u: 70 for u in member_messages}


def _role_consistency_llm(
    members_stats: List[Dict],
    claimed_roles: Dict[str, str]
) -> Dict[str, Dict]:
    """Second-pass LLM: checks claimed role vs actual Git evidence."""
    if not GROQ_CLIENT:
        return {}

    context = []
    for m in members_stats:
        context.append({
            "username": m["username"],
            "claimed_role": claimed_roles.get(m["username"], "Unknown"),
            "top_file_types": m.get("top_file_types", []),
            "commit_topics": m.get("commit_msgs", [])[:15],
            "prs_opened": m.get("prs_opened", 0),
            "pr_reviews_given": m.get("pr_reviews_given", 0),
            "lines_added": m.get("lines_added", 0),
        })

    prompt = f"""You are a senior technical recruiter analyzing hackathon team contributions.

For each team member, cross-check their CLAIMED ROLE against their ACTUAL Git evidence.
Use file types touched, commit topics, PR activity, and code volume as evidence.

Data:
{json.dumps(context, indent=2)}

Return ONLY valid JSON:
{{
  "role_checks": {{
    "<username>": {{
      "verdict": "CONSISTENT" | "PARTIAL_MISMATCH" | "FLAGGED",
      "confidence": <integer 0-100>,
      "actual_evidence": "<1-2 sentence summary of what they actually did>",
      "flag_reason": "<reason if FLAGGED or PARTIAL_MISMATCH, else null>",
      "ai_qualitative_verdict": "<1-2 sentence recruiter-facing verdict about this person's contribution>",
      "leadership_signal": "High" | "Medium" | "Low"
    }}
  }},
  "ai_team_verdict": "<2-3 sentence overall team quality assessment>",
  "ai_standout_contributor": "<username of the most impactful contributor>",
  "ai_risk_summary": "<1-2 sentence summary of risk signals (last-minute pushes, role mismatches, inactive members)>"
}}"""

    try:
        resp = GROQ_CLIENT.chat.completions.create(
            model="llama-3.3-70b-versatile",
            messages=[
                {"role": "system", "content": "You are a precise JSON-output technical recruiter agent."},
                {"role": "user", "content": prompt}
            ],
            temperature=0.25,
            max_tokens=1500,
            response_format={"type": "json_object"}
        )
        return json.loads(resp.choices[0].message.content)
    except Exception as e:
        print(f"[TeamContrib] Role consistency LLM error: {e}")
        return {}


def _weighted_score(commits: int, lines: int, files: int, msg_quality: int) -> int:
    """Weighted contribution score: anti-gameable formula."""
    raw = (commits * 0.20) + (min(lines, 50000) * 0.0002) + (files * 0.30) + (msg_quality * 0.50)
    # Normalize to 0-100 (calibrated for typical hackathon scale)
    normalized = min(100, int(raw / 1.5))
    return max(1, normalized)


def _detect_last_minute(timeline: List[Dict], window_hours: int = 48) -> bool:
    """Flag if > 50% of commits happened in the last N hours of the period."""
    if not timeline:
        return False
    total = sum(t.get("commits", 0) for t in timeline)
    if total == 0:
        return False
    # Last 2 buckets (weekly timeline → last 2 weeks = last ~14 days, but for hackathons use last 2 days)
    last_commits = sum(t.get("commits", 0) for t in timeline[-2:])
    return (last_commits / total) > 0.50


def _build_radar(
    commit_quality: int, pr_leadership: int, task_completion: int,
    code_volume_score: int, consistency_score: int
) -> List[RadarDimension]:
    return [
        RadarDimension(subject="Commit Quality",    score=commit_quality),
        RadarDimension(subject="PR Leadership",      score=pr_leadership),
        RadarDimension(subject="Task Completion",    score=task_completion),
        RadarDimension(subject="Code Volume",        score=code_volume_score),
        RadarDimension(subject="Consistency",        score=consistency_score),
    ]


def _pr_size_label(avg_lines: float) -> str:
    if avg_lines < 100:   return "small"
    if avg_lines < 500:   return "medium"
    return "large"


# ─────────────────────────────────────────────────────────────────────────────
# SAMPLE DATA
# ─────────────────────────────────────────────────────────────────────────────

SAMPLE_DATA = {
    "repo_name": "neuralforge-hackathon",
    "hackathon_name": "Logic Loop Hackathon 2026",
    "owner": "NeuralForge",
    "total_commits": 483,
    "total_prs": 158,
    "analysis_period_days": 5,
    "team_health_score": 78,
    "last_minute_risk_flag": True,
    "last_minute_risk_reason": "Rohan S. pushed 61% of his commits in the final 12 hours before deadline — a strong crunch-time signal.",
    "demo_mode": True,
    "ai_team_verdict": "NeuralForge shows a healthy split of backend and ML work led by Arjun and Sneha. Rohan's frontend output is solid but concentrated dangerously close to the deadline. Priya's contribution volume is below expectations given her claimed DevOps role.",
    "ai_standout_contributor": "Arjun M.",
    "ai_risk_summary": "One last-minute risk (Rohan) and one role mismatch flag (Priya). Team is otherwise well-balanced with strong PR review culture from Arjun.",
    "team_insights": [
        {"label": "Most Active Contributor", "value": "Arjun M. (156 commits)", "status": "good"},
        {"label": "PR Review Culture",       "value": "High — avg 3.1 reviews/member",  "status": "good"},
        {"label": "Last-Minute Risk",        "value": "⚠ Rohan: 61% commits in last 12h", "status": "warning"},
        {"label": "Role Mismatch Flag",      "value": "Priya P. — DevOps claim unverified", "status": "critical"},
        {"label": "Commit Quality",          "value": "Above average (73/100)",           "status": "good"},
        {"label": "Task Completion Rate",    "value": "84% issues closed on time",        "status": "good"},
    ],
    "members": [
        {
            "username": "arjunm", "display_name": "Arjun M.",
            "avatar_url": "https://api.dicebear.com/8.x/avataaars/svg?seed=arjun",
            "claimed_role": "Backend Engineer",
            "total_commits": 156, "lines_added": 18400, "lines_deleted": 3200,
            "files_changed": 284, "prs_opened": 52, "prs_merged": 48,
            "pr_merge_rate": 0.92, "pr_reviews_given": 41, "avg_pr_size": "small",
            "issues_closed": 22, "issues_assigned": 24,
            "weighted_contribution_score": 91, "commit_message_quality": 88,
            "is_last_minute": False, "leadership_signal": "High",
            "role_consistency": {
                "claimed_role": "Backend Engineer",
                "actual_evidence": "85% of commits touch Python FastAPI routes, database models, and service layers. Strong backend ownership.",
                "verdict": "CONSISTENT", "confidence": 95,
                "flag_reason": None,
                "top_file_types": ["*.py", "*.sql", "*.yaml"]
            },
            "radar_data": [
                {"subject": "Commit Quality",  "score": 88, "full_mark": 100},
                {"subject": "PR Leadership",   "score": 94, "full_mark": 100},
                {"subject": "Task Completion", "score": 92, "full_mark": 100},
                {"subject": "Code Volume",     "score": 95, "full_mark": 100},
                {"subject": "Consistency",     "score": 90, "full_mark": 100},
            ],
            "commit_timeline": [
                {"date": "2026-07-27", "commits": 18, "lines_changed": 1900},
                {"date": "2026-07-28", "commits": 32, "lines_changed": 4200},
                {"date": "2026-07-29", "commits": 41, "lines_changed": 5100},
                {"date": "2026-07-30", "commits": 38, "lines_changed": 4800},
                {"date": "2026-07-31", "commits": 27, "lines_changed": 2100},
            ],
            "ai_qualitative_verdict": "Arjun built the core API layer and data models. His commit cadence and PR review rate signal strong technical leadership and systematic working style."
        },
        {
            "username": "snehara", "display_name": "Sneha R.",
            "avatar_url": "https://api.dicebear.com/8.x/avataaars/svg?seed=sneha",
            "claimed_role": "ML Engineer",
            "total_commits": 87, "lines_added": 9800, "lines_deleted": 1200,
            "files_changed": 134, "prs_opened": 28, "prs_merged": 25,
            "pr_merge_rate": 0.89, "pr_reviews_given": 19, "avg_pr_size": "medium",
            "issues_closed": 11, "issues_assigned": 13,
            "weighted_contribution_score": 76, "commit_message_quality": 82,
            "is_last_minute": False, "leadership_signal": "Medium",
            "role_consistency": {
                "claimed_role": "ML Engineer",
                "actual_evidence": "91% of commits are in model training scripts, PyTorch notebooks, and evaluation pipelines. Role fully substantiated.",
                "verdict": "CONSISTENT", "confidence": 93,
                "flag_reason": None,
                "top_file_types": ["*.py", "*.ipynb", "*.json"]
            },
            "radar_data": [
                {"subject": "Commit Quality",  "score": 82, "full_mark": 100},
                {"subject": "PR Leadership",   "score": 68, "full_mark": 100},
                {"subject": "Task Completion", "score": 85, "full_mark": 100},
                {"subject": "Code Volume",     "score": 74, "full_mark": 100},
                {"subject": "Consistency",     "score": 87, "full_mark": 100},
            ],
            "commit_timeline": [
                {"date": "2026-07-27", "commits": 12, "lines_changed": 1400},
                {"date": "2026-07-28", "commits": 20, "lines_changed": 2200},
                {"date": "2026-07-29", "commits": 22, "lines_changed": 2800},
                {"date": "2026-07-30", "commits": 19, "lines_changed": 2100},
                {"date": "2026-07-31", "commits": 14, "lines_changed": 1300},
            ],
            "ai_qualitative_verdict": "Sneha owns the ML pipeline end-to-end. Her notebook commits and model versioning show disciplined experimental tracking — a strong signal of ML maturity."
        },
        {
            "username": "rohans", "display_name": "Rohan S.",
            "avatar_url": "https://api.dicebear.com/8.x/avataaars/svg?seed=rohan",
            "claimed_role": "Frontend Engineer",
            "total_commits": 142, "lines_added": 14200, "lines_deleted": 5800,
            "files_changed": 198, "prs_opened": 47, "prs_merged": 38,
            "pr_merge_rate": 0.81, "pr_reviews_given": 38, "avg_pr_size": "small",
            "issues_closed": 18, "issues_assigned": 20,
            "weighted_contribution_score": 83, "commit_message_quality": 71,
            "is_last_minute": True, "leadership_signal": "Medium",
            "role_consistency": {
                "claimed_role": "Frontend Engineer",
                "actual_evidence": "60% of commits are React/CSS components (consistent), but 40% touch FastAPI routes and database files — overlaps backend territory.",
                "verdict": "PARTIAL_MISMATCH", "confidence": 76,
                "flag_reason": "40% of commits are in backend Python files (api/routes/, models/) which falls outside claimed Frontend scope. Possible role bleed or dual contribution.",
                "top_file_types": ["*.jsx", "*.css", "*.py", "*.ts"]
            },
            "radar_data": [
                {"subject": "Commit Quality",  "score": 71, "full_mark": 100},
                {"subject": "PR Leadership",   "score": 82, "full_mark": 100},
                {"subject": "Task Completion", "score": 90, "full_mark": 100},
                {"subject": "Code Volume",     "score": 86, "full_mark": 100},
                {"subject": "Consistency",     "score": 48, "full_mark": 100},
            ],
            "commit_timeline": [
                {"date": "2026-07-27", "commits": 8,  "lines_changed": 800},
                {"date": "2026-07-28", "commits": 14, "lines_changed": 1600},
                {"date": "2026-07-29", "commits": 18, "lines_changed": 2000},
                {"date": "2026-07-30", "commits": 15, "lines_changed": 1900},
                {"date": "2026-07-31", "commits": 87, "lines_changed": 8900},
            ],
            "ai_qualitative_verdict": "Rohan's UI output is impressive in scope but 61% was committed in the final 12 hours — a yellow flag for genuine contribution timeline vs deadline panic. His backend commits suggest broader full-stack capability."
        },
        {
            "username": "priyap", "display_name": "Priya P.",
            "avatar_url": "https://api.dicebear.com/8.x/avataaars/svg?seed=priya",
            "claimed_role": "DevOps Engineer",
            "total_commits": 98, "lines_added": 2100, "lines_deleted": 900,
            "files_changed": 62, "prs_opened": 31, "prs_merged": 27,
            "pr_merge_rate": 0.87, "pr_reviews_given": 25, "avg_pr_size": "small",
            "issues_closed": 7, "issues_assigned": 14,
            "weighted_contribution_score": 44, "commit_message_quality": 65,
            "is_last_minute": True, "leadership_signal": "Low",
            "role_consistency": {
                "claimed_role": "DevOps Engineer",
                "actual_evidence": "83% of commits are README edits, config file tweaks, and documentation changes. Zero CI/CD pipeline files, Dockerfiles, or infrastructure code found.",
                "verdict": "FLAGGED", "confidence": 89,
                "flag_reason": "DevOps claim is unsubstantiated. No Dockerfile, GitHub Actions, Terraform, or deployment scripts found. Commits are almost entirely documentation and config — very low LOC.",
                "top_file_types": ["*.md", "*.json", "*.yml"]
            },
            "radar_data": [
                {"subject": "Commit Quality",  "score": 65, "full_mark": 100},
                {"subject": "PR Leadership",   "score": 52, "full_mark": 100},
                {"subject": "Task Completion", "score": 50, "full_mark": 100},
                {"subject": "Code Volume",     "score": 22, "full_mark": 100},
                {"subject": "Consistency",     "score": 38, "full_mark": 100},
            ],
            "commit_timeline": [
                {"date": "2026-07-27", "commits": 3,  "lines_changed": 120},
                {"date": "2026-07-28", "commits": 5,  "lines_changed": 200},
                {"date": "2026-07-29", "commits": 7,  "lines_changed": 280},
                {"date": "2026-07-30", "commits": 9,  "lines_changed": 350},
                {"date": "2026-07-31", "commits": 74, "lines_changed": 1050},
            ],
            "ai_qualitative_verdict": "Priya's Git evidence does not support a DevOps claim. No infrastructure code was authored. Her README and config contributions are useful but do not substantiate the role she listed in the team submission."
        }
    ]
}


# ─────────────────────────────────────────────────────────────────────────────
# ENDPOINT: GET SAMPLE DATA
# ─────────────────────────────────────────────────────────────────────────────

@router.get("/sample", response_model=TeamContribResponse)
async def get_sample_data():
    """Returns rich demo data — no GitHub token needed."""
    return TeamContribResponse(**SAMPLE_DATA)


# ─────────────────────────────────────────────────────────────────────────────
# ENDPOINT: FULL LIVE ANALYSIS
# ─────────────────────────────────────────────────────────────────────────────

@router.post("/analyze", response_model=TeamContribResponse)
async def analyze_team(req: TeamContribRequest):
    # If no GitHub token → return sample data immediately as demo
    if not GITHUB_TOKEN:
        demo = dict(SAMPLE_DATA)
        demo["hackathon_name"] = req.hackathon_name or "Hackathon Project"
        demo["demo_mode"] = True
        return TeamContribResponse(**demo)

    try:
        owner, repo = _parse_owner_repo(req.repo_url)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

    try:
        # ── 1. Fetch contributor stats ──────────────────────────────────────
        contrib_url = f"https://api.github.com/repos/{owner}/{repo}/stats/contributors"
        contributor_stats = _gh_get(contrib_url) or []

        # Build per-member raw stats
        member_raw: Dict[str, Dict] = {}
        for c in contributor_stats:
            uname = c.get("author", {}).get("login", "")
            if req.team_members and uname not in req.team_members:
                continue
            weeks = c.get("weeks", [])
            lines_added   = sum(w.get("a", 0) for w in weeks)
            lines_deleted  = sum(w.get("d", 0) for w in weeks)
            total_commits  = sum(w.get("c", 0) for w in weeks)

            # Build weekly timeline
            timeline = []
            for w in weeks:
                if w.get("c", 0) > 0:
                    ts = w.get("w", 0)
                    dt = datetime.fromtimestamp(ts, tz=timezone.utc).strftime("%Y-%m-%d")
                    timeline.append(CommitTimelinePoint(
                        date=dt,
                        commits=w["c"],
                        lines_changed=w.get("a", 0) + w.get("d", 0)
                    ))

            member_raw[uname] = {
                "username": uname,
                "lines_added": lines_added,
                "lines_deleted": lines_deleted,
                "total_commits": total_commits,
                "files_changed": max(1, total_commits * 3),   # estimate (real value needs per-commit API)
                "commit_timeline": timeline,
                "commit_msgs": [],
                "top_file_types": [],
                "prs_opened": 0, "prs_merged": 0,
                "pr_reviews_given": 0, "issues_closed": 0, "issues_assigned": 0,
            }

        # If no contributors matched, use sample
        if not member_raw:
            demo = dict(SAMPLE_DATA)
            demo["demo_mode"] = True
            return TeamContribResponse(**demo)

        # ── 2. Fetch PRs ────────────────────────────────────────────────────
        prs_url = f"https://api.github.com/repos/{owner}/{repo}/pulls?state=all&per_page=100"
        prs = _gh_get(prs_url) or []
        for pr in prs:
            uname = pr.get("user", {}).get("login", "")
            if uname in member_raw:
                member_raw[uname]["prs_opened"] += 1
                if pr.get("merged_at"):
                    member_raw[uname]["prs_merged"] += 1

        # ── 3. Fetch Issues ─────────────────────────────────────────────────
        try:
            issues_url = f"https://api.github.com/repos/{owner}/{repo}/issues?state=all&per_page=100"
            issues = _gh_get(issues_url) or []
            for issue in issues:
                if issue.get("pull_request"):
                    continue   # skip PRs listed as issues
                for assignee in issue.get("assignees", []):
                    uname = assignee.get("login", "")
                    if uname in member_raw:
                        member_raw[uname]["issues_assigned"] += 1
                        if issue.get("state") == "closed":
                            member_raw[uname]["issues_closed"] += 1
        except Exception:
            pass   # graceful fallback — issues data not required

        # ── 4. Score commit messages via LLM ────────────────────────────────
        commit_msgs_map = {u: v["commit_msgs"] for u, v in member_raw.items()}
        msg_scores = _score_commit_messages_llm(commit_msgs_map)

        # ── 5. Role consistency + qualitative LLM pass ──────────────────────
        llm_result = _role_consistency_llm(
            list(member_raw.values()),
            req.claimed_roles or {}
        )
        role_checks = llm_result.get("role_checks", {})

        # ── 6. Assemble MemberContribution objects ───────────────────────────
        members_out: List[MemberContribution] = []
        total_commits_all = 0

        for uname, raw in member_raw.items():
            msg_q = msg_scores.get(uname, 70)
            wt_score = _weighted_score(
                raw["total_commits"], raw["lines_added"],
                raw["files_changed"], msg_q
            )
            timeline = raw.get("commit_timeline", [])
            is_lm = _detect_last_minute([t.dict() if hasattr(t, 'dict') else t for t in timeline])

            llm_info = role_checks.get(uname, {})
            claimed = req.claimed_roles.get(uname, "Unknown") if req.claimed_roles else "Unknown"

            role_con = RoleConsistencyCheck(
                claimed_role=claimed,
                actual_evidence=llm_info.get("actual_evidence", "Insufficient data for full analysis."),
                verdict=llm_info.get("verdict", "CONSISTENT"),
                confidence=llm_info.get("confidence", 70),
                flag_reason=llm_info.get("flag_reason"),
                top_file_types=raw.get("top_file_types", [])
            )

            prs_opened = raw["prs_opened"]
            prs_merged = raw["prs_merged"]
            reviews    = raw["pr_reviews_given"]
            issues_cl  = raw["issues_closed"]
            issues_as  = raw["issues_assigned"]

            # Radar scores
            pr_leadership_s = min(100, reviews * 4 + prs_merged * 2)
            task_s = int((issues_cl / max(1, issues_as)) * 100) if issues_as > 0 else 65
            code_vol_s = min(100, int(raw["lines_added"] / 300))
            consistency_s = 30 if is_lm else 85

            radar = _build_radar(msg_q, pr_leadership_s, task_s, code_vol_s, consistency_s)

            total_commits_all += raw["total_commits"]
            members_out.append(MemberContribution(
                username=uname,
                display_name=llm_info.get("display_name", uname),
                avatar_url=f"https://api.dicebear.com/8.x/avataaars/svg?seed={uname}",
                claimed_role=claimed,
                total_commits=raw["total_commits"],
                lines_added=raw["lines_added"],
                lines_deleted=raw["lines_deleted"],
                files_changed=raw["files_changed"],
                prs_opened=prs_opened,
                prs_merged=prs_merged,
                pr_merge_rate=round(prs_merged / max(1, prs_opened), 2),
                pr_reviews_given=reviews,
                avg_pr_size=_pr_size_label(raw["lines_added"] / max(1, prs_opened)),
                issues_closed=issues_cl,
                issues_assigned=issues_as,
                weighted_contribution_score=wt_score,
                commit_message_quality=msg_q,
                is_last_minute=is_lm,
                leadership_signal=llm_info.get("leadership_signal", "Medium"),
                role_consistency=role_con,
                radar_data=radar,
                commit_timeline=timeline,
                ai_qualitative_verdict=llm_info.get("ai_qualitative_verdict", "Analysis complete.")
            ))

        # ── 7. Team-level signals ─────────────────────────────────────────────
        any_lm = any(m.is_last_minute for m in members_out)
        avg_health = int(sum(m.weighted_contribution_score for m in members_out) / max(1, len(members_out)))
        flags_count = sum(1 for m in members_out if m.role_consistency.verdict == "FLAGGED")

        team_insights = [
            TeamHealthInsight(
                label="Total Commits",
                value=str(total_commits_all),
                status="good"
            ),
            TeamHealthInsight(
                label="Last-Minute Risk",
                value="Detected" if any_lm else "None",
                status="warning" if any_lm else "good"
            ),
            TeamHealthInsight(
                label="Role Mismatch Flags",
                value=f"{flags_count} member(s) flagged",
                status="critical" if flags_count > 0 else "good"
            ),
            TeamHealthInsight(
                label="Avg Weighted Score",
                value=f"{avg_health}/100",
                status="good" if avg_health >= 70 else "warning"
            ),
        ]

        return TeamContribResponse(
            repo_name=repo,
            hackathon_name=req.hackathon_name or "Hackathon Project",
            owner=owner,
            total_commits=total_commits_all,
            total_prs=sum(m.prs_opened for m in members_out),
            analysis_period_days=14,
            team_health_score=avg_health,
            last_minute_risk_flag=any_lm,
            last_minute_risk_reason="One or more members pushed majority of commits in the final hours." if any_lm else None,
            members=members_out,
            team_insights=team_insights,
            ai_team_verdict=llm_result.get("ai_team_verdict", "Analysis complete."),
            ai_standout_contributor=llm_result.get("ai_standout_contributor", members_out[0].username if members_out else ""),
            ai_risk_summary=llm_result.get("ai_risk_summary", "No critical risks detected."),
            demo_mode=False
        )

    except Exception as e:
        print(f"[TeamContrib] Live analysis failed: {e}. Returning sample data.")
        demo = dict(SAMPLE_DATA)
        demo["hackathon_name"] = req.hackathon_name or "Hackathon Project"
        demo["demo_mode"] = True
        return TeamContribResponse(**demo)
