from fastapi import APIRouter, UploadFile, File
from backend.models.schemas import (
    ResumeGenerateRequest, ResumeGenerateResponse,
    EnhanceTextRequest, EnhanceTextResponse,
    AtsScoreRequest, AtsScoreResponse
)
from backend.services.resume_generator import generate_resume_content, enhance_text
from backend.services.ats_scorer import score_resume
from backend.services.groq_service import groq_service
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

@router.post("/parse-pdf")
async def api_parse_pdf(file: UploadFile = File(...)):
    """Parse an uploaded PDF/text resume file and extract structured data using AI."""
    try:
        content_bytes = await file.read()
        # Try to extract text from the file
        raw_text = ""
        
        # For PDF files, try basic text extraction
        if file.filename and file.filename.lower().endswith('.pdf'):
            # Simple PDF text extraction: look for text between stream markers
            try:
                text_parts = []
                decoded = content_bytes.decode('latin-1', errors='ignore')
                # Extract readable ASCII text segments
                import re
                text_segments = re.findall(r'[A-Za-z0-9@.,;:\-+/()&$%#! ]{10,}', decoded)
                raw_text = ' '.join(text_segments)
            except Exception:
                raw_text = content_bytes.decode('utf-8', errors='ignore')
        else:
            # For .txt, .doc, etc. - try direct decode
            raw_text = content_bytes.decode('utf-8', errors='ignore')
        
        if not raw_text.strip():
            return {"success": False, "error": "Could not extract text from file. Please try a .txt or plain text resume.", "profile": None}
        
        # Use AI to parse the raw text into structured profile data
        system_prompt = """You are an expert resume parser. Extract structured information from the raw resume text.

Return JSON with exactly these keys:
- name: Full name of the candidate
- title: Professional title/headline
- email: Email address (or empty string)
- phone: Phone number (or empty string)
- location: Location (or empty string)
- summary: Professional summary (2-3 sentences)
- skills: Array of {name, level, status} objects. level is 50-95 estimate. status is "verified" for clearly demonstrated skills, "suggested" for mentioned ones
- experience: Array of {id, company, role, startDate, endDate, techStack, highlights} objects. highlights is array of bullet strings
- projects: Array of {id, name, description, tech, stars, impact} objects
- education: Array of {institution, degree, year, gpa} objects
- certifications: Array of {name, issuer, date, verified} objects"""

        user_prompt = f"Parse this resume text into structured JSON:\n\n{raw_text[:4000]}"

        fallback = {
            "name": "Imported Candidate",
            "title": "Software Engineer",
            "email": "",
            "phone": "",
            "location": "",
            "summary": raw_text[:200] if raw_text else "Professional with relevant experience.",
            "skills": [],
            "experience": [],
            "projects": [],
            "education": [],
            "certifications": []
        }

        parsed = groq_service.get_structured_completion(system_prompt, user_prompt, fallback)
        return {"success": True, "error": None, "profile": parsed}
        
    except Exception as e:
        return {"success": False, "error": str(e), "profile": None}
