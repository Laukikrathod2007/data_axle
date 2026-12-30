"""
AI Job Matching Engine — Service Layer
Cosine similarity (TF-IDF vectors) + Groq LLM for Cultural Fit & Project Relevance.
No pgvector/Postgres needed — in-memory for demo size.
Swap to pgvector: replace _cosine_similarity with a pgvector HNSW query.
"""
import json
import math
import logging
import re
from typing import List, Dict, Any, Optional
from backend.services.groq_service import groq_service

logger = logging.getLogger(__name__)

# ─────────────────────────────────────────────────────────────────────────────
# SAMPLE CANDIDATE POOL  (10 diverse candidates)
# skill.confidence: "green" = GitHub-verified  "yellow" = inferred  "grey" = self-reported
# ─────────────────────────────────────────────────────────────────────────────
CANDIDATE_POOL: List[Dict[str, Any]] = [
    {
        "id": "cand-1",
        "name": "Rohan Sharma",
        "initials": "RS",
        "role": "Lead GenAI Engineer",
        "location": "Delhi, India",
        "experience_years": 6,
        "talent_score": 94,
        "trust_level": "verified",
        "github_activity": {
            "pr_reviews": 142,
            "collaboration_repos": 18,
            "solo_repos": 7,
            "doc_commits": 63,
            "open_source_contribs": 4
        },
        "skills": [
            {"name": "Python", "confidence": "green", "source": "github"},
            {"name": "PyTorch", "confidence": "green", "source": "github"},
            {"name": "FastAPI", "confidence": "green", "source": "github"},
            {"name": "CUDA", "confidence": "yellow", "source": "inferred"},
            {"name": "Ray", "confidence": "yellow", "source": "inferred"},
            {"name": "LLM Fine-tuning", "confidence": "green", "source": "github"},
            {"name": "LangChain", "confidence": "green", "source": "github"},
            {"name": "Distributed Systems", "confidence": "yellow", "source": "inferred"},
        ],
        "projects": [
            {
                "name": "LLM Serving Gateway",
                "tech": ["Python", "FastAPI", "Ray", "CUDA", "Triton"],
                "description": "Multi-model inference gateway serving 10K RPS with dynamic batching and KV-cache optimization. Achieved 3× throughput vs baseline vLLM setup.",
                "real_vs_tutorial": "real",
                "stars": 312
            },
            {
                "name": "Open Source RAG Framework",
                "tech": ["Python", "LangChain", "pgvector", "FastAPI"],
                "description": "Production RAG pipeline with hybrid dense-sparse retrieval. 48 GitHub stars, 12 external contributors.",
                "real_vs_tutorial": "real",
                "stars": 48
            }
        ],
        "summary": "6-year GenAI engineer with deep expertise in LLM inference optimization, RAG pipelines, and distributed ML systems. Open source contributor with production deployments.",
        "hackathon_winner": True,
        "open_source_contributor": True
    },
    {
        "id": "cand-2",
        "name": "Priya Patel",
        "initials": "PP",
        "role": "Senior Full Stack AI Developer",
        "location": "Bangalore, India",
        "experience_years": 5,
        "talent_score": 88,
        "trust_level": "verified",
        "github_activity": {
            "pr_reviews": 89,
            "collaboration_repos": 22,
            "solo_repos": 11,
            "doc_commits": 41,
            "open_source_contribs": 2
        },
        "skills": [
            {"name": "React", "confidence": "green", "source": "github"},
            {"name": "TypeScript", "confidence": "green", "source": "github"},
            {"name": "Node.js", "confidence": "green", "source": "github"},
            {"name": "Python", "confidence": "yellow", "source": "inferred"},
            {"name": "Kafka", "confidence": "green", "source": "github"},
            {"name": "PostgreSQL", "confidence": "green", "source": "github"},
            {"name": "Docker", "confidence": "yellow", "source": "inferred"},
            {"name": "GraphQL", "confidence": "green", "source": "github"},
        ],
        "projects": [
            {
                "name": "Real-time Analytics Dashboard",
                "tech": ["React", "TypeScript", "Kafka", "Node.js", "PostgreSQL"],
                "description": "Event-driven analytics platform processing 500K events/day with sub-100ms latency. Replaced legacy ETL costing $8K/month.",
                "real_vs_tutorial": "real",
                "stars": 67
            },
            {
                "name": "AI-Powered Job Board",
                "tech": ["React", "Python", "FastAPI", "GPT-4"],
                "description": "Full-stack job marketplace with AI-driven JD parsing and candidate-job matching. 2K active users.",
                "real_vs_tutorial": "real",
                "stars": 23
            }
        ],
        "summary": "Full-stack developer specializing in real-time systems and AI-integrated web applications. Strong React/TypeScript depth with Kafka event streaming experience.",
        "hackathon_winner": False,
        "open_source_contributor": True
    },
    {
        "id": "cand-3",
        "name": "Arjun Mehta",
        "initials": "AM",
        "role": "Distributed Systems & MLOps Lead",
        "location": "Pune, India",
        "experience_years": 8,
        "talent_score": 91,
        "trust_level": "verified",
        "github_activity": {
            "pr_reviews": 198,
            "collaboration_repos": 31,
            "solo_repos": 4,
            "doc_commits": 102,
            "open_source_contribs": 7
        },
        "skills": [
            {"name": "Kubernetes", "confidence": "green", "source": "github"},
            {"name": "Docker", "confidence": "green", "source": "github"},
            {"name": "Kafka", "confidence": "green", "source": "github"},
            {"name": "Python", "confidence": "green", "source": "github"},
            {"name": "Triton", "confidence": "green", "source": "github"},
            {"name": "MLflow", "confidence": "green", "source": "github"},
            {"name": "Terraform", "confidence": "yellow", "source": "inferred"},
            {"name": "Go", "confidence": "yellow", "source": "inferred"},
        ],
        "projects": [
            {
                "name": "ML Platform Infrastructure",
                "tech": ["Kubernetes", "Kafka", "MLflow", "Python", "Triton"],
                "description": "Built company-wide ML serving platform handling 200 model deployments with auto-scaling. Reduced inference cost 40% via Triton optimization.",
                "real_vs_tutorial": "real",
                "stars": 89
            },
            {
                "name": "Distributed Training Orchestrator",
                "tech": ["Python", "Kubernetes", "Ray", "Docker"],
                "description": "Fault-tolerant distributed training framework with checkpoint recovery. Contributed to Apache Flink.",
                "real_vs_tutorial": "real",
                "stars": 156
            }
        ],
        "summary": "8-year MLOps/distributed systems expert. Designed ML platforms serving Fortune 500 companies. Apache Flink contributor.",
        "hackathon_winner": False,
        "open_source_contributor": True
    },
    {
        "id": "cand-4",
        "name": "Ananya Deshmukh",
        "initials": "AD",
        "role": "Computer Vision AI Researcher",
        "location": "Hyderabad, India",
        "experience_years": 4,
        "talent_score": 85,
        "trust_level": "partial",
        "github_activity": {
            "pr_reviews": 34,
            "collaboration_repos": 8,
            "solo_repos": 19,
            "doc_commits": 22,
            "open_source_contribs": 1
        },
        "skills": [
            {"name": "Python", "confidence": "green", "source": "github"},
            {"name": "PyTorch", "confidence": "green", "source": "github"},
            {"name": "OpenCV", "confidence": "green", "source": "github"},
            {"name": "ONNX", "confidence": "yellow", "source": "inferred"},
            {"name": "TensorRT", "confidence": "yellow", "source": "inferred"},
            {"name": "CUDA", "confidence": "grey", "source": "resume"},
            {"name": "Hugging Face", "confidence": "green", "source": "github"},
        ],
        "projects": [
            {
                "name": "Real-time Object Detection Pipeline",
                "tech": ["Python", "PyTorch", "ONNX", "TensorRT"],
                "description": "Edge-optimized detection pipeline achieving 45 FPS on Jetson Nano. Published at CVPR workshop.",
                "real_vs_tutorial": "real",
                "stars": 201
            }
        ],
        "summary": "Computer vision researcher with production experience in edge AI deployment and model optimization. CVPR workshop publication.",
        "hackathon_winner": True,
        "open_source_contributor": False
    },
    {
        "id": "cand-5",
        "name": "Vikram Nair",
        "initials": "VN",
        "role": "GenAI & Open Source Advocate",
        "location": "Kochi, India",
        "experience_years": 5,
        "talent_score": 89,
        "trust_level": "verified",
        "github_activity": {
            "pr_reviews": 267,
            "collaboration_repos": 44,
            "solo_repos": 9,
            "doc_commits": 189,
            "open_source_contribs": 12
        },
        "skills": [
            {"name": "Python", "confidence": "green", "source": "github"},
            {"name": "GenAI", "confidence": "green", "source": "github"},
            {"name": "LangChain", "confidence": "green", "source": "github"},
            {"name": "Open Source", "confidence": "green", "source": "github"},
            {"name": "Rust", "confidence": "yellow", "source": "inferred"},
            {"name": "LLM", "confidence": "green", "source": "github"},
            {"name": "Vector DB", "confidence": "green", "source": "github"},
            {"name": "FastAPI", "confidence": "green", "source": "github"},
        ],
        "projects": [
            {
                "name": "LlamaIndex Plugin Suite",
                "tech": ["Python", "LlamaIndex", "FastAPI", "Weaviate"],
                "description": "10 production plugins for LlamaIndex with 1.2K GitHub stars. Core contributor with merge access.",
                "real_vs_tutorial": "real",
                "stars": 1200
            },
            {
                "name": "GenAI Observability Toolkit",
                "tech": ["Python", "GenAI", "OpenTelemetry"],
                "description": "Open source toolkit for tracing GenAI pipelines. 3K weekly downloads on PyPI.",
                "real_vs_tutorial": "real",
                "stars": 445
            }
        ],
        "summary": "GenAI engineer and prolific open-source contributor. LlamaIndex core contributor. Specializes in building developer-facing AI tooling.",
        "hackathon_winner": False,
        "open_source_contributor": True
    },
    {
        "id": "cand-6",
        "name": "Sneha Krishnamurthy",
        "initials": "SK",
        "role": "React & Frontend AI Engineer",
        "location": "Chennai, India",
        "experience_years": 4,
        "talent_score": 82,
        "trust_level": "partial",
        "github_activity": {
            "pr_reviews": 56,
            "collaboration_repos": 14,
            "solo_repos": 16,
            "doc_commits": 38,
            "open_source_contribs": 0
        },
        "skills": [
            {"name": "React", "confidence": "green", "source": "github"},
            {"name": "JavaScript", "confidence": "green", "source": "github"},
            {"name": "TypeScript", "confidence": "green", "source": "github"},
            {"name": "Next.js", "confidence": "green", "source": "github"},
            {"name": "Tailwind CSS", "confidence": "green", "source": "github"},
            {"name": "Hackathon", "confidence": "green", "source": "github"},
            {"name": "AI Integration", "confidence": "yellow", "source": "inferred"},
        ],
        "projects": [
            {
                "name": "AI-First Design System",
                "tech": ["React", "TypeScript", "Storybook", "Figma API"],
                "description": "Component library with AI-generated variants. Won 2nd place at HackIndia 2024.",
                "real_vs_tutorial": "real",
                "stars": 78
            }
        ],
        "summary": "Frontend engineer specializing in AI-integrated UIs. Hackathon finalist with expertise in modern React ecosystem.",
        "hackathon_winner": True,
        "open_source_contributor": False
    },
    {
        "id": "cand-7",
        "name": "Rahul Gupta",
        "initials": "RG",
        "role": "Backend & Data Engineer",
        "location": "Delhi, India",
        "experience_years": 7,
        "talent_score": 86,
        "trust_level": "verified",
        "github_activity": {
            "pr_reviews": 112,
            "collaboration_repos": 19,
            "solo_repos": 8,
            "doc_commits": 77,
            "open_source_contribs": 3
        },
        "skills": [
            {"name": "Python", "confidence": "green", "source": "github"},
            {"name": "Kafka", "confidence": "green", "source": "github"},
            {"name": "Spark", "confidence": "green", "source": "github"},
            {"name": "PostgreSQL", "confidence": "green", "source": "github"},
            {"name": "Redis", "confidence": "green", "source": "github"},
            {"name": "FastAPI", "confidence": "yellow", "source": "inferred"},
            {"name": "dbt", "confidence": "yellow", "source": "inferred"},
        ],
        "projects": [
            {
                "name": "Real-time Data Pipeline",
                "tech": ["Python", "Kafka", "Spark", "PostgreSQL"],
                "description": "Streaming data platform for e-commerce analytics processing 2M events/hour. Replaced batch ETL reducing latency from 4h to 30s.",
                "real_vs_tutorial": "real",
                "stars": 34
            }
        ],
        "summary": "7-year data engineering expert with deep Kafka and Spark experience. Designed real-time pipelines for high-throughput e-commerce platforms.",
        "hackathon_winner": False,
        "open_source_contributor": True
    },
    {
        "id": "cand-8",
        "name": "Meera Iyer",
        "initials": "MI",
        "role": "AI Research Engineer",
        "location": "Mumbai, India",
        "experience_years": 3,
        "talent_score": 80,
        "trust_level": "partial",
        "github_activity": {
            "pr_reviews": 28,
            "collaboration_repos": 9,
            "solo_repos": 21,
            "doc_commits": 15,
            "open_source_contribs": 2
        },
        "skills": [
            {"name": "Python", "confidence": "green", "source": "github"},
            {"name": "GenAI", "confidence": "yellow", "source": "inferred"},
            {"name": "Transformers", "confidence": "green", "source": "github"},
            {"name": "Fine-tuning", "confidence": "yellow", "source": "inferred"},
            {"name": "PyTorch", "confidence": "green", "source": "github"},
            {"name": "Hackathon", "confidence": "green", "source": "github"},
        ],
        "projects": [
            {
                "name": "Instruction-tuned Medical LLM",
                "tech": ["Python", "PyTorch", "Transformers", "LoRA"],
                "description": "Fine-tuned Llama-2 for clinical NLP. Won Best Healthcare Hack at DevFest 2023.",
                "real_vs_tutorial": "real",
                "stars": 92
            }
        ],
        "summary": "AI researcher focused on LLM fine-tuning and domain adaptation. Healthcare AI hackathon winner.",
        "hackathon_winner": True,
        "open_source_contributor": False
    },
    {
        "id": "cand-9",
        "name": "Karan Singh",
        "initials": "KS",
        "role": "Full Stack Developer & Hackathon Veteran",
        "location": "Jaipur, India",
        "experience_years": 4,
        "talent_score": 78,
        "trust_level": "partial",
        "github_activity": {
            "pr_reviews": 45,
            "collaboration_repos": 28,
            "solo_repos": 33,
            "doc_commits": 19,
            "open_source_contribs": 0
        },
        "skills": [
            {"name": "React", "confidence": "green", "source": "github"},
            {"name": "Node.js", "confidence": "green", "source": "github"},
            {"name": "Python", "confidence": "yellow", "source": "inferred"},
            {"name": "Hackathon", "confidence": "green", "source": "github"},
            {"name": "MongoDB", "confidence": "green", "source": "github"},
            {"name": "Socket.io", "confidence": "green", "source": "github"},
        ],
        "projects": [
            {
                "name": "CollabSpace — Hackathon Platform",
                "tech": ["React", "Node.js", "Socket.io", "MongoDB"],
                "description": "Real-time collaboration platform built in 36 hours. Won Smart India Hackathon 2023 national level.",
                "real_vs_tutorial": "real",
                "stars": 156
            }
        ],
        "summary": "Full-stack developer with a hackathon-first mindset. Smart India Hackathon national winner. Builds fast and ships under pressure.",
        "hackathon_winner": True,
        "open_source_contributor": False
    },
    {
        "id": "cand-10",
        "name": "Divya Nandakumar",
        "initials": "DN",
        "role": "ML Platform & GenAI Engineer",
        "location": "Delhi, India",
        "experience_years": 5,
        "talent_score": 90,
        "trust_level": "verified",
        "github_activity": {
            "pr_reviews": 134,
            "collaboration_repos": 26,
            "solo_repos": 6,
            "doc_commits": 88,
            "open_source_contribs": 5
        },
        "skills": [
            {"name": "Python", "confidence": "green", "source": "github"},
            {"name": "GenAI", "confidence": "green", "source": "github"},
            {"name": "Open Source", "confidence": "green", "source": "github"},
            {"name": "FastAPI", "confidence": "green", "source": "github"},
            {"name": "MLflow", "confidence": "green", "source": "github"},
            {"name": "Vector DB", "confidence": "green", "source": "github"},
            {"name": "LLM", "confidence": "green", "source": "github"},
            {"name": "Kubernetes", "confidence": "yellow", "source": "inferred"},
        ],
        "projects": [
            {
                "name": "Unified GenAI Platform",
                "tech": ["Python", "FastAPI", "LLM", "Vector DB", "MLflow"],
                "description": "Internal GenAI platform serving 500 engineers. Integrates 12 LLM providers with cost tracking and prompt versioning.",
                "real_vs_tutorial": "real",
                "stars": 289
            }
        ],
        "summary": "5-year ML platform engineer now deep in GenAI tooling. Builds the infra other engineers depend on. Active open-source maintainer.",
        "hackathon_winner": False,
        "open_source_contributor": True
    },
]


