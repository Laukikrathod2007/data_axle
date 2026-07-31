"""
TalentIQ Scoring Engine — Hybrid Talent Score™ v2.0

Deterministic Python formulas for objective dimensions:
- Coding Ability (GitHub languages + assessment data)
- Technical Consistency (contribution streaks, activity patterns)
- Community Participation (PR count, issues, OSS involvement)

LLM-judged via Groq API:
- Project Quality, Innovation, Leadership, Problem Solving
"""

from typing import Dict, List, Optional, Tuple
import math
from datetime import datetime
from dataclasses import dataclass, field

DEFAULT_WEIGHTS = {
    "coding_ability": 20, "project_quality": 20, "problem_solving": 15,
    "technical_consistency": 15, "innovation": 15, "leadership": 10,
    "community_participation": 5,
}

@dataclass
class CandidateData:
    name: str = ""
    github_username: str = ""
    resume_text: str = ""
    coding_assessment: Optional[Dict] = None
    interview_report: Optional[Dict] = None
    github_data: Optional[Dict] = None
    certifications: List[str] = field(default_factory=list)
    work_experience: List[Dict] = field(default_factory=list)
    open_source_contributions: int = 0


def score_coding_ability(data: CandidateData) -> Tuple[float, str]:
    score = 0.0; evidence = []
    gh = data.github_data or {}
    langs = gh.get("languages", [])
    if langs:
        lang_score = min(len(langs) * 10, 40)
        score += lang_score
        evidence.append(f"{len(langs)} languages (+{lang_score})")
    assessment = data.coding_assessment or {}
    if assessment and assessment.get("score", 0) > 0:
        contrib = min((assessment["score"] / 100) * 60, 60)
        score += contrib
        evidence.append(f"Assessment: {assessment['score']} (+{round(contrib)})")
    interview = data.interview_report or {}
    code_eval = interview.get("code_evaluation", {})
    if code_eval and code_eval.get("score", 0) > 0:
        bonus = min(code_eval["score"] * 0.2, 10)
        score += bonus
        evidence.append(f"Interview code bonus (+{round(bonus)})")
    return min(round(score), 100), "; ".join(evidence) if evidence else "No coding evidence"


def score_technical_consistency(data: CandidateData) -> Tuple[float, str]:
    evidence = []
    gh = data.github_data or {}
    streak_days = gh.get("longest_streak_days", 0)
    active_months = gh.get("active_months_last_year", 0)
    total_contributions = gh.get("total_contributions", 0)
    score = 0.0
    if streak_days > 0:
        sc = min(streak_days / 365, 1.0) * 50
        score += sc
        evidence.append(f"Streak: {streak_days}d (+{round(sc)})")
    if active_months > 0:
        mc = min(active_months / 12, 1.0) * 50
        score += mc
        evidence.append(f"Active {active_months}/12mo (+{round(mc)})")
    if total_contributions > 50 and active_months <= 1:
        score = max(0, score - 20)
        evidence.append("One-time spike: -20")
    return min(round(score), 100), "; ".join(evidence) if evidence else "Insufficient activity data"


def score_community_participation(data: CandidateData) -> Tuple[float, str]:
    evidence = []
    gh = data.github_data or {}
    pr_count = gh.get("pull_requests", 0)
    issues_count = gh.get("issues_opened", 0)
    oss = data.open_source_contributions
    score = 0.0
    if pr_count >= 20: pr_sc = 40
    elif pr_count >= 6: pr_sc = 30
    elif pr_count >= 1: pr_sc = 20
    else: pr_sc = 0
    score += pr_sc
    if pr_count > 0: evidence.append(f"{pr_count} PRs (+{pr_sc})")
    if issues_count >= 10: is_sc = 30
    elif issues_count >= 1: is_sc = 15
    else: is_sc = 0
    score += is_sc
    if issues_count > 0: evidence.append(f"{issues_count} issues (+{is_sc})")
    if oss > 0:
        oss_sc = min(oss * 2, 30)
        score += oss_sc
        evidence.append(f"{oss} OSS (+{round(oss_sc)})")
    return min(round(score), 100), "; ".join(evidence) if evidence else "No community activity"


