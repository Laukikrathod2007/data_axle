"""
TalentIQ — Backend API
Python FastAPI • Gemini LLM • Groq Identity Resolution • GitHub API • Supabase Persistence
"""
import os
import shutil
import uuid
import httpx
import hashlib
from urllib.parse import urlencode
from typing import Optional, Literal
from pathlib import Path

from fastapi import FastAPI, UploadFile, File, Form, Body as BodyField, HTTPException, Header, Depends
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import RedirectResponse
from pydantic import BaseModel, Field
from dotenv import load_dotenv

load_dotenv(Path(__file__).resolve().parent / ".env")

from services.github_service import get_profile_data as github_profile
from services.trugen_service import start_interview, interviewer_reply, evaluate_interview
from services.interview_store import save_interview, get_interview
from services.resume_pipeline import process_resume, process_resume_for_interview, analyze_image
from services.groq_service import fuse_profile
from services.profile_store import save_master_profile, get_master_profile, save_profile_source
from services.platform_service import (
    get_mcq_bank,
    grade_mcq_submission,
    analyze_skill_github,
    analyze_project_repo,
    execute_sandbox_code,
    analyze_code_quality,
    get_fraud_forensics,
    list_recruiter_candidates,
    update_candidate_stage,
    get_hackathon_pipeline,
    analyze_pitch_deck,
    list_jobs,
    create_job,
    apply_for_job,
    list_applications,
    run_swarm_deliberation,
    record_verification_result,
    get_verification_results,
)
from services.voice_service import get_voice_status, transcribe_audio
from services.auth_service import (
    verify_access_token as verify_supabase_token,
    require_auth_enabled,
    supabase_auth_configured,
)

UPLOAD_DIR = Path(__file__).resolve().parent / "uploads"
UPLOAD_DIR.mkdir(exist_ok=True)
MAX_UPLOAD_BYTES = 10 * 1024 * 1024


async def read_upload(file: UploadFile, extensions: set[str]) -> tuple[str, bytes]:
    ext = Path(file.filename or "").suffix.lower()
    if ext not in extensions:
        raise HTTPException(status_code=415, detail="Unsupported file type")
    content = await file.read(MAX_UPLOAD_BYTES + 1)
    if len(content) > MAX_UPLOAD_BYTES:
        raise HTTPException(status_code=413, detail="File exceeds 10 MB upload limit")
    if not content:
        raise HTTPException(status_code=422, detail="File is empty")
    signatures = {
        ".pdf": content.startswith(b"%PDF-"),
        ".docx": content.startswith(b"PK"),
        ".png": content.startswith(b"\x89PNG\r\n\x1a\n"),
        ".jpg": content.startswith(b"\xff\xd8"),
        ".jpeg": content.startswith(b"\xff\xd8"),
    }
    if ext in signatures and not signatures[ext]:
        raise HTTPException(status_code=415, detail="File content does not match its type")
    return ext, content

GITHUB_CLIENT_ID = os.getenv("GITHUB_CLIENT_ID", "")
GITHUB_CLIENT_SECRET = os.getenv("GITHUB_CLIENT_SECRET", "")
GITHUB_REDIRECT = os.getenv("GITHUB_REDIRECT", "http://localhost:5173/auth/github/callback")
ALLOWED_ORIGINS = [
    origin.strip()
    for origin in os.getenv("ALLOWED_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173").split(",")
    if origin.strip()
]

app = FastAPI(
    title="TalentIQ API",
    version="2.0.0",
    docs_url="/docs",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
)

# ═══════════════════════════════════════════════════════════════
# SESSION AUTHENTICATION (SUPABASE)
# ═══════════════════════════════════════════════════════════════

def get_current_user(authorization: Optional[str] = Header(default=None)) -> Optional[dict]:
    """Resolve the Supabase-authenticated user from the Authorization header."""
    if not authorization or not authorization.lower().startswith("bearer "):
        return None
    return verify_supabase_token(authorization[7:].strip())


