import json
from typing import Dict, Any, List
from backend.services.groq_service import groq_service

def generate_cover_letter(profile_data: Dict[str, Any], jd: str, company: str, role: str, tone: str, highlights: List[str]) -> Dict[str, Any]:
    system_prompt = "You are an expert cover letter writer. Return JSON with: cover_letter_text, profile_references (list of {text_snippet, source_type, source_detail}), word_count, tone_used."
    user_prompt = f"Profile: {json.dumps(profile_data)}\nJD: {jd}\nCompany: {company}\nRole: {role}\nTone: {tone}\nHighlights: {highlights}"
    
    fallback_response = {
        "cover_letter_text": f"Dear Hiring Manager at {company},\n\nI am excited to apply for the {role} position. Given my background, especially {highlights[0] if highlights else 'my experience'}, I am a great fit.\n\nBest,\n{profile_data.get('name', 'Candidate')}",
        "profile_references": [{"text_snippet": "my experience", "source_type": "experience", "source_detail": "General"}],
        "word_count": 50,
        "tone_used": tone
    }
    
    return groq_service.get_structured_completion(system_prompt, user_prompt, fallback_response)
