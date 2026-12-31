"""
Module 07 — TruGen AI Video Interview
FastAPI route handlers — drop these into your main.py

Dependencies:
  from services.trugen_service import start_interview, interviewer_reply, evaluate_interview
  from services.interview_store import save_interview, get_interview
  from services.github_service import get_profile_data as github_profile   # optional
"""
from typing import Optional
from fastapi import APIRouter
from pydantic import BaseModel, Field

router = APIRouter(prefix="/api/trugen", tags=["TruGen Interview"])


# ── Request models ──────────────────────────────────────────

class TruGenStartRequest(BaseModel):
    candidate_name: str = ""
    job_role: str = "Software Engineer"
    github_username: Optional[str] = None
    skills: list[str] = Field(default_factory=list)
    candidate_id: str = "demo-user"
    job_id: Optional[str] = None

class TruGenMessageRequest(BaseModel):
    interview_id: str
    message: str
    transcript: list[dict]
    candidate_name: str = ""
    job_role: str = "Software Engineer"
    github_username: Optional[str] = None
    skills: list[str] = Field(default_factory=list)

class TruGenEvaluateRequest(BaseModel):
    interview_id: str
    candidate_id: str = "demo-user"
    job_id: Optional[str] = None
    job_role: str = "Software Engineer"
    candidate_name: str = ""
    transcript: list[dict]
    behavioral_signals: dict = Field(default_factory=dict)


# ── Route handlers ──────────────────────────────────────────

@router.post("/start")
async def trugen_start(body: TruGenStartRequest):
    """Start a new interview session. Returns interview_id + opening message."""
    from services.trugen_service import start_interview
    # Optionally fetch GitHub data for personalization
    gh = None
    if body.github_username:
        try:
            from services.github_service import get_profile_data
            gh = get_profile_data(body.github_username)
        except Exception:
            pass
    result = start_interview(body.candidate_name, body.job_role, gh, body.skills)
    return {**result, "github_loaded": bool(gh and not gh.get("error"))}


@router.post("/message")
async def trugen_message(body: TruGenMessageRequest):
    """Send candidate message, get AI interviewer reply."""
    from services.trugen_service import interviewer_reply
    gh = None
    if body.github_username:
        try:
            from services.github_service import get_profile_data
            gh = get_profile_data(body.github_username)
        except Exception:
            pass
    transcript = [*body.transcript, {"role": "user", "text": body.message}]
    return interviewer_reply(transcript, body.candidate_name, body.job_role, gh, body.skills)


@router.post("/evaluate")
async def trugen_evaluate(body: TruGenEvaluateRequest):
    """Run evaluator agent on completed transcript. Returns full report + saves to DB."""
    from services.trugen_service import evaluate_interview
    from services.interview_store import save_interview
    report = evaluate_interview(
        body.transcript, body.behavioral_signals, body.job_role, body.candidate_name
    )
    saved = save_interview(
        body.interview_id, body.candidate_id, body.job_id,
        body.transcript, body.behavioral_signals, report, body.job_role
    )
    return {"report": report, "saved": saved}


@router.get("/interviews/{interview_id}")
async def trugen_get(interview_id: str):
    """Fetch a saved interview record by ID."""
    from services.interview_store import get_interview
    row = get_interview(interview_id)
    return row if row else {"error": "Interview not found"}