def bind_uid(user: Optional[dict], provided: Optional[str] = None, fallback: str = "demo-user-01") -> str:
    """
    Authoritative user binding for identity-scoped endpoints.

    A verified Supabase session always wins over any client-supplied user id
    (prevents cross-user access). Without a session we keep the historic demo
    fallback unless REQUIRE_AUTH=true is set, in which case requests are rejected.
    """
    if user:
        return user["id"]
    if require_auth_enabled():
        raise HTTPException(status_code=401, detail="Authentication required")
    return provided or fallback

# ═══════════════════════════════════════════════════════════════
# MODELS
# ═══════════════════════════════════════════════════════════════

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

class GitHubIngestRequest(BaseModel):
    profile_data: dict
    user_id: str = "demo-user-01"

class FuseRequest(BaseModel):
    sources: list = Field(default_factory=list)

class SaveProfileRequest(BaseModel):
    profile_id: Optional[str] = None
    fused_profile: dict
    user_id: Optional[str] = None

class ConversationalProfileRequest(BaseModel):
    answers: dict = Field(default_factory=dict)

class GitHubCodeRequest(BaseModel):
    code: str

# ═══════════════════════════════════════════════════════════════
# PROFILE & IDENTITY RESOLUTION (MODULE 01)
# ═══════════════════════════════════════════════════════════════

@app.post("/api/profile/fuse", tags=["Profile Engine"])
async def api_fuse_profile(body: FuseRequest):
    """Identity Resolution — fuse multi-source candidate data into Master Identity."""
    result = fuse_profile(body.sources)
    return {"fused_profile": result}

@app.post("/api/profile/save", tags=["Profile Engine"])
async def api_save_profile(body: SaveProfileRequest, user: Optional[dict] = Depends(get_current_user)):
    """Persist fused master profile to Supabase Postgres (profiles & profile_sources)."""
    uid = bind_uid(user, body.user_id)
    saved = save_master_profile(body.profile_id, body.fused_profile, uid)
    return {"success": True, "record": saved}

@app.post("/api/profile/conversational", tags=["Profile Engine"])
async def api_conversational_profile(body: ConversationalProfileRequest):
    """Build structured profile from guided 6-question chat answers (graceful fallback)."""
    ans = body.answers
    skills_raw = ans.get("skills", "")
    skills_list = [s.strip() for s in skills_raw.split(",") if s.strip()] if isinstance(skills_raw, str) else skills_raw

    chat_source = {
        "type": "chat",
        "name": "Guided Conversational Intake",
        "data": {
            "name": ans.get("name", "Candidate"),
            "current_role": ans.get("role", "Developer"),
            "location": ans.get("location", "Remote"),
            "years_of_experience": int(ans.get("years", 1)),
            "skills": skills_list,
            "education": ans.get("education", ""),
            "github_username": ans.get("github", ""),
            "summary": ans.get("accomplishments", ""),
        }
    }

    fused = fuse_profile([chat_source])
    return {"success": True, "fused_profile": fused}

# IMPORTANT: GitHub route MUST be declared BEFORE /api/profile/{profile_id} to prevent
# FastAPI matching 'github' as a profile_id. DO NOT reorder these two routes.
@app.get("/api/profile/github/{username}", tags=["GitHub Data"])
async def get_github_profile_endpoint(username: str):
    """Fetch public GitHub profile & repositories."""
    gh = github_profile(username)
    if gh and not gh.get("error"):
        return {"success": True, "profile": gh}
    return {"success": False, "error": "Could not fetch GitHub profile", "profile": None}

@app.get("/api/profile/{profile_id}", tags=["Profile Engine"])
async def api_get_profile(profile_id: str):
    """Fetch saved profile from Supabase or memory."""
    profile = get_master_profile(profile_id)
    if profile:
        return {"success": True, "profile": profile}
    return {"success": False, "error": "Profile not found"}