def normalize_weights(scores: Dict[str, Optional[float]], weights: Dict[str, int]) -> Dict[str, float]:
    available = {k: w for k, w in weights.items() if scores.get(k) is not None}
    total = sum(available.values())
    if total == 0: return {k: 1.0/len(weights) for k in weights}
    return {k: w/total for k, w in available.items()}


def compute_confidence(scores: Dict[str, Optional[float]], data: CandidateData) -> Tuple[float, str]:
    sources = 0; reasons = []
    if data.github_data and any(data.github_data.values()): sources += 1; reasons.append("GitHub")
    if data.coding_assessment: sources += 1; reasons.append("Assessment")
    if data.interview_report: sources += 1; reasons.append("Interview")
    if data.resume_text: sources += 1; reasons.append("Resume")
    if data.certifications: sources += 1; reasons.append(f"{len(data.certifications)} certs")
    if data.work_experience: sources += 1; reasons.append("Work exp")
    return min(100, sources * 20 + 10), f"{sources} sources: {', '.join(reasons)}"


def compute_talent_score(data: CandidateData, llm_scores: Optional[Dict] = None, weights: Dict = None) -> Dict:
    if weights is None: weights = DEFAULT_WEIGHTS.copy()
    coding_score, coding_reason = score_coding_ability(data)
    consistency_score, consistency_reason = score_technical_consistency(data)
    community_score, community_reason = score_community_participation(data)
    llm = llm_scores or {}
    has_github = bool(data.github_data and any(v for v in data.github_data.values() if v))
    has_assessment = bool(data.coding_assessment)
    has_interview = bool(data.interview_report)
    project_score = llm.get("project_quality")
    innovation_score = llm.get("innovation") if (has_github or data.resume_text) else None
    leadership_score = llm.get("leadership") if data.resume_text else None
    problem_solving_score = llm.get("problem_solving") if (has_assessment or has_interview) else None
    dimensions = {
        "coding_ability": coding_score, "project_quality": project_score,
        "problem_solving": problem_solving_score, "technical_consistency": consistency_score,
        "innovation": innovation_score, "leadership": leadership_score,
        "community_participation": community_score,
    }
    norm_weights = normalize_weights(dimensions, weights)
    overall = 0.0
    for dim, score in dimensions.items():
        if score is not None and dim in norm_weights:
            overall += score * norm_weights[dim]
    overall = round(overall)
    confidence, confidence_reason = compute_confidence(dimensions, data)
    strengths = [f"Strong {d.replace('_',' ').title()} — {s}/100" for d,s in dimensions.items() if s is not None and s >= 80][:4]
    improvements = [f"{d.replace('_',' ').title()} needs attention — {s}/100" for d,s in dimensions.items() if s is not None and s < 50][:4]
    dims_with_scores = [d for d,s in dimensions.items() if s is not None]
    summary = f"{data.name or 'Candidate'} scored {overall}/100 ({confidence}% confidence). "
    if strengths: summary += f"Top: {strengths[0].split(' — ')[0]}."
    if improvements: summary += f" Focus: {improvements[0].split(' — ')[0]}."
    return {
        "overall_score": overall, "confidence": confidence, "confidence_reason": confidence_reason,
        "dimensions": {k:v for k,v in dimensions.items() if v is not None},
        "weights_used": {k:round(v*100) for k,v in norm_weights.items()},
        "default_weights": weights, "available_dimensions": dims_with_scores,
        "missing_dimensions": [d for d,s in dimensions.items() if s is None],
        "strengths": strengths, "improvements": improvements, "summary": summary,
        "computed_at": datetime.utcnow().isoformat(),
    }