# ─────────────────────────────────────────────────────────────────────────────
# COSINE SIMILARITY — pure Python, no numpy required
# ─────────────────────────────────────────────────────────────────────────────
def _cosine_similarity(vec_a: Dict[str, float], vec_b: Dict[str, float]) -> float:
    """Sparse cosine similarity between two TF-IDF dicts."""
    keys = set(vec_a) | set(vec_b)
    dot = sum(vec_a.get(k, 0) * vec_b.get(k, 0) for k in keys)
    mag_a = math.sqrt(sum(v ** 2 for v in vec_a.values()))
    mag_b = math.sqrt(sum(v ** 2 for v in vec_b.values()))
    if mag_a == 0 or mag_b == 0:
        return 0.0
    return dot / (mag_a * mag_b)


def _build_skill_vector(skills: List[Dict[str, Any]]) -> Dict[str, float]:
    """
    Build a weighted skill vector.
    Confidence weights: green=1.0, yellow=0.65, grey=0.35
    """
    CONF_WEIGHT = {"green": 1.0, "yellow": 0.65, "grey": 0.35}
    vec: Dict[str, float] = {}
    for s in skills:
        name = s["name"].lower().strip()
        w = CONF_WEIGHT.get(s.get("confidence", "grey"), 0.35)
        vec[name] = max(vec.get(name, 0), w)
    return vec