# ═══════════════════════════════════════════════════════════════
# RESUME & DOCUMENT PARSING
# ═══════════════════════════════════════════════════════════════

@app.post("/api/resume/parse", tags=["Resume Pipeline"])
async def resume_parse(file: UploadFile = File(...), document_type: str = Form("resume")):
    ext, content = await read_upload(file, {".pdf", ".docx", ".png", ".jpg", ".jpeg", ".txt"})
    dest = UPLOAD_DIR / f"{uuid.uuid4().hex}{ext}"
    file_hash = hashlib.sha256(content).hexdigest()
    try:
        dest.write_bytes(content)
        result = process_resume(str(dest), file.filename or document_type)
        result["file_hash"] = file_hash
        result["document_type"] = document_type
        return result
    finally:
        dest.unlink(missing_ok=True)

@app.post("/api/image/analyze", tags=["Image Pipeline"])
async def image_analyze(file: UploadFile = File(...)):
    ext, content = await read_upload(file, {".png", ".jpg", ".jpeg"})
    dest = UPLOAD_DIR / f"{uuid.uuid4().hex}{ext}"
    file_hash = hashlib.sha256(content).hexdigest()
    try:
        dest.write_bytes(content)
        result = analyze_image(str(dest))
        result["file_hash"] = file_hash
        return result
    finally:
        dest.unlink(missing_ok=True)

# ═══════════════════════════════════════════════════════════════
# GITHUB OAUTH & LIVE DATA
# ═══════════════════════════════════════════════════════════════

@app.get("/api/auth/github", tags=["GitHub Auth"])
async def github_login(state: str):
    """Redirect to GitHub OAuth authorize page."""
    if not GITHUB_CLIENT_ID:
        raise HTTPException(status_code=503, detail="GitHub OAuth is not configured")
    if len(state) < 16 or len(state) > 128:
        raise HTTPException(status_code=422, detail="Invalid OAuth state")
    url = "https://github.com/login/oauth/authorize?" + urlencode({
        "client_id": GITHUB_CLIENT_ID,
        "redirect_uri": GITHUB_REDIRECT,
        "scope": "read:user user:email",
        "state": state,
    })
    return RedirectResponse(url)

@app.post("/api/auth/github/token", tags=["GitHub Auth"])
async def github_token(body: GitHubCodeRequest):
    """Exchange OAuth code for GitHub token and profile."""
    if not GITHUB_CLIENT_ID or not GITHUB_CLIENT_SECRET:
        raise HTTPException(status_code=503, detail="GitHub OAuth is not configured")

    try:
        async with httpx.AsyncClient() as client:
            r = await client.post(
                "https://github.com/login/oauth/access_token",
                json={
                    "client_id": GITHUB_CLIENT_ID,
                    "client_secret": GITHUB_CLIENT_SECRET,
                    "code": body.code,
                    "redirect_uri": GITHUB_REDIRECT,
                },
                headers={"Accept": "application/json"},
                timeout=15,
            )
            r.raise_for_status()
            data = r.json()
            token = data.get("access_token")
            if not token:
                return {"success": False, "error": data.get("error_description", "OAuth failed")}

            user_r = await client.get(
                "https://api.github.com/user",
                headers={"Authorization": f"Bearer {token}", "Accept": "application/vnd.github+json"},
                timeout=15,
            )
            user_r.raise_for_status()
            user = user_r.json()

            return {
                "success": True,
                "username": user.get("login", ""),
                "profile": {
                    "login": user.get("login", ""),
                    "name": user.get("name") or user.get("login", ""),
                    "avatar_url": user.get("avatar_url", ""),
                    "bio": user.get("bio", ""),
                    "public_repos": user.get("public_repos", 0),
                    "followers": user.get("followers", 0),
                    "company": user.get("company", ""),
                    "location": user.get("location", ""),
                    "email": user.get("email", ""),
                    "html_url": user.get("html_url", ""),
                },
            }
    except Exception as e:
        return {"success": False, "error": str(e)}

