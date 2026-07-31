"""
Resume Pipeline — production-grade document processing with multi-LLM fallback.

Pipeline:
  PDF/DOCX/Image → Text Extraction → Section ID → LLM Parsing → Normalized JSON → Candidate Profile

Free-tier friendly: uses PyPDF2/pdfplumber (text), python-docx, PIL.
LLM fallback chain: Gemini-1 → Gemini-2 → Groq-1 → Groq-2 → local heuristic.
"""
import os
import json
import re
import io
import time
import traceback
import uuid
from pathlib import Path
from typing import Optional

from dotenv import load_dotenv

load_dotenv()

UPLOAD_DIR = Path(__file__).resolve().parent.parent / "uploads"
UPLOAD_DIR.mkdir(exist_ok=True)

# ═══════════════════════════════════════════════════════════════
# TEXT EXTRACTION (free, no API key needed)
# ═══════════════════════════════════════════════════════════════

def extract_text_from_pdf(file_path: str) -> str:
    """Extract text from PDF. Tries pdfplumber first, then PyPDF2."""
    # Method 1: pdfplumber (best layout)
    try:
        import pdfplumber
        text_parts = []
        with pdfplumber.open(file_path) as pdf:
            for page in pdf.pages:
                t = page.extract_text()
                if t:
                    text_parts.append(t)
        result = "\n\n".join(text_parts)
        if len(result.strip()) > 100:
            print(f"[Pipeline] pdfplumber extracted {len(result)} chars")
            return result
    except Exception as e:
        print(f"[Pipeline] pdfplumber failed: {e}")

    # Method 2: PyPDF2 (widely available)
    try:
        from PyPDF2 import PdfReader
        reader = PdfReader(file_path)
        text_parts = [page.extract_text() or "" for page in reader.pages]
        result = "\n\n".join(text_parts)
        if len(result.strip()) > 50:
            print(f"[Pipeline] PyPDF2 extracted {len(result)} chars")
            return result
    except Exception as e:
        print(f"[Pipeline] PyPDF2 failed: {e}")

    raise ValueError("Unable to extract text from PDF — file may be scanned/image-only.")


def extract_text_from_docx(file_path: str) -> str:
    """Extract text from DOCX."""
    import docx
    doc = docx.Document(file_path)
    paragraphs = [p.text for p in doc.paragraphs if p.text.strip()]
    # Also extract tables
    for table in doc.tables:
        for row in table.rows:
            row_text = " | ".join(cell.text.strip() for cell in row.cells if cell.text.strip())
            if row_text:
                paragraphs.append(row_text)
    result = "\n".join(paragraphs)
    print(f"[Pipeline] DOCX extracted {len(result)} chars")
    return result


def extract_text_from_image(file_path: str) -> str:
    """
    Image → OCR via Gemini Vision API (free tier).
    Returns raw extracted text.
    """
    # We'll handle this via Gemini Vision in the LLM parse step
    # For pure OCR, we try to use the Gemini API directly
    try:
        import google.generativeai as genai
    except ImportError:
        raise ValueError("google-generativeai not installed")

    # Try all Gemini keys
    keys = [
        os.getenv("GEMINI_API_KEY", ""),
        os.getenv("GEMINI_API_KEY_2", ""),
    ]
    keys = [k for k in keys if k]

    if not keys:
        raise ValueError("No Gemini API key configured — image OCR unavailable")

    for idx, key in enumerate(keys):
        try:
            genai.configure(api_key=key)
            model = genai.GenerativeModel("gemini-1.5-flash")
            sample = genai.upload_file(file_path, mime_type="image/png" if file_path.endswith(".png") else "image/jpeg")
            resp = model.generate_content([
                "Extract ALL visible text from this image. Output the raw text only, no commentary.",
                sample,
            ])
            text = resp.text.strip()
            if len(text) > 20:
                print(f"[Pipeline] Gemini Vision OCR key #{idx+1}: {len(text)} chars")
                return text
        except Exception as e:
            print(f"[Pipeline] Gemini key #{idx+1} failed: {str(e)[:100]}")

    raise ValueError("All Gemini keys failed for image OCR")