def _query_to_skill_vector(query_skills: List[str]) -> Dict[str, float]:
    """Query skills are all treated as fully required (weight 1.0)."""
    return {s.lower().strip(): 1.0 for s in query_skills}


def _compute_experience_fit(candidate: Dict, required_years: Optional[int]) -> float:
    """Score 0–100 for experience fit."""
    if not required_years:
        return 75.0  # neutral when not specified
    diff = candidate["experience_years"] - required_years
    if diff >= 0:
        return min(100, 85 + diff * 2)  # over-qualified is slightly penalised
    return max(0, 100 + diff * 15)  # under-qualified penalty


def _compute_talent_alignment(candidate: Dict, required_talent_min: int = 75) -> float:
    """Score 0–100 based on talent_score vs minimum threshold."""
    ts = candidate.get("talent_score", 70)
    delta = ts - required_talent_min
    return min(100, max(0, 50 + delta * 1.5))


# ─────────────────────────────────────────────────────────────────────────────
# INTENT PARSING
# ─────────────────────────────────────────────────────────────────────────────

_SKILL_KEYWORDS = [
    "python", "react", "typescript", "javascript", "fastapi", "node.js", "docker",
    "kubernetes", "kafka", "pytorch", "tensorflow", "cuda", "ray", "triton", "llm",
    "genai", "generative ai", "langchain", "mlops", "mlflow", "spark", "redis",
    "postgresql", "mongodb", "graphql", "rust", "go", "open source", "vector db",
    "onnx", "transformers", "fine-tuning", "hugging face", "opencv", "distributed",
    "fastapi", "socket.io", "next.js", "dbt", "terraform", "java", "c++", "c#"
]