# ═══════════════════════════════════════════════════════════════
# PROFILE ORCHESTRATION (V2 — DB-backed, per-source dynamic)
# ═══════════════════════════════════════════════════════════════

from services.profile_service import ingest_document, resolve_and_save, load_full_profile

@app.post("/api/profile/ingest", tags=["Profile V2"])
async def profile_ingest(
    file: UploadFile = File(...),
    source_type: str = Form(""),
    user_id: str = Form("demo-user-01"),
    user: Optional[dict] = Depends(get_current_user),
):
    """
    Step 1: Upload document → parse → save to DB → return per-source display data.
    """
    ext, content = await read_upload(file, {".pdf", ".docx", ".png", ".jpg", ".jpeg", ".txt"})
    dest = UPLOAD_DIR / f"{uuid.uuid4().hex}{ext}"
    try:
        dest.write_bytes(content)
        return ingest_document(str(dest), file.filename or "document", bind_uid(user, user_id), source_type)
    finally:
        dest.unlink(missing_ok=True)

@app.post("/api/profile/resolve", tags=["Profile V2"])
async def profile_resolve(user_id: str = Form("demo-user-01"), user: Optional[dict] = Depends(get_current_user)):
    """Step 2: Fuse all saved sources → Master Identity."""
    return resolve_and_save(bind_uid(user, user_id))

@app.get("/api/profile/load/{user_id}", tags=["Profile V2"])
async def profile_load(user_id: str, user: Optional[dict] = Depends(get_current_user)):
    """Load everything: master identity + all raw sources."""
    return load_full_profile(bind_uid(user, user_id))

@app.delete("/api/profile/source/{source_id}", tags=["Profile V2"])
async def profile_remove_source(source_id: str, user_id: str, user: Optional[dict] = Depends(get_current_user)):
    from services.local_profile_store import remove_source
    if not remove_source(bind_uid(user, user_id), source_id):
        raise HTTPException(status_code=404, detail="Source not found")
    return {"success": True}

@app.post("/api/profile/github-ingest", tags=["Profile V2"])
async def profile_github_ingest(body: GitHubIngestRequest, user: Optional[dict] = Depends(get_current_user)):
    """Save GitHub OAuth data as a source. Call after /api/auth/github/token."""
    from services.local_profile_store import add_source
    uid = bind_uid(user, body.user_id)
    profile_data = body.profile_data
    try:
        saved = add_source(uid, "github", {
            "_display": {
                "source_type": "github", "file_name": f"@{profile_data.get('login','')}",
                "headline": f"@{profile_data.get('login','')}",
                "repos": profile_data.get("public_repos", 0),
                "followers": profile_data.get("followers", 0),
                "avatar_url": profile_data.get("avatar_url", ""),
                "bio": profile_data.get("bio", ""),
            },
            **profile_data,
        })
        return {"success": True, "profile_id": saved["profile_id"]}
    except Exception as e:
        return {"success": False, "error": str(e)}

# ═══════════════════════════════════════════════════════════════
# CAREER GUIDANCE (MODULE 04)
# ═══════════════════════════════════════════════════════════════

from services.career_service import generate_career_guidance

class CareerRequest(BaseModel):
    fused_profile: dict = Field(default_factory=dict)
    target_role: str = "Senior Software Engineer"
    candidate: dict = Field(default_factory=dict)

@app.post("/api/career/guidance", tags=["Career Guidance"])
async def career_guidance(body: CareerRequest):
    """Generate full career guidance report: skill gaps, salary, certs, roadmap."""
    return generate_career_guidance(
        fused_profile=body.fused_profile if body.fused_profile else None,
        target_role=body.target_role,
        candidate=body.candidate if body.candidate else None,
    )

# ═══════════════════════════════════════════════════════════════
# TRUGEN INTERVIEW (MODULE 07)
# ═══════════════════════════════════════════════════════════════