def extract_text(file_path: str) -> str:
    """Router: choose extraction method by file extension."""
    ext = Path(file_path).suffix.lower()
    if ext == ".pdf":
        return extract_text_from_pdf(file_path)
    elif ext in (".docx", ".doc"):
        return extract_text_from_docx(file_path)
    elif ext in (".png", ".jpg", ".jpeg", ".webp", ".bmp"):
        return extract_text_from_image(file_path)
    elif ext == ".txt":
        return Path(file_path).read_text(encoding="utf-8", errors="ignore")
    else:
        raise ValueError(f"Unsupported file type: {ext}")


# ═══════════════════════════════════════════════════════════════
# SECTION IDENTIFICATION (heuristic, free)
# ═══════════════════════════════════════════════════════════════

SECTION_PATTERNS = {
    "education": re.compile(
        r"(?i)^\s*(education|academic|qualification|university|college|degree|institute)", re.MULTILINE
    ),
    "experience": re.compile(
        r"(?i)^\s*(experience|work|employment|professional|career|internship|employment\s+history)", re.MULTILINE
    ),
    "skills": re.compile(
        r"(?i)^\s*(skills?|technical\s+skills?|core\s+competenc|technologies|programming|languages?\s*$|tools?\s*$)", re.MULTILINE
    ),
    "projects": re.compile(
        r"(?i)^\s*(projects?|personal\s+projects?|portfolio|open\s+source)", re.MULTILINE
    ),
    "certifications": re.compile(
        r"(?i)^\s*(certifications?|certificates?|credentials?|licenses?)", re.MULTILINE
    ),
    "summary": re.compile(
        r"(?i)^\s*(summary|objective|profile|about\s+me|professional\s+summary)", re.MULTILINE
    ),
    "contact": re.compile(
        r"(?i)^\s*(contact|personal\s+info|details)", re.MULTILINE
    ),
}

SKILL_KEYWORDS = {
    # Languages
    "Python", "JavaScript", "TypeScript", "Java", "C++", "C#", "Go", "Rust", "Ruby",
    "PHP", "Swift", "Kotlin", "Scala", "Dart", "R", "MATLAB", "Perl", "Lua", "Haskell",
    "Clojure", "Elixir", "Erlang", "Bash", "Shell", "SQL", "PL/SQL", "T-SQL",
    # Frontend
    "React", "React.js", "React Native", "Next.js", "Vue", "Vue.js", "Angular",
    "AngularJS", "Svelte", "jQuery", "Redux", "MobX", "Zustand", "HTML", "HTML5",
    "CSS", "CSS3", "SCSS", "SASS", "Less", "Tailwind CSS", "Bootstrap", "Material-UI",
    "Ant Design", "Chakra UI", "Webpack", "Vite", "Babel", "ESLint", "Prettier",
    # Backend
    "Node.js", "Node", "Express", "Django", "Flask", "FastAPI", "Spring", "Spring Boot",
    "Hibernate", ".NET", "ASP.NET", "Laravel", "Ruby on Rails", "Phoenix", "GraphQL",
    "REST", "RESTful", "SOAP", "gRPC", "WebSocket", "JWT", "OAuth",
    # Cloud & DevOps
    "AWS", "Amazon Web Services", "Azure", "GCP", "Google Cloud", "Docker", "Kubernetes",
    "k8s", "Terraform", "Ansible", "Puppet", "Chef", "Jenkins", "GitHub Actions",
    "GitLab CI", "CircleCI", "Travis CI", "ArgoCD", "Helm", "Prometheus", "Grafana",
    "ELK", "Elasticsearch", "Logstash", "Kibana", "Datadog", "New Relic",
    # Data
    "PostgreSQL", "MySQL", "MongoDB", "Redis", "DynamoDB", "Cassandra", "Neo4j",
    "Snowflake", "BigQuery", "Redshift", "Oracle", "SQL Server", "SQLite", "Firebase",
    "Supabase", "Pinecone", "Weaviate", "Milvus",
    # ML/AI
    "Machine Learning", "Deep Learning", "NLP", "Computer Vision", "TensorFlow",
    "PyTorch", "Keras", "scikit-learn", "Pandas", "NumPy", "SciPy", "OpenCV",
    "Hugging Face", "LangChain", "LlamaIndex", "MLflow", "Kubeflow",
    # Other
    "Git", "GitHub", "GitLab", "Bitbucket", "Jira", "Confluence", "Agile", "Scrum",
    "Kanban", "Linux", "Unix", "Windows Server", "Nginx", "Apache", "Microservices",
    "System Design", "Data Structures", "Algorithms", "OOP", "Functional Programming",
}