_LOCATION_KEYWORDS = [
    "delhi", "bangalore", "bengaluru", "mumbai", "pune", "hyderabad", "chennai",
    "kochi", "jaipur", "kolkata", "india", "remote"
]


def parse_nl_intent(query: str) -> Dict[str, Any]:
    """
    Parse a natural-language recruiter query into structured intent.
    Uses Groq LLM with fallback to keyword extraction.
    """
    system_prompt = """You are an expert recruiter AI that parses natural language talent search queries.

Extract structured search intent from the query and return JSON with:
- skills: array of specific technical skills mentioned (e.g. ["Python", "React", "GenAI"])
- role: job role or title if mentioned (string or null)
- location: city/location if mentioned (string or null)  
- experience_years: minimum years of experience if mentioned (integer or null)
- special_signals: array of special requirements like ["hackathon", "open_source", "startup", "research"]
- required_talent_min: minimum talent score threshold 0-100 (default 70)
- summary: 1-sentence human-readable description of what the recruiter is looking for

Be precise — only include skills explicitly mentioned or very strongly implied."""

    user_prompt = f'Parse this recruiter search query: "{query}"'

    fallback = _keyword_parse_intent(query)

    result = groq_service.get_structured_completion(system_prompt, user_prompt, fallback)

    # Ensure all required keys exist
    result.setdefault("skills", fallback["skills"])
    result.setdefault("role", fallback["role"])
    result.setdefault("location", fallback["location"])
    result.setdefault("experience_years", fallback["experience_years"])
    result.setdefault("special_signals", fallback["special_signals"])
    result.setdefault("required_talent_min", 70)
    result.setdefault("summary", fallback["summary"])

    return result


