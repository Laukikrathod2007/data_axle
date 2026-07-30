import json
from typing import Dict, Any
from backend.services.groq_service import groq_service

def analyze_jd(jd: str, profile_skills: list = None) -> Dict[str, Any]:
    system_prompt = "You are an expert technical recruiter. Analyze JD and extract requirements. Return JSON with: requirements (list of {skill, importance, match_status, evidence}), match_score (int), gaps (list of {skill, suggestion})."
    user_prompt = f"JD: {jd}\nProfile Skills: {profile_skills}"
    
    fallback_response = {
        "requirements": [{"skill": "Python", "importance": "high", "match_status": "matched", "evidence": "Resume"}],
        "match_score": 80,
        "gaps": [{"skill": "Docker", "suggestion": "Add a small project using Docker."}]
    }
    
    return groq_service.get_structured_completion(system_prompt, user_prompt, fallback_response)

def optimize_resume(jd: str, current_resume: Dict[str, Any]) -> Dict[str, Any]:
    system_prompt = "You are an expert resume optimizer. Return JSON with: optimized_content, changes (list of {section, original, optimized, change_type}), match_score_before, match_score_after."
    user_prompt = f"JD: {jd}\nCurrent Resume: {json.dumps(current_resume)}"
    
    fallback_response = {
        "optimized_content": current_resume,
        "changes": [{"section": "summary", "original": "Developer", "optimized": "Optimized Developer", "change_type": "modification"}],
        "match_score_before": 70,
        "match_score_after": 85
    }
    
    return groq_service.get_structured_completion(system_prompt, user_prompt, fallback_response)