def identify_sections(raw_text: str) -> dict:
    """Heuristic section splitter — free, no LLM needed."""
    lines = raw_text.split("\n")
    sections = {
        "header": [],
        "education": [],
        "experience": [],
        "skills": [],
        "projects": [],
        "certifications": [],
        "summary": [],
        "contact": [],
        "other": [],
    }
    current_section = "header"

    for line in lines:
        stripped = line.strip()
        if not stripped:
            continue

        # Check if this line starts a new section
        matched = False
        for sec_name, pattern in SECTION_PATTERNS.items():
            if pattern.match(stripped):
                current_section = sec_name
                matched = True
                break

        if not matched:
            sections[current_section].append(stripped)

    # Collapse sections
    return {k: "\n".join(v) for k, v in sections.items() if v}


def extract_skills_heuristic(text: str) -> list[str]:
    """Extract known skill keywords from text — free, no LLM."""
    found = set()
    text_lower = text.lower()
    for skill in SKILL_KEYWORDS:
        if skill.lower() in text_lower:
            found.add(skill)
    return sorted(found, key=lambda s: text_lower.index(s.lower()))


# ═══════════════════════════════════════════════════════════════
# LLM PARSERS (multi-provider fallback)
# ═══════════════════════════════════════════════════════════════

RESUME_PARSE_PROMPT = """You are a resume parser. Extract structured information from this resume text into JSON.

Rules:
- Extract what EXISTS only — do not fabricate missing fields.
- "years_of_experience" should be an integer.
- "skills" should be individual skills (not phrases like "team management and leadership" — split them).
- "education" is an array of {degree, field, institution, year}.
- "work_history" is an array of {title, company, duration, highlights: [string]}.
- "projects" is an array of {name, description, technologies, url (if present)}.
- If a GitHub/LinkedIn URL is found, include it in "github_url" / "linkedin_url".
- "certifications" is an array of {name, issuer}.

OUTPUT ONLY VALID JSON (no markdown, no commentary):
{
  "name": "",
  "email": "",
  "phone": "",
  "location": "",
  "current_role": "",
  "years_of_experience": 0,
  "education": [],
  "skills": [],
  "work_history": [],
  "projects": [],
  "certifications": [],
  "github_url": "",
  "linkedin_url": "",
  "summary": ""
}"""


def _call_groq_for_resume(text: str, api_key: str) -> dict:
    """Call Groq LLM for resume parsing."""
    from groq import Groq
    client = Groq(api_key=api_key)
    r = client.chat.completions.create(
        model="llama-3.3-70b-versatile",
        messages=[
            {"role": "system", "content": RESUME_PARSE_PROMPT},
            {"role": "user", "content": text[:8000]},
        ],
        temperature=0.1,
        max_tokens=2048,
    )
    raw = r.choices[0].message.content.strip()
    if raw.startswith("```"):
        raw = raw.split("\n", 1)[1] if "\n" in raw else raw[3:]
    if raw.endswith("```"):
        raw = raw[:-3]
    return json.loads(raw.strip())


