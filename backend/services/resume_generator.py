from typing import Dict, Any
from datetime import datetime
import json
from backend.services.groq_service import groq_service

ENHANCEMENT_INSTRUCTIONS = {
    "ats": "Rewrite the text to be ATS-optimized. Use industry-standard keywords, strong action verbs (Led, Architected, Implemented, Deployed), and include quantifiable metrics where possible. Keep it concise and professional.",
    "quantify": "Rewrite the text to include specific quantifiable metrics: percentages, dollar amounts, user counts, time savings, throughput numbers. If exact numbers aren't known, use realistic professional estimates.",
    "leadership": "Rewrite the text to emphasize leadership qualities: team management, mentoring, cross-functional collaboration, strategic decision-making, and ownership of outcomes.",
    "senior": "Rewrite the text using senior/staff engineer language: architectural decisions, system design, scalability considerations, technical strategy, and cross-team impact.",
    "recruiter": "Rewrite the text to be recruiter-friendly: crisp bullet points, power verbs at the start, scannable format, clear impact statements. Make it immediately impressive at a glance.",
    "grammar": "Improve the grammar, clarity, and professional tone of the text. Fix any awkward phrasing, tighten sentences, and polish the prose while preserving the original meaning."
}


def generate_resume_content(profile_data: Dict[str, Any], target_role: str = None) -> Dict[str, Any]:
    system_prompt = """You are an expert ATS-friendly resume writer. Given a candidate profile and optional target role, generate optimized resume content.
Return JSON with these keys:
- summary: A 3-4 sentence professional summary highlighting key strengths
- experience: Array of work experience objects with company, role, highlights
- projects: Array of project objects with name, description, tech, impact
- skills: Object with categorized skill groups (e.g. {"Core": [...], "Tools": [...]})
- education: Array of education entries
- certifications: Array of certification entries"""

    user_prompt = f"Profile: {json.dumps(profile_data)}\nTarget Role: {target_role or 'General'}"

    fallback_response = {
        "summary": profile_data.get("summary", ""),
        "experience": profile_data.get("experience", []),
        "projects": profile_data.get("projects", []),
        "skills": {"Core": [s["name"] for s in profile_data.get("skills", [])]},
        "education": profile_data.get("education", []),
        "certifications": profile_data.get("certifications", [])
    }

    content = groq_service.get_structured_completion(system_prompt, user_prompt, fallback_response)
    return content


def enhance_text(text: str, enhancement_type: str) -> Dict[str, Any]:
    specific_instruction = ENHANCEMENT_INSTRUCTIONS.get(enhancement_type, ENHANCEMENT_INSTRUCTIONS["grammar"])

    system_prompt = f"""You are an expert resume editor and professional writer.

TASK: {specific_instruction}

CRITICAL RULES:
1. Return ONLY the improved text in the "enhanced_text" field
2. Do NOT add any prefixes, tags, brackets, or labels like [Enhanced], [ATS], etc.
3. Do NOT wrap the text in quotes or add metadata
4. The enhanced_text must be clean, ready-to-use resume text
5. Keep the same general meaning but improve it significantly
6. Make it sound professional and impactful

Return JSON with exactly these keys:
- original_text: the original input text unchanged
- enhanced_text: the improved version (NO prefixes or tags)
- changes_summary: brief description of what was changed"""

    user_prompt = f"Improve this resume text:\n\n{text}"

    # Fallback: return the text as-is with minor cleanup, NO prefix tags
    cleaned_text = text.strip()
    if cleaned_text and not cleaned_text.endswith('.'):
        cleaned_text = cleaned_text + '.'

    fallback_response = {
        "original_text": text,
        "enhanced_text": cleaned_text,
        "changes_summary": "Minor formatting cleanup applied."
    }

    return groq_service.get_structured_completion(system_prompt, user_prompt, fallback_response)