@app.post("/api/trugen/start", tags=["TruGen Interview"])
async def trugen_start(body: TruGenStartRequest):
    gh = github_profile(body.github_username) if body.github_username else None
    result = start_interview(body.candidate_name, body.job_role, gh, body.skills)
    return {**result, "github_loaded": bool(gh and not gh.get("error"))}

@app.post("/api/trugen/message", tags=["TruGen Interview"])
async def trugen_message(body: TruGenMessageRequest):
    gh = github_profile(body.github_username) if body.github_username else None
    transcript = [*body.transcript, {"role": "user", "text": body.message}]
    return interviewer_reply(transcript, body.candidate_name, body.job_role, gh, body.skills)

@app.post("/api/trugen/evaluate", tags=["TruGen Interview"])
async def trugen_evaluate(body: TruGenEvaluateRequest, user: Optional[dict] = Depends(get_current_user)):
    if not any(turn.get("role") == "user" and (turn.get("text") or turn.get("content")) for turn in body.transcript):
        raise HTTPException(status_code=422, detail="Interview transcript has no candidate answers")
    candidate_id = bind_uid(user, body.candidate_id, fallback="demo-user")
    report = evaluate_interview(body.transcript, body.behavioral_signals, body.job_role, body.candidate_name)
    saved = save_interview(body.interview_id, candidate_id, body.job_id, body.transcript, body.behavioral_signals, report, body.job_role)
    if body.job_id and isinstance(report.get("overall_score"), (int, float)) and not report.get("groq_fallback_used"):
        record_verification_result(candidate_id, "interview", body.job_id, report["overall_score"], True, "Server-evaluated interview", body.job_id)
    return {"report": report, "saved": saved}

@app.get("/api/trugen/interviews/{interview_id}", tags=["TruGen Interview"])
async def trugen_get(interview_id: str):
    row = get_interview(interview_id)
    return row if row else {"error": "Interview not found"}

# ═══════════════════════════════════════════════════════════════
# SKILL VERIFICATION, FRAUDGUARD, RECRUITER, HACKATHON & PITCH
# ═══════════════════════════════════════════════════════════════

class McqGradeRequest(BaseModel):
    skill: str = "python"
    answers: dict[str, int] = Field(default_factory=dict)
    user_id: Optional[str] = None

class ProjectAnalyzeRequest(BaseModel):
    repo_url: str = ""
    description: str = ""

class CodeExecuteRequest(BaseModel):
    language: str = "python3"
    code: str = ""
    user_id: Optional[str] = None
    job_id: Optional[str] = None

class StageUpdateRequest(BaseModel):
    stage: Literal["Discovered", "AI Shortlisted", "TruGen Interviewed", "Hired"]

class PitchAnalyzeRequest(BaseModel):
    deck_name: str = "Pitch Deck"
    file_size: int = 0

@app.get("/api/verification/mcq/{skill}", tags=["Skill Verification"])
async def api_mcq_bank(skill: str):
    return get_mcq_bank(skill)

@app.post("/api/verification/mcq/grade", tags=["Skill Verification"])
async def api_mcq_grade(body: McqGradeRequest, user: Optional[dict] = Depends(get_current_user)):
    return grade_mcq_submission(body.skill, body.answers, bind_uid(user, body.user_id))

@app.get("/api/skill/github/{username}", tags=["Skill Verification"])
async def api_skill_github(username: str):
    return analyze_skill_github(username)

@app.post("/api/skill/analyze-project", tags=["Skill Verification"])
async def api_skill_analyze_project(body: ProjectAnalyzeRequest):
    return analyze_project_repo(body.repo_url, body.description)

@app.post("/api/skill/execute", tags=["Skill Verification"])
async def api_skill_execute(body: CodeExecuteRequest, user: Optional[dict] = Depends(get_current_user)):
    result = execute_sandbox_code(body.language, body.code)
    uid = bind_uid(user, body.user_id)
    if uid and body.job_id and result.get("runner") == "docker":
        from services.local_profile_store import save_code_run
        save_code_run(uid, body.job_id, result)
    return result