def _call_gemini_for_resume(text: str, api_key: str) -> dict:
    """Call Gemini for resume parsing."""
    import google.generativeai as genai
    genai.configure(api_key=api_key)
    model = genai.GenerativeModel("gemini-1.5-flash")
    resp = model.generate_content([
        RESUME_PARSE_PROMPT,
        text[:12000],
    ])
    raw = resp.text.strip()
    if raw.startswith("```"):
        raw = raw.split("\n", 1)[1] if "\n" in raw else raw[3:]
    if raw.endswith("```"):
        raw = raw[:-3]
    return json.loads(raw.strip())


def _fallback_heuristic_parse(text: str) -> dict:
    """Last-resort heuristic parser — no API needed."""
    # Email
    email_match = re.search(r"[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}", text)
    # Phone (Indian/international)
    phone_match = re.search(r"(\+?\d{1,3}[-.\s]?)?\(?\d{2,4}\)?[-.\s]?\d{3,4}[-.\s]?\d{3,4}", text)
    # Name: first line heuristic
    lines = [l.strip() for l in text.split("\n") if l.strip()]
    name = lines[0] if lines else ""

    skills = extract_skills_heuristic(text)

    return {
        "name": name or "",
        "email": email_match.group(0) if email_match else "",
        "phone": phone_match.group(0) if phone_match else "",
        "location": "",
        "current_role": "",
        "years_of_experience": 0,
        "education": [],
        "skills": skills,
        "work_history": [],
        "projects": [],
        "certifications": [],
        "github_url": "",
        "linkedin_url": "",
        "summary": "",
        "_parse_method": "heuristic",
    }


def parse_resume_with_llm(text: str) -> dict:
    """
    Try parsing with multiple LLM providers in fallback order.
    Returns parsed JSON + metadata about which provider was used.
    """
    providers = []

    # Groq keys
    groq_keys = [
        os.getenv("GROQ_API_KEY", ""),
        os.getenv("GROQ_API_KEY_2", ""),
    ]
    groq_keys = [k for k in groq_keys if k]

    # Gemini keys
    gemini_keys = [
        os.getenv("GEMINI_API_KEY", ""),
        os.getenv("GEMINI_API_KEY_2", ""),
    ]
    gemini_keys = [k for k in gemini_keys if k]

    # Try Gemini first (better for structured data)
    for idx, key in enumerate(gemini_keys):
        try:
            result = _call_gemini_for_resume(text, key)
            result["_parse_method"] = f"gemini-{idx+1}"
            result["_parse_time_ms"] = 0
            print(f"[Pipeline] [SUCCESS] Gemini key #{idx+1} success")
            return result
        except Exception as e:
            providers.append(f"gemini-{idx+1}: {str(e)[:60]}")
            print(f"[Pipeline] Gemini key #{idx+1} failed: {str(e)[:80]}")

    # Fall back to Groq
    for idx, key in enumerate(groq_keys):
        try:
            result = _call_groq_for_resume(text, key)
            result["_parse_method"] = f"groq-{idx+1}"
            result["_parse_time_ms"] = 0
            print(f"[Pipeline] [SUCCESS] Groq key #{idx+1} success")
            return result
        except Exception as e:
            providers.append(f"groq-{idx+1}: {str(e)[:60]}")
            print(f"[Pipeline] Groq key #{idx+1} failed: {str(e)[:80]}")

    # Ultimate fallback: heuristic
    print(f"[Pipeline] All LLM providers failed — using heuristic. Attempted: {', '.join(providers)}")
    result = _fallback_heuristic_parse(text)
    result["_providers_attempted"] = providers
    return result


# ═══════════════════════════════════════════════════════════════
# IMAGE ANALYSIS (Gemini Vision)
# ═══════════════════════════════════════════════════════════════

