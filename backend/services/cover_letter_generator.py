import json
from typing import Dict, Any, List
from backend.services.groq_service import groq_service


def generate_cover_letter(profile_data: Dict[str, Any], jd: str, company: str, role: str, tone: str, highlights: List[str]) -> Dict[str, Any]:
    # Build a rich context string from the profile
    name = profile_data.get("name", "the candidate")
    title = profile_data.get("title", "Software Engineer")
    summary = profile_data.get("summary", "")
    
    # Extract experience highlights
    exp_details = ""
    for exp in profile_data.get("experience", []):
        exp_details += f"\n- {exp.get('role', '')} at {exp.get('company', '')} ({exp.get('start_date', exp.get('startDate', ''))} to {exp.get('end_date', exp.get('endDate', ''))})"
        for h in exp.get("highlights", [])[:3]:
            exp_details += f"\n  • {h}"
    
    # Extract skills
    skills_list = [s.get("name", s) if isinstance(s, dict) else str(s) for s in profile_data.get("skills", [])]
    skills_str = ", ".join(skills_list[:12])
    
    # Extract projects
    proj_details = ""
    for proj in profile_data.get("projects", []):
        proj_details += f"\n- {proj.get('name', '')}: {proj.get('description', '')} (Impact: {proj.get('impact', 'N/A')})"
    
    # Extract certifications
    certs = [c.get("name", "") for c in profile_data.get("certifications", [])]
    certs_str = ", ".join(certs) if certs else "None listed"

    tone_instructions = {
        "professional": "Use a formal, polished, and professional tone. Be respectful and structured.",
        "confident": "Use a bold, assertive, and confident tone. Emphasize strong achievements and leadership.",
        "friendly": "Use a warm, approachable, and enthusiastic tone. Show genuine excitement about the opportunity."
    }
    tone_instruction = tone_instructions.get(tone, tone_instructions["professional"])

    system_prompt = f"""You are an expert cover letter writer who creates compelling, personalized cover letters.

CRITICAL REQUIREMENTS:
1. Write a FULL professional cover letter of 300-400 words (4-5 paragraphs)
2. {tone_instruction}
3. Address it to "Dear Hiring Manager at [company]" 
4. Reference SPECIFIC skills, projects, and achievements from the candidate's profile
5. Connect the candidate's experience directly to the job description requirements
6. Include a strong opening hook, detailed body paragraphs, and confident closing
7. Do NOT use generic filler - every sentence must add value
8. Mention at least 2-3 specific technical skills that match the JD
9. Reference at least 1 specific project or achievement with metrics

Return JSON with exactly these keys:
- cover_letter_text: The full cover letter text (300-400 words, multiple paragraphs)
- profile_references: Array of objects with text_snippet, source_type, source_detail (cite 3-5 specific facts from the profile used in the letter)
- word_count: Integer word count of the cover letter
- tone_used: The tone style used"""

    user_prompt = f"""Write a cover letter for this candidate:

CANDIDATE: {name} — {title}
SUMMARY: {summary}

EXPERIENCE:{exp_details}

KEY SKILLS: {skills_str}

PROJECTS:{proj_details}

CERTIFICATIONS: {certs_str}

TARGET COMPANY: {company}
TARGET ROLE: {role}
TONE: {tone}
JOB DESCRIPTION:
{jd}

Write the complete cover letter now."""

    # Proper multi-paragraph fallback
    fallback_letter = f"""Dear Hiring Manager at {company},

I am writing to express my strong interest in the {role} position at {company}. As a {title} with extensive experience in {skills_str[:80]}, I am confident that my technical expertise and proven track record make me an excellent fit for this role.

{f'In my current role, I have {profile_data.get("experience", [{}])[0].get("highlights", ["delivered impactful software solutions"])[0].lower() if profile_data.get("experience") else "developed robust software solutions"}.' if profile_data.get("experience") else 'Throughout my career, I have consistently delivered high-quality software solutions.'}

{f'One of my most notable projects is {profile_data.get("projects", [{}])[0].get("name", "a significant technical project")} — {profile_data.get("projects", [{}])[0].get("description", "a complex engineering initiative")}. This project achieved {profile_data.get("projects", [{}])[0].get("impact", "measurable business outcomes")}.' if profile_data.get("projects") else 'I have led several projects that demonstrated my ability to solve complex technical challenges.'}

My technical skill set includes {skills_str}, which directly aligns with the requirements outlined in your job description. {f'I also hold certifications including {certs_str}, further validating my expertise.' if certs and certs[0] else ''}

I am excited about the opportunity to bring my experience and passion for technology to {company}. I would welcome the chance to discuss how my background and skills can contribute to your team's success.

Thank you for your time and consideration. I look forward to hearing from you.

Sincerely,
{name}"""

    word_count = len(fallback_letter.split())

    # Build references from actual profile data
    refs = []
    if profile_data.get("projects"):
        refs.append({
            "text_snippet": profile_data["projects"][0].get("name", "Project"),
            "source_type": "project",
            "source_detail": f"GitHub ({profile_data['projects'][0].get('stars', 0)} stars)"
        })
    if profile_data.get("experience"):
        refs.append({
            "text_snippet": profile_data["experience"][0].get("highlights", [""])[0][:60],
            "source_type": "experience",
            "source_detail": f"{profile_data['experience'][0].get('company', 'Company')}"
        })
    if skills_list:
        refs.append({
            "text_snippet": ", ".join(skills_list[:3]),
            "source_type": "skills",
            "source_detail": "Verified profile skills"
        })
    if not refs:
        refs.append({"text_snippet": "candidate experience", "source_type": "experience", "source_detail": "Profile"})

    fallback_response = {
        "cover_letter_text": fallback_letter,
        "profile_references": refs,
        "word_count": word_count,
        "tone_used": tone
    }

    return groq_service.get_structured_completion(system_prompt, user_prompt, fallback_response)