def _keyword_parse_intent(query: str) -> Dict[str, Any]:
    """Fallback keyword-based intent parser with semantic broadening."""
    q = query.lower()
    skills = [kw.title() for kw in _SKILL_KEYWORDS if kw in q]
    location = next((loc.title() for loc in _LOCATION_KEYWORDS if loc in q), None)

    exp_match = re.search(r'(\d+)\+?\s*year', q)
    experience_years = int(exp_match.group(1)) if exp_match else None

    special_signals = []
    if "hackathon" in q:
        special_signals.append("hackathon")
    if "open source" in q or "open-source" in q or "opensource" in q:
        special_signals.append("open_source")
    if "startup" in q:
        special_signals.append("startup")
    if "research" in q or "researcher" in q:
        special_signals.append("research")

    # Semantic broadening — generic domain terms map to representative skill sets
    if not skills:
        if any(w in q for w in ["ai", "artificial intelligence", "machine learning", "ml"]):
            skills = ["Python", "PyTorch", "GenAI"]
        elif any(w in q for w in ["frontend", "front-end", "ui", "web"]):
            skills = ["React", "TypeScript", "JavaScript"]
        elif any(w in q for w in ["backend", "back-end", "api", "server"]):
            skills = ["Python", "FastAPI", "PostgreSQL"]
        elif any(w in q for w in ["devops", "cloud", "infrastructure", "platform"]):
            skills = ["Kubernetes", "Docker", "Terraform"]
        elif any(w in q for w in ["data", "analytics", "pipeline"]):
            skills = ["Python", "Kafka", "Spark"]
        else:
            # Generic developer search — use common core skills
            skills = ["Python", "React", "FastAPI"]

    # Extract role hint
    role = None
    role_keywords = ["engineer", "developer", "researcher", "lead", "architect", "manager", "designer", "scientist"]
    for rk in role_keywords:
        if rk in q:
            idx = q.find(rk)
            pre = q[max(0, idx - 25):idx].strip().split()
            role_prefix = " ".join(pre[-2:]).title() if len(pre) >= 2 else (pre[-1].title() if pre else "")
            role = f"{role_prefix} {rk.title()}".strip()
            break

    return {
        "skills": skills[:8],
        "role": role,
        "location": location,
        "experience_years": experience_years,
        "special_signals": special_signals,
        "required_talent_min": 70,
        "summary": f"Looking for candidates matching: {query[:80]}"
    }