IMAGE_ANALYSIS_PROMPT = """Analyze this image in the context of a job interview. Provide insights as JSON:

1. If this is a resume/CV screenshot: extract all visible text fields (name, email, phone, skills, education, experience).
2. If this is a certificate/credential: extract issuer, title, credential ID, date.
3. If this is a project screenshot/portfolio: describe what you see and infer technologies used.
4. If this is a photo/headshot: describe professional appearance, background quality, and whether it's suitable for a professional profile.

OUTPUT ONLY VALID JSON (no markdown):
{
  "image_type": "resume|certificate|portfolio|headshot|other",
  "extracted_text": "",
  "parsed_data": {},
  "professional_assessment": "",
  "recommendations": []
}"""


def analyze_image(file_path: str) -> dict:
    """Analyze an uploaded image using Gemini Vision with multi-key fallback."""
    keys = [
        os.getenv("GEMINI_API_KEY", ""),
        os.getenv("GEMINI_API_KEY_2", ""),
    ]
    keys = [k for k in keys if k]

    if not keys:
        return {
            "image_type": "other",
            "extracted_text": "",
            "parsed_data": {},
            "professional_assessment": "Image analysis unavailable — no Gemini API key configured.",
            "recommendations": ["Configure a free Gemini API key at https://aistudio.google.com"],
            "_method": "none",
        }

    import google.generativeai as genai

    for idx, key in enumerate(keys):
        try:
            genai.configure(api_key=key)
            model = genai.GenerativeModel("gemini-1.5-flash")
            mime = "image/png" if file_path.endswith(".png") else "image/jpeg"
            sample = genai.upload_file(file_path, mime_type=mime)
            resp = model.generate_content([IMAGE_ANALYSIS_PROMPT, sample])
            raw = resp.text.strip()
            if raw.startswith("```"):
                raw = raw.split("\n", 1)[1] if "\n" in raw else raw[3:]
            if raw.endswith("```"):
                raw = raw[:-3]
            result = json.loads(raw.strip())
            result["_method"] = f"gemini-{idx+1}"
            print(f"[Pipeline] [SUCCESS] Image analysis — Gemini key #{idx+1}")
            return result
        except Exception as e:
            print(f"[Pipeline] Image analysis Gemini #{idx+1} failed: {str(e)[:80]}")

    return {
        "image_type": "other",
        "extracted_text": "",
        "parsed_data": {},
        "professional_assessment": "Image analysis failed — all Gemini keys exhausted.",
        "recommendations": ["Check your API keys in .env"],
        "_method": "failed_all",
    }


# ═══════════════════════════════════════════════════════════════
# NORMALIZATION & VALIDATION
# ═══════════════════════════════════════════════════════════════

def normalize_resume(parsed: dict) -> dict:
    """Normalize and validate the parsed resume data."""
    normalized = {
        "name": (parsed.get("name") or "").strip(),
        "email": (parsed.get("email") or "").strip().lower(),
        "phone": (parsed.get("phone") or "").strip(),
        "location": (parsed.get("location") or "").strip(),
        "current_role": (parsed.get("current_role") or "").strip(),
        "years_of_experience": int(parsed.get("years_of_experience") or 0),
        "education": parsed.get("education") or [],
        "skills": list(dict.fromkeys([s.strip() for s in (parsed.get("skills") or []) if s.strip()])),
        "work_history": parsed.get("work_history") or [],
        "projects": parsed.get("projects") or [],
        "certifications": parsed.get("certifications") or [],
        "github_url": (parsed.get("github_url") or "").strip(),
        "linkedin_url": (parsed.get("linkedin_url") or "").strip(),
        "summary": (parsed.get("summary") or "").strip(),
    }

    # Validate email format
    if normalized["email"] and not re.match(r"^[^@]+@[^@]+\.[^@]+$", normalized["email"]):
        normalized["email"] = ""

    # Deduplicate skills (case-insensitive)
    seen = set()
    unique_skills = []
    for s in normalized["skills"]:
        if s.lower() not in seen:
            seen.add(s.lower())
            unique_skills.append(s)
    normalized["skills"] = unique_skills

    return normalized


