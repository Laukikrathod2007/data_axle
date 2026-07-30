from fastapi import APIRouter
from backend.models.schemas import (
    ResumeGenerateRequest, ResumeGenerateResponse,
    EnhanceTextRequest, EnhanceTextResponse,
    AtsScoreRequest, AtsScoreResponse
)
from backend.services.resume_generator import generate_resume_content, enhance_text
from backend.services.ats_scorer import score_resume
from backend.sample_data import SAMPLE_PROFILE
from datetime import datetime

router = APIRouter(prefix="/api/resume", tags=["Resume"])

@router.post("/generate", response_model=ResumeGenerateResponse)
async def api_generate_resume(req: ResumeGenerateRequest):
    profile = req.profile_data or SAMPLE_PROFILE
    content = generate_resume_content(profile, req.target_role)
    return ResumeGenerateResponse(
        resume_content=content,
        template=req.template,
        generated_at=datetime.utcnow().isoformat()
    )

@router.post("/enhance-text", response_model=EnhanceTextResponse)
async def api_enhance_text(req: EnhanceTextRequest):
    return enhance_text(req.text, req.enhancement_type)

@router.post("/ats-score", response_model=AtsScoreResponse)
async def api_ats_score(req: AtsScoreRequest):
    return score_resume(req.resume_content, req.target_role, req.target_jd)
