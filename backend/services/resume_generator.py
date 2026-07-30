from typing import Dict, Any
from datetime import datetime
import json
from backend.services.groq_service import groq_service

def generate_resume_content(profile_data: Dict[str, Any], target_role: str = None) -> Dict[str, Any]:
    system_prompt = "You are an expert ATS-friendly resume writer. Return JSON with keys: summary, experience, projects, skills, education, certifications."
    user_prompt = f"Profile: {json.dumps(profile_data)}\nTarget Role: {target_role}"
    
    fallback_response = {
        "summary": profile_data.get("summary", ""),
        "experience": profile_data.get("experience", []),
        "projects": profile_data.get("projects", []),
        "skills": { "Core": [s["name"] for s in profile_data.get("skills", [])] },
        "education": profile_data.get("education", []),
        "certifications": profile_data.get("certifications", [])
    }
    
    content = groq_service.get_structured_completion(system_prompt, user_prompt, fallback_response)
    return content

def enhance_text(text: str, enhancement_type: str) -> Dict[str, Any]:
    system_prompt = "You are an expert resume editor. Return JSON with keys: original_text, enhanced_text, changes_summary."
    user_prompt = f"Enhance this text ({enhancement_type}): {text}"
    
    fallback_response = {
        "original_text": text,
        "enhanced_text": f"[Enhanced {enhancement_type}] {text}",
        "changes_summary": "Fallback mode: Added enhancement prefix."
    }
    
    return groq_service.get_structured_completion(system_prompt, user_prompt, fallback_response)
