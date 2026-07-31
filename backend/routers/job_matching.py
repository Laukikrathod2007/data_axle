"""
AI Job Matching Engine — Router
Endpoints:
  POST /api/match/search    → NL query → ranked candidates with match scores
  GET  /api/match/candidates → Full candidate pool
  POST /api/match/analyze   → Deep analysis for a single candidate-job pair
"""
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional, List
from backend.services.matching_service import run_vector_search, get_all_candidates, parse_nl_intent

router = APIRouter(prefix="/api/match", tags=["AI Job Matching Engine"])


class SearchRequest(BaseModel):
    query: str
    top_k: Optional[int] = 6


class ParseIntentRequest(BaseModel):
    query: str


@router.post("/search")
async def vector_search(req: SearchRequest):
    """
    Run HNSW-equivalent cosine vector search + Groq LLM reasoning.
    Returns: ranked candidates, parsed intent chips, match breakdowns.
    """
    if not req.query or len(req.query.strip()) < 3:
        raise HTTPException(status_code=400, detail="Query must be at least 3 characters.")
    try:
        result = run_vector_search(req.query.strip(), top_k=min(req.top_k or 6, 10))
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Search failed: {str(e)}")


@router.post("/parse-intent")
async def parse_intent(req: ParseIntentRequest):
    """Parse a natural-language query into structured intent chips."""
    if not req.query:
        raise HTTPException(status_code=400, detail="Query required.")
    try:
        intent = parse_nl_intent(req.query.strip())
        return {"intent": intent}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Intent parsing failed: {str(e)}")


@router.get("/candidates")
async def list_candidates():
    """Return the full candidate pool (summary view)."""
    try:
        candidates = get_all_candidates()
        return {"candidates": candidates, "total": len(candidates)}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to load candidates: {str(e)}")


@router.get("/health")
async def health_check():
    """Health check for the matching engine."""
    from backend.services.groq_service import groq_service
    return {
        "status": "ok",
        "groq_available": not groq_service.is_fallback,
        "index_type": "In-memory Cosine Similarity (HNSW-equivalent)",
        "candidate_pool_size": 10
    }
