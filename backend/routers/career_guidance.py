"""
AI Career Guidance System — Router
Endpoints:
  GET  /api/career/roles        → Get all role benchmarks & default candidate profile metadata
  POST /api/career/analyze      → Get deep 5-in-1 comparison analysis for a role
  POST /api/career/simulate-gap → Get updated readiness score when simulating skill acquisition
  GET  /api/career/health       → Check service and LLM connection status
"""
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional, List
from backend.services.career_guidance_service import (
    ROLE_BENCHMARKS,
    run_career_guidance_analysis,
    simulate_skill_acquisition
)
from backend.sample_data import SAMPLE_PROFILE

router = APIRouter(prefix="/api/career", tags=["AI Career Guidance System"])


class AnalyzeRequest(BaseModel):
    target_role_id: str
    candidate_profile_override: Optional[dict] = None


class SimulateRequest(BaseModel):
    target_role_id: str
    acquired_skills: List[str]


@router.get("/roles")
async def list_roles():
    """
    Get all pre-seeded role benchmarks and candidate profile metadata.
    """
    try:
        roles_list = []
        for role_id, role in ROLE_BENCHMARKS.items():
            roles_list.append({
                "id": role_id,
                "title": role["title"],
                "category": role["category"],
                "experience_level": role["experience_level"],
                "skills_count": len(role["skills_frequency"])
            })
        return {
            "roles": roles_list,
            "candidate_skills": [s["name"] for s in SAMPLE_PROFILE.get("skills", [])]
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to load roles: {str(e)}")


@router.post("/analyze")
async def analyze_career(req: AnalyzeRequest):
    """
    Unified 5-in-1 career guidance analyzer endpoint.
    """
    try:
        candidate = req.candidate_profile_override or SAMPLE_PROFILE
        analysis = run_career_guidance_analysis(candidate, req.target_role_id)
        return analysis
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Analysis failed: {str(e)}")


@router.post("/simulate-gap")
async def simulate_gap(req: SimulateRequest):
    """
    What-if simulator for skill gap checks.
    """
    if not req.target_role_id:
        raise HTTPException(status_code=400, detail="target_role_id is required.")
    try:
        simulation = simulate_skill_acquisition(req.target_role_id, req.acquired_skills)
        return simulation
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Simulation failed: {str(e)}")


@router.get("/health")
async def health_check():
    """
    Health check for Career Guidance Engine.
    """
    from backend.services.groq_service import groq_service
    return {
        "status": "ok",
        "groq_available": not groq_service.is_fallback,
        "engine": "Skill Gap Alignment v1.0",
        "roles_cached": len(ROLE_BENCHMARKS)
    }