@app.post("/api/skill/analyze-code", tags=["Skill Verification"])
async def api_skill_analyze_code(body: CodeExecuteRequest):
    return analyze_code_quality(body.language, body.code)

@app.get("/api/fraud/analyze/{username}", tags=["FraudGuard"])
async def api_fraud_analyze(username: str):
    return get_fraud_forensics(username)

@app.get("/api/recruiter/candidates", tags=["Recruiter Studio"])
async def api_recruiter_candidates(owner_id: str = "demo-user-01", user: Optional[dict] = Depends(get_current_user)):
    return {"candidates": list_recruiter_candidates(bind_uid(user, owner_id))}

@app.patch("/api/recruiter/candidates/{candidate_id}/stage", tags=["Recruiter Studio"])
async def api_recruiter_stage(candidate_id: str, body: StageUpdateRequest, owner_id: str = "demo-user-01", user: Optional[dict] = Depends(get_current_user)):
    updated = update_candidate_stage(candidate_id, body.stage, bind_uid(user, owner_id))
    return {"success": bool(updated), "candidate": updated}

@app.get("/api/hackathon/pipeline", tags=["Hackathon Pipeline"])
async def api_hackathon_pipeline():
    return get_hackathon_pipeline()

@app.post("/api/pitch/analyze", tags=["Pitch Analyzer"])
async def api_pitch_analyze(body: PitchAnalyzeRequest):
    return analyze_pitch_deck(body.deck_name, body.file_size)

@app.post("/api/pitch/analyze-file", tags=["Pitch Analyzer"])
async def api_pitch_analyze_file(file: UploadFile = File(...)):
    _, content = await read_upload(file, {".pdf", ".txt"})
    extracted = ""
    if (file.filename or "").lower().endswith(".pdf"):
        try:
            import io
            import pdfplumber
            with pdfplumber.open(io.BytesIO(content)) as pdf:
                extracted = "\n".join((page.extract_text() or "") for page in pdf.pages)
        except Exception:
            extracted = ""
    if not extracted:
        try:
            extracted = content.decode("utf-8", errors="ignore")
        except Exception:
            extracted = ""
    return analyze_pitch_deck(file.filename or "Pitch Deck", len(content), extracted)

class JobApplyRequest(BaseModel):
    job_id: str = "job-1"
    role_title: str = "Software Engineer"
    company: str = "TalentIQ"
    salary: str = "₹28 LPA"
    location: str = "Bangalore"
    candidate_name: str = "Candidate"
    email: str = "candidate@example.com"
    user_id: str = "demo-user-01"

class JobCreateRequest(BaseModel):
    owner_id: str
    title: str = Field(min_length=3)
    company: str = Field(min_length=2)
    location: str = Field(min_length=2)
    mode: str = "On-site"
    salary: str = "Not specified"
    category: str = "Software"
    skills: list[str] = Field(default_factory=list)
    description: str = ""

@app.get("/api/jobs", tags=["Jobs & Applications"])
async def api_list_jobs():
    return {"jobs": list_jobs()}

@app.post("/api/jobs", tags=["Jobs & Applications"])
async def api_create_job(body: JobCreateRequest, user: Optional[dict] = Depends(get_current_user)):
    owner = bind_uid(user, body.owner_id)
    return {"job": create_job(owner, body.title, body.company, body.location, body.mode, body.salary, body.category, body.skills, body.description)}

@app.post("/api/jobs/apply", tags=["Jobs & Applications"])
async def api_apply_job(body: JobApplyRequest, user: Optional[dict] = Depends(get_current_user)):
    job = next((item for item in list_jobs() if item["id"] == body.job_id), None)
    if job is None:
        raise HTTPException(status_code=404, detail="Job not found")
    record = apply_for_job(job["id"], job["title"], job["company"], job["salary"], job["location"], body.candidate_name, body.email, bind_uid(user, body.user_id))
    return {"success": True, "application": record}