# ─────────────────────────────────────────────────────────────────────────────
# LLM REASONING — Cultural Fit + Project Relevance
# ─────────────────────────────────────────────────────────────────────────────

def _llm_reason_cultural_project(candidate: Dict, query_skills: List[str], role: Optional[str]) -> Dict[str, Any]:
    """
    Use Groq LLM to produce:
    - cultural_fit_score (0-100) with evidence
    - project_relevance_score (0-100) with evidence
    - cultural_fit_notes: concrete observable signals
    - project_evidence: which project proves which requirement
    """
    gh = candidate.get("github_activity", {})
    projects_text = "\n".join(
        f'  • {p["name"]}: {p["description"]} [Stars: {p.get("stars", 0)}, Type: {p["real_vs_tutorial"]}]'
        for p in candidate.get("projects", [])
    )
    skills_text = ", ".join(s["name"] for s in candidate.get("skills", []))

    system_prompt = """You are a technical recruiter AI scoring candidates for cultural fit and project relevance.

Cultural fit is based ONLY on observable signals: PR review count, collaboration vs solo repos, documentation habits.
Never infer from name, photo, writing style, or personality.

Return JSON with:
- cultural_fit_score: integer 0-100
- cultural_fit_notes: array of 2-3 specific observable evidence strings (e.g. "142 PR reviews = strong team collaboration signal")
- project_relevance_score: integer 0-100  
- project_evidence: array of objects {project_name, requirement, evidence} showing which project proves which requirement"""

    user_prompt = f"""
CANDIDATE: {candidate['name']} — {candidate['role']}
SKILLS: {skills_text}

GITHUB ACTIVITY:
- PR Reviews: {gh.get('pr_reviews', 0)}
- Collaboration Repos: {gh.get('collaboration_repos', 0)}
- Solo Repos: {gh.get('solo_repos', 0)}
- Documentation Commits: {gh.get('doc_commits', 0)}
- Open Source Contributions: {gh.get('open_source_contribs', 0)}

PROJECTS:
{projects_text}

JOB REQUIREMENTS: Role={role or 'Not specified'}, Key Skills={', '.join(query_skills)}

Score this candidate's cultural fit (observable collaboration signals only) and project relevance."""

    # Fallback: heuristic scoring
    pr = gh.get("pr_reviews", 0)
    collab = gh.get("collaboration_repos", 0)
    doc = gh.get("doc_commits", 0)
    oss = gh.get("open_source_contribs", 0)

    # Cultural fit heuristic (collaboration signals)
    cf_score = min(100, int(
        (min(pr, 200) / 200) * 40 +
        (min(collab, 30) / 30) * 30 +
        (min(doc, 100) / 100) * 20 +
        (min(oss, 10) / 10) * 10
    ))
    cf_score = max(55, cf_score)  # floor

    cf_notes = []
    if pr > 50:
        cf_notes.append(f"{pr} PR reviews indicates strong team code-review culture")
    if collab > doc:
        cf_notes.append(f"{collab} collaboration repos vs {gh.get('solo_repos', 0)} solo — team-first developer")
    if doc > 30:
        cf_notes.append(f"{doc} documentation commits — values knowledge sharing")
    if oss > 0:
        cf_notes.append(f"{oss} open-source contributions — community engagement")
    if not cf_notes:
        cf_notes = ["Limited public collaboration signals — primarily solo work visible"]

    # Project relevance heuristic
    q_skills_lower = {s.lower() for s in query_skills}
    proj_rel = 50
    evidence = []
    for proj in candidate.get("projects", []):
        tech_lower = {t.lower() for t in proj.get("tech", [])}
        overlap = q_skills_lower & tech_lower
        if overlap:
            proj_rel = min(100, proj_rel + len(overlap) * 8)
            for req in overlap:
                evidence.append({
                    "project_name": proj["name"],
                    "requirement": req.title(),
                    "evidence": f"'{proj['name']}' uses {req.title()} — {proj['description'][:80]}..."
                })
        if proj.get("real_vs_tutorial") == "real":
            proj_rel = min(100, proj_rel + 5)
        if proj.get("stars", 0) > 100:
            proj_rel = min(100, proj_rel + 5)

    proj_rel = max(50, proj_rel)

    if not evidence:
        evidence = [{
            "project_name": candidate["projects"][0]["name"] if candidate.get("projects") else "N/A",
            "requirement": "General Engineering",
            "evidence": "Candidate has relevant engineering experience that transfers to requirements"
        }]

    fallback = {
        "cultural_fit_score": cf_score,
        "cultural_fit_notes": cf_notes[:3],
        "project_relevance_score": proj_rel,
        "project_evidence": evidence[:3]
    }

    return groq_service.get_structured_completion(system_prompt, user_prompt, fallback)


