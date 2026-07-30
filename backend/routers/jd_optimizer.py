from fastapi import APIRouter
from backend.models.schemas import JdAnalyzeRequest, JdAnalyzeResponse, JdOptimizeRequest, JdOptimizeResponse
from backend.services.jd_analyzer import analyze_jd, optimize_resume
from backend.sample_data import SAMPLE_PROFILE

router = APIRouter(prefix="/api/jd", tags=["JD Optimizer"])

@router.post("/analyze", response_model=JdAnalyzeResponse)
async def api_analyze_jd(req: JdAnalyzeRequest):
    skills = [s["name"] for s in SAMPLE_PROFILE.get("skills", [])]
    return analyze_jd(req.job_description, skills)

@router.post("/optimize-resume", response_model=JdOptimizeResponse)
async def api_optimize_resume(req: JdOptimizeRequest):
    return optimize_resume(req.job_description, req.current_resume_content)