@app.get("/api/applications", tags=["Jobs & Applications"])
async def api_list_applications(user_id: str = "demo-user-01", user: Optional[dict] = Depends(get_current_user)):
    return {"applications": list_applications(bind_uid(user, user_id))}

@app.post("/api/swarm/deliberate", tags=["AI Swarm"])
async def api_swarm_deliberate(candidate_name: str = "Rohan Sharma", user_id: str = "demo-user-01", user: Optional[dict] = Depends(get_current_user)):
    return run_swarm_deliberation(candidate_name, bind_uid(user, user_id))

class VerificationRecordRequest(BaseModel):
    user_id: str = "demo-user-01"
    kind: str = "mcq"
    skill: str = "python"
    score: float = 0.0
    passed: bool = False
    detail: str = ""

@app.post("/api/verification/record", tags=["Skill Verification"])
async def api_verification_record(body: VerificationRecordRequest, user: Optional[dict] = Depends(get_current_user)):
    if os.getenv("APP_ENV", "development").lower() == "production":
        raise HTTPException(status_code=403, detail="Verification results must come from server-side graders")
    return record_verification_result(bind_uid(user, body.user_id), body.kind, body.skill, body.score, body.passed, body.detail)

@app.get("/api/verification/results/{user_id}", tags=["Skill Verification"])
async def api_verification_results(user_id: str, user: Optional[dict] = Depends(get_current_user)):
    return get_verification_results(bind_uid(user, user_id))

# ═══════════════════════════════════════════════════════════════
# VOICE SERVICE ABSTRACTION (SARVAM AI / DEEPGRAM / BROWSER)
# ═══════════════════════════════════════════════════════════════

@app.get("/api/voice/status", tags=["Voice"])
async def api_voice_status():
    return get_voice_status()

@app.post("/api/voice/transcribe", tags=["Voice"])
async def api_voice_transcribe(
    file: UploadFile = File(...),
    language: str = Form("en-IN"),
    provider: str = Form("auto"),
):
    _, content = await read_upload(file, {".wav", ".mp3", ".m4a", ".webm", ".ogg"})
    return transcribe_audio(
        content,
        filename=file.filename or "audio.wav",
        content_type=file.content_type or "audio/wav",
        language=language,
        provider=provider,
    )

# ═══════════════════════════════════════════════════════════════
# HEALTH & UTILITIES
# ═══════════════════════════════════════════════════════════════

@app.get("/api/auth/me", tags=["Session Auth"])
async def api_auth_me(user: Optional[dict] = Depends(get_current_user)):
    """Current session identity for the frontend shell."""
    return {
        "authenticated": bool(user),
        "user": {"id": user["id"], "email": user.get("email", "")} if user else None,
        "supabase_auth_configured": supabase_auth_configured(),
        "require_auth": require_auth_enabled(),
    }

@app.get("/api/health", tags=["System"])
async def health():
    return {
        "status": "healthy",
        "service": "TalentIQ",
        "version": "2.0.0",
        "supabase_configured": bool(os.getenv("SUPABASE_URL") and os.getenv("SUPABASE_ANON_KEY")),
        "auth_configured": supabase_auth_configured(),
        "groq_configured": bool(os.getenv("GROQ_API_KEY")),
        "groq_model": os.getenv("GROQ_MODEL", "").strip() or "llama-3.1-8b-instant",
        "gemini_configured": bool(os.getenv("GEMINI_API_KEY")),
        "voice": get_voice_status(),
        "local_code_exec_enabled": os.getenv("APP_ENV", "development").lower() != "production" and os.getenv("ALLOW_LOCAL_CODE_EXEC", "false").lower() in ("1", "true", "yes"),
    }

if __name__ == "__main__":
    import uvicorn
    print("""\n    ============================================
       TalentIQ Backend API v2.0
       http://127.0.0.1:8000/docs
    ============================================\n""")
    uvicorn.run("main:app", host="127.0.0.1", port=8000, reload=False)