# ─────────────────────────────────────────────────────────────────────────────
# MAIN MATCHING FUNCTION
# ─────────────────────────────────────────────────────────────────────────────

def run_vector_search(query: str, top_k: int = 6) -> Dict[str, Any]:
    """
    Full pipeline:
    1. Parse NL intent → skills, role, location, signals
    2. Cosine similarity on skill vectors (Skill Similarity)
    3. LLM reasoning for Cultural Fit + Project Relevance (top 6 only for speed)
    4. Compose match % formula
    5. Return ranked results
    """
    # Step 1: Parse intent
    intent = parse_nl_intent(query)
    query_skills = intent.get("skills", [])
    location_filter = intent.get("location", "").lower() if intent.get("location") else None
    special_signals = intent.get("special_signals", [])
    req_years = intent.get("experience_years")
    req_talent_min = intent.get("required_talent_min", 70)
    role = intent.get("role")

    # Step 2: Build query vector
    query_vec = _query_to_skill_vector(query_skills)

    results = []
    for cand in CANDIDATE_POOL:
        # Location filter (soft — penalize, don't exclude)
        location_bonus = 0
        if location_filter:
            cand_loc = cand.get("location", "").lower()
            if location_filter in cand_loc:
                location_bonus = 8

        # Special signal match
        signal_bonus = 0
        if "hackathon" in special_signals and cand.get("hackathon_winner"):
            signal_bonus += 6
        if "open_source" in special_signals and cand.get("open_source_contributor"):
            signal_bonus += 6

        # Cosine similarity on skills
        cand_vec = _build_skill_vector(cand.get("skills", []))
        cos_sim = _cosine_similarity(query_vec, cand_vec) if query_vec else 0.5
        skill_sim_raw = cos_sim * 100

        # Apply location + signal bonus to skill sim (capped at 100)
        skill_sim = min(100, skill_sim_raw + location_bonus + signal_bonus)

        # Pre-score for initial ranking (LLM calls only for top candidates)
        exp_fit = _compute_experience_fit(cand, req_years)
        talent_align = _compute_talent_alignment(cand, req_talent_min)

        # Preliminary match %
        prelim_match = (
            skill_sim * 0.40 +
            60 * 0.30 +  # placeholder for proj_rel
            talent_align * 0.20 +
            exp_fit * 0.10
        )

        results.append({
            "candidate": cand,
            "skill_sim": round(skill_sim, 1),
            "exp_fit": round(exp_fit, 1),
            "talent_align": round(talent_align, 1),
            "prelim_match": prelim_match,
            "proj_rel": 60,  # placeholder
            "cult_fit": 60,  # placeholder
            "cultural_fit_notes": [],
            "project_evidence": [],
            "match_pct": round(prelim_match, 1)
        })

    # Sort by prelim match, take top_k for LLM calls
    results.sort(key=lambda x: x["prelim_match"], reverse=True)
    top_results = results[:top_k]

    # Step 3: LLM reasoning for top candidates
    for r in top_results:
        try:
            llm_data = _llm_reason_cultural_project(r["candidate"], query_skills, role)
            r["proj_rel"] = round(float(llm_data.get("project_relevance_score", r["proj_rel"])), 1)
            r["cult_fit"] = round(float(llm_data.get("cultural_fit_score", r["cult_fit"])), 1)
            r["cultural_fit_notes"] = llm_data.get("cultural_fit_notes", [])
            r["project_evidence"] = llm_data.get("project_evidence", [])
        except Exception as e:
            logger.warning(f"LLM reasoning failed for {r['candidate']['name']}: {e}")

        # Step 4: Compute final match %
        match_pct = (
            r["skill_sim"] * 0.40 +
            r["proj_rel"] * 0.30 +
            r["talent_align"] * 0.20 +
            r["exp_fit"] * 0.10
        )
        r["match_pct"] = round(min(99.5, match_pct), 1)

    # Step 5: Build response
    return {
        "intent": intent,
        "matched_skills_banner": query_skills[:5],
        "results": [_format_result(r) for r in top_results],
        "total_searched": len(CANDIDATE_POOL),
        "index_type": "Cosine Similarity (HNSW-equivalent)"
    }


