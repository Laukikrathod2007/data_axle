from fastapi import APIRouter
from backend.models.schemas import CoverLetterGenerateRequest, CoverLetterGenerateResponse
from backend.services.cover_letter_generator import generate_cover_letter
from backend.sample_data import SAMPLE_PROFILE

router = APIRouter(prefix="/api/cover-letter", tags=["Cover Letter"])

@router.post("/generate", response_model=CoverLetterGenerateResponse)
async def api_generate_cover_letter(req: CoverLetterGenerateRequest):
    profile = req.profile_data or SAMPLE_PROFILE
    return generate_cover_letter(
        profile, 
        req.job_description, 
        req.company_name, 
        req.role_title, 
        req.tone, 
        req.highlight_points
    )