# ═══════════════════════════════════════════════════════════════
# MAIN PIPELINE ENTRY POINT
# ═══════════════════════════════════════════════════════════════

def process_resume(file_path: str, file_name: str = "resume") -> dict:
    """
    Full resume processing pipeline:
    PDF/DOCX/Image → Text → LLM Parse → Normalize → Candidate Profile JSON

    Returns: {profile, metadata}
    """
    t0 = time.time()
    pipeline_id = str(uuid.uuid4())[:8]
    stages = {}

    try:
        # Stage 1: Extract raw text
        t1 = time.time()
        raw_text = extract_text(file_path)
        stages["text_extraction"] = {
            "chars": len(raw_text),
            "method": Path(file_path).suffix,
            "time_ms": round((time.time() - t1) * 1000),
        }
    except Exception as e:
        return {
            "success": False,
            "error": f"Text extraction failed: {str(e)}",
            "pipeline_id": pipeline_id,
            "stages": {},
        }

    # Stage 2: Section identification
    t2 = time.time()
    sections = identify_sections(raw_text)
    stages["section_id"] = {
        "sections_found": list(sections.keys()),
        "time_ms": round((time.time() - t2) * 1000),
    }

    # Stage 3: Heuristic skill extraction (supplementary)
    t3 = time.time()
    heuristic_skills = extract_skills_heuristic(raw_text)
    stages["skill_extraction"] = {
        "heuristic_count": len(heuristic_skills),
        "time_ms": round((time.time() - t3) * 1000),
    }

    # Stage 4: LLM parsing (Gemini → Groq → heuristic)
    t4 = time.time()
    parsed = parse_resume_with_llm(raw_text)
    parse_method = parsed.pop("_parse_method", "unknown")
    parse_time_ms = round((time.time() - t4) * 1000)
    stages["llm_parsing"] = {
        "method": parse_method,
        "time_ms": parse_time_ms,
        "providers_attempted": parsed.pop("_providers_attempted", []),
    }

    # Stage 5: Merge heuristic skills as supplement
    existing_skills = set(s.lower() for s in (parsed.get("skills") or []))
    for s in heuristic_skills:
        if s.lower() not in existing_skills:
            parsed.setdefault("skills", []).append(s)

    # Stage 6: Normalize & validate
    profile = normalize_resume(parsed)
    total_time = round((time.time() - t0) * 1000)

    return {
        "success": True,
        "profile": profile,
        "pipeline_id": pipeline_id,
        "total_time_ms": total_time,
        "stages": stages,
        "ai_used": parse_method != "heuristic",
        "provider": parse_method,
    }


def process_resume_for_interview(file_path: str, file_name: str = "resume") -> dict:
    """
    Lightweight variant: extract just enough for the interview context.
    Returns skills, experience summary, and education for the Interviewer Agent.
    """
    result = process_resume(file_path, file_name)
    if not result["success"]:
        return result

    profile = result["profile"]
    return {
        "success": True,
        "candidate_name": profile.get("name", ""),
        "email": profile.get("email", ""),
        "skills": profile.get("skills", []),
        "years_of_experience": profile.get("years_of_experience", 0),
        "current_role": profile.get("current_role", ""),
        "education": [e.get("institution", "") for e in (profile.get("education") or []) if e.get("institution")],
        "projects": [(p.get("name", ""), p.get("description", "")) for p in (profile.get("projects") or []) if p.get("name")],
        "github_url": profile.get("github_url", ""),
        "linkedin_url": profile.get("linkedin_url", ""),
        "summary": profile.get("summary", ""),
        "ai_used": result["ai_used"],
        "provider": result["provider"],
        "pipeline_id": result["pipeline_id"],
    }