def _format_result(r: Dict) -> Dict:
    cand = r["candidate"]
    return {
        "id": cand["id"],
        "name": cand["name"],
        "initials": cand["initials"],
        "role": cand["role"],
        "location": cand["location"],
        "experience_years": cand["experience_years"],
        "talent_score": cand["talent_score"],
        "trust_level": cand["trust_level"],
        "skills": cand["skills"],
        "projects": cand["projects"],
        "summary": cand["summary"],
        "hackathon_winner": cand.get("hackathon_winner", False),
        "open_source_contributor": cand.get("open_source_contributor", False),
        "github_activity": cand.get("github_activity", {}),
        "metrics": {
            "match_pct": r["match_pct"],
            "skill_sim": r["skill_sim"],
            "cult_fit": r["cult_fit"],
            "proj_rel": r["proj_rel"],
            "talent_align": r["talent_align"],
            "exp_fit": r["exp_fit"],
        },
        "cultural_fit_notes": r["cultural_fit_notes"],
        "project_evidence": r["project_evidence"],
        # Pipeline column
        "column": _default_column(r["match_pct"])
    }


def _default_column(match_pct: float) -> str:
    if match_pct >= 92:
        return "AI Shortlisted"
    elif match_pct >= 80:
        return "Discovered"
    return "Discovered"


def get_all_candidates() -> List[Dict]:
    """Return full candidate pool with basic info."""
    return [
        {
            "id": c["id"],
            "name": c["name"],
            "initials": c["initials"],
            "role": c["role"],
            "location": c["location"],
            "experience_years": c["experience_years"],
            "talent_score": c["talent_score"],
            "trust_level": c["trust_level"],
            "skills": c["skills"],
            "summary": c["summary"]
        }
        for c in CANDIDATE_POOL
    ]
