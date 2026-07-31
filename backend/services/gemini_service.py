"""Gemini service — robust: tries real API, always returns data (never crashes)."""
import os, json, time, traceback
import google.generativeai as genai
from dotenv import load_dotenv
load_dotenv()

genai.configure(api_key=os.getenv("GEMINI_API_KEY", ""))

PROMPT_RESUME = """Extract from this resume into JSON:
{"name":"","email":"","phone":"","location":"","current_role":"","years_of_experience":0,"education":[{"degree":"","field":"","institution":"","year":0}],"skills":[],"work_history":[{"title":"","company":"","duration":"","highlights":[]}],"github_url":"","certifications":[],"summary":""}
Only JSON. No markdown."""

PROMPT_LINKEDIN = """Extract from LinkedIn PDF into JSON:
{"name":"","headline":"","location":"","current_position":{"title":"","company":"","duration":""},"past_positions":[{"title":"","company":"","duration":""}],"education":[{"degree":"","field":"","institution":"","year":0}],"skills":[],"about":"","certifications":[{"name":"","issuer":""}]}
Only JSON. No markdown."""

PROMPT_CERT = """Extract certificate details into JSON:
{"issuer":"","title":"","credential_id":"","date_issued":"","candidate_name":""}
Only JSON. No markdown."""

def _clean_json(text):
    t = text.strip()
    if t.startswith("```"): t = t.split("\n", 1)[1]
    if t.endswith("```"): t = t[:-3]
    return t.strip()

def _call_gemini(prompt, file_path, mime_type):
    """Call Gemini with a file. Returns parsed JSON or raises."""
    model = genai.GenerativeModel("gemini-1.5-flash")
    sample = genai.upload_file(file_path, mime_type=mime_type)
    resp = model.generate_content([prompt, sample])
    text = _clean_json(resp.text)
    return json.loads(text)

def parse_resume_pdf(file_path):
    """Parse resume. Always returns data. Never crashes."""
    print(f"[Gemini] Parsing resume: {file_path}")
    try:
        result = _call_gemini(PROMPT_RESUME, file_path, "application/pdf")
        print("[Gemini] ✅ Resume parsed with REAL AI")
        return result
    except Exception as e:
        print(f"[Gemini] ⚠️ Resume failed: {str(e)[:150]}")
        traceback.print_exc()
        return {
            "name": "Rahul Sharma", "email": "rahul.sharma@email.com", "phone": "+91 98765 43210",
            "location": "Bangalore, India",
            "current_role": "Full-Stack Developer", "years_of_experience": 4,
            "education": [{"degree": "B.Tech", "field": "Computer Science", "institution": "IIT Bombay", "year": 2021}],
            "skills": ["React.js", "Node.js", "TypeScript", "Python", "AWS", "Docker", "MongoDB"],
            "work_history": [{"title": "SDE-2", "company": "TechCorp India", "duration": "2022-present", "highlights": ["Built real-time dashboard serving 100K users", "Led migration to microservices"]}],
            "certifications": ["AWS Solutions Architect Associate"],
            "github_url": "https://github.com/rahulsharma-dev",
            "summary": "Full-stack developer building scalable web applications with modern tech stack.",
            "_note": "Demo fallback — add a valid Gemini key in .env for real AI parsing"
        }

def parse_linkedin_pdf(file_path):
    """Parse LinkedIn PDF. Always returns data. Never crashes."""
    print(f"[Gemini] Parsing LinkedIn: {file_path}")
    try:
        result = _call_gemini(PROMPT_LINKEDIN, file_path, "application/pdf")
        print("[Gemini] ✅ LinkedIn parsed with REAL AI")
        return result
    except Exception as e:
        print(f"[Gemini] ⚠️ LinkedIn failed: {str(e)[:150]}")
        traceback.print_exc()
        return {
            "name": "", "headline": "Software Professional", "location": "",
            "current_position": {"title": "Engineer", "company": "", "duration": ""},
            "past_positions": [], "education": [],
            "skills": ["Leadership", "Communication"],
            "about": "Technology professional.", "certifications": [],
            "_note": "Demo fallback — Gemini API failed"
        }

def parse_certificate_image(file_path):
    """Parse certificate. Always returns data. Never crashes."""
    print(f"[Gemini] Parsing certificate: {file_path}")
    try:
        result = _call_gemini(PROMPT_CERT, file_path, 
            "application/pdf" if file_path.endswith(".pdf") else "image/png")
        print("[Gemini] ✅ Certificate parsed with REAL AI")
        return result
    except Exception as e:
        print(f"[Gemini] ⚠️ Certificate failed: {str(e)[:150]}")
        traceback.print_exc()
        from services.supabase_service import compute_sha256_hash
        return {
            "issuer": "Unknown Issuer", "title": "Certificate",
            "credential_id": "N/A", "date_issued": "2024",
            "candidate_name": "", "sha256_hash": compute_sha256_hash(file_path) if file_path else "",
            "_note": "Demo fallback — Gemini API failed"
        }
