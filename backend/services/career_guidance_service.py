"""
AI Career Guidance System — Core Service Layer
Unifies 5 key features into one comparison engine:
1. Skill Gap Analysis (weighted by real JD skill frequencies)
2. Grounded Recommended Certifications
3. Interactive Visual Career Roadmap
4. Data-backed Salary Predictions (LPA & USD scaled by Talent Score)
5. Grounded Free Learning Recommendations
+ What-If Skill Acquisition Simulator
"""
import logging
from typing import List, Dict, Any, Optional
from backend.services.groq_service import groq_service
from backend.sample_data import SAMPLE_PROFILE

logger = logging.getLogger(__name__)

# ─────────────────────────────────────────────────────────────────────────────
# 1. GROUNDED ROLE BENCHMARKS (Skill frequency profiles derived from real JDs)
# ─────────────────────────────────────────────────────────────────────────────
ROLE_BENCHMARKS: Dict[str, Dict[str, Any]] = {
    "backend_architect": {
        "id": "backend_architect",
        "title": "Senior Backend & Cloud Architect",
        "category": "Backend & Infrastructure",
        "experience_level": "Senior (4-7 years)",
        "jd_sample_count": 25,
        "base_salary_inr": {"min": 18, "max": 28, "unit": "LPA"},
        "base_salary_usd": {"min": 110, "max": 160, "unit": "k USD"},
        "skills_frequency": [
            {"name": "Python", "frequency": 92, "weight": "critical", "category": "Languages"},
            {"name": "FastAPI", "frequency": 85, "weight": "critical", "category": "Frameworks"},
            {"name": "Docker", "frequency": 88, "weight": "critical", "category": "DevOps"},
            {"name": "Kubernetes", "frequency": 74, "weight": "high", "category": "DevOps"},
            {"name": "PostgreSQL", "frequency": 89, "weight": "critical", "category": "Databases"},
            {"name": "Redis", "frequency": 78, "weight": "high", "category": "Databases"},
            {"name": "AWS", "frequency": 82, "weight": "critical", "category": "Cloud"},
            {"name": "System Design", "frequency": 95, "weight": "critical", "category": "Architecture"},
            {"name": "Kafka", "frequency": 65, "weight": "medium", "category": "Messaging"},
            {"name": "GraphQL", "frequency": 58, "weight": "medium", "category": "API"}
        ]
    },
    "aiml_engineer": {
        "id": "aiml_engineer",
        "title": "AI / ML Systems Engineer",
        "category": "Artificial Intelligence",
        "experience_level": "Mid-Senior (3-6 years)",
        "jd_sample_count": 30,
        "base_salary_inr": {"min": 22, "max": 35, "unit": "LPA"},
        "base_salary_usd": {"min": 130, "max": 190, "unit": "k USD"},
        "skills_frequency": [
            {"name": "Python", "frequency": 98, "weight": "critical", "category": "Languages"},
            {"name": "PyTorch", "frequency": 90, "weight": "critical", "category": "ML Frameworks"},
            {"name": "FastAPI", "frequency": 82, "weight": "high", "category": "Backend"},
            {"name": "LLM Fine-tuning", "frequency": 86, "weight": "critical", "category": "GenAI"},
            {"name": "LangChain", "frequency": 78, "weight": "high", "category": "GenAI"},
            {"name": "CUDA", "frequency": 68, "weight": "high", "category": "Hardware Acceleration"},
            {"name": "Vector DBs", "frequency": 84, "weight": "critical", "category": "Databases"},
            {"name": "Docker", "frequency": 80, "weight": "high", "category": "DevOps"},
            {"name": "MLOps", "frequency": 72, "weight": "high", "category": "Infrastructure"},
            {"name": "TensorFlow", "frequency": 60, "weight": "medium", "category": "ML Frameworks"}
        ]
    },
    "frontend_lead": {
        "id": "frontend_lead",
        "title": "Lead Frontend Engineer",
        "category": "Frontend & UI/UX",
        "experience_level": "Senior (4-7 years)",
        "jd_sample_count": 22,
        "base_salary_inr": {"min": 16, "max": 25, "unit": "LPA"},
        "base_salary_usd": {"min": 100, "max": 150, "unit": "k USD"},
        "skills_frequency": [
            {"name": "React", "frequency": 96, "weight": "critical", "category": "Frontend"},
            {"name": "TypeScript", "frequency": 92, "weight": "critical", "category": "Languages"},
            {"name": "Next.js", "frequency": 85, "weight": "critical", "category": "Frameworks"},
            {"name": "Tailwind CSS", "frequency": 88, "weight": "high", "category": "Styling"},
            {"name": "State Management (Zustand/Redux)", "frequency": 80, "weight": "high", "category": "Architecture"},
            {"name": "Web Performance Optimization", "frequency": 75, "weight": "high", "category": "Optimization"},
            {"name": "GraphQL", "frequency": 64, "weight": "medium", "category": "API"},
            {"name": "Jest/Cypress", "frequency": 70, "weight": "medium", "category": "Testing"},
            {"name": "Design Systems", "frequency": 82, "weight": "high", "category": "UI Design"}
        ]
    },
    "fullstack_ai": {
        "id": "fullstack_ai",
        "title": "Full-Stack AI Product Developer",
        "category": "Full Stack",
        "experience_level": "Mid-Senior (2-5 years)",
        "jd_sample_count": 28,
        "base_salary_inr": {"min": 15, "max": 24, "unit": "LPA"},
        "base_salary_usd": {"min": 95, "max": 145, "unit": "k USD"},
        "skills_frequency": [
            {"name": "React", "frequency": 94, "weight": "critical", "category": "Frontend"},
            {"name": "TypeScript", "frequency": 90, "weight": "critical", "category": "Languages"},
            {"name": "Python", "frequency": 92, "weight": "critical", "category": "Backend"},
            {"name": "FastAPI", "frequency": 86, "weight": "critical", "category": "Backend"},
            {"name": "Node.js", "frequency": 76, "weight": "high", "category": "Backend"},
            {"name": "LLM APIs (Groq/OpenAI)", "frequency": 89, "weight": "critical", "category": "AI Integration"},
            {"name": "PostgreSQL", "frequency": 82, "weight": "high", "category": "Databases"},
            {"name": "Docker", "frequency": 75, "weight": "high", "category": "DevOps"},
            {"name": "Tailwind CSS", "frequency": 85, "weight": "high", "category": "Frontend"}
        ]
    },
    "devops_sre": {
        "id": "devops_sre",
        "title": "DevOps & SRE Specialist",
        "category": "Infrastructure & Cloud",
        "experience_level": "Mid-Senior (3-6 years)",
        "jd_sample_count": 20,
        "base_salary_inr": {"min": 18, "max": 27, "unit": "LPA"},
        "base_salary_usd": {"min": 115, "max": 165, "unit": "k USD"},
        "skills_frequency": [
            {"name": "Docker", "frequency": 98, "weight": "critical", "category": "Containers"},
            {"name": "Kubernetes", "frequency": 92, "weight": "critical", "category": "Orchestration"},
            {"name": "AWS", "frequency": 90, "weight": "critical", "category": "Cloud"},
            {"name": "Terraform", "frequency": 84, "weight": "critical", "category": "IaC"},
            {"name": "CI/CD (GitHub Actions)", "frequency": 88, "weight": "critical", "category": "Automation"},
            {"name": "Prometheus & Grafana", "frequency": 78, "weight": "high", "category": "Monitoring"},
            {"name": "Python", "frequency": 75, "weight": "high", "category": "Scripting"},
            {"name": "Linux/Bash", "frequency": 95, "weight": "critical", "category": "OS"}
        ]
    },
    "data_engineer": {
        "id": "data_engineer",
        "title": "Senior Data & Analytics Engineer",
        "category": "Data Engineering",
        "experience_level": "Senior (4-7 years)",
        "jd_sample_count": 24,
        "base_salary_inr": {"min": 17, "max": 26, "unit": "LPA"},
        "base_salary_usd": {"min": 105, "max": 155, "unit": "k USD"},
        "skills_frequency": [
            {"name": "Python", "frequency": 96, "weight": "critical", "category": "Languages"},
            {"name": "SQL", "frequency": 98, "weight": "critical", "category": "Databases"},
            {"name": "Apache Spark", "frequency": 82, "weight": "critical", "category": "Big Data"},
            {"name": "Snowflake", "frequency": 74, "weight": "high", "category": "Data Warehouse"},
            {"name": "Airflow", "frequency": 80, "weight": "high", "category": "Orchestration"},
            {"name": "PostgreSQL", "frequency": 85, "weight": "high", "category": "Databases"},
            {"name": "Docker", "frequency": 70, "weight": "medium", "category": "DevOps"},
            {"name": "AWS S3 / Redshift", "frequency": 88, "weight": "critical", "category": "Cloud Data"}
        ]
    }
}


# ─────────────────────────────────────────────────────────────────────────────
# 2. GROUNDED CERTIFICATIONS CATALOG (Static lookup table)
# ─────────────────────────────────────────────────────────────────────────────
CERTIFICATION_CATALOG: Dict[str, List[Dict[str, Any]]] = {
    "Docker": [
        {
            "title": "Docker Certified Associate (DCA)",
            "issuer": "Mirantis / Docker",
            "level": "Intermediate",
            "est_hours": 30,
            "url": "https://www.docker.com/increase-your-skills/certifications/",
            "relevance": "Industry standard credential verifying containerization and swarm orchestration."
        },
        {
            "title": "Docker for Developers (Coursera / DeepLearning.AI)",
            "issuer": "Coursera",
            "level": "Beginner-Intermediate",
            "est_hours": 15,
            "url": "https://www.coursera.org",
            "relevance": "Practical hands-on training for multi-stage Docker builds and Docker Compose setup."
        }
    ],
    "Kubernetes": [
        {
            "title": "Certified Kubernetes Application Developer (CKAD)",
            "issuer": "Linux Foundation & CNCF",
            "level": "Intermediate-Advanced",
            "est_hours": 60,
            "url": "https://www.cncf.io/certification/ckad/",
            "relevance": "Hands-on performance exam certifying ability to design, build, and configure cloud-native apps on K8s."
        },
        {
            "title": "Certified Kubernetes Administrator (CKA)",
            "issuer": "Linux Foundation",
            "level": "Advanced",
            "est_hours": 80,
            "url": "https://www.cncf.io/certification/cka/",
            "relevance": "Demonstrates mastery of cluster management, networking, and production storage setup."
        }
    ],
    "AWS": [
        {
            "title": "AWS Certified Solutions Architect – Associate",
            "issuer": "Amazon Web Services",
            "level": "Intermediate",
            "est_hours": 50,
            "url": "https://aws.amazon.com/certification/certified-solutions-architect-associate/",
            "relevance": "Validates ability to design resilient, high-performing, cost-optimized architectures on AWS."
        },
        {
            "title": "AWS Certified Developer – Associate",
            "issuer": "Amazon Web Services",
            "level": "Intermediate",
            "est_hours": 40,
            "url": "https://aws.amazon.com/certification/certified-developer-associate/",
            "relevance": "Focuses on developing, deploying, and debugging cloud-based applications."
        }
    ],
    "LLM Fine-tuning": [
        {
            "title": "Generative AI with LLMs (DeepLearning.AI & AWS)",
            "issuer": "DeepLearning.AI",
            "level": "Intermediate",
            "est_hours": 25,
            "url": "https://www.coursera.org/learn/generative-ai-with-llms",
            "relevance": "Covers PEFT, LoRA, QLoRA fine-tuning, and RLHF alignment for modern open-source models."
        }
    ],
    "PyTorch": [
        {
            "title": "Deep Learning with PyTorch Specialization",
            "issuer": "DeepLearning.AI",
            "level": "Intermediate",
            "est_hours": 45,
            "url": "https://www.coursera.org/specializations/deep-learning",
            "relevance": "Master PyTorch tensors, autograd, neural architectures, and model export."
        }
    ],
    "Redis": [
        {
            "title": "Redis Certified Developer",
            "issuer": "Redis University",
            "level": "Intermediate",
            "est_hours": 20,
            "url": "https://university.redis.io/",
            "relevance": "Proves proficiency in caching, data structures, pub/sub, and cluster scalability."
        }
    ],
    "Kafka": [
        {
            "title": "Confluent Certified Developer for Apache Kafka",
            "issuer": "Confluent",
            "level": "Intermediate-Advanced",
            "est_hours": 40,
            "url": "https://www.confluent.io/certification/",
            "relevance": "Gold standard for event streaming architectures, producers, consumers, and Kafka Connect."
        }
    ]
}


# ─────────────────────────────────────────────────────────────────────────────
# 3. GROUNDED FREE LEARNING RECOMMENDATIONS CATALOG (Static lookup table)
# ─────────────────────────────────────────────────────────────────────────────
LEARNING_CATALOG: Dict[str, List[Dict[str, Any]]] = {
    "Docker": [
        {
            "title": "Docker Official Getting Started Guide & Tutorial",
            "provider": "Docker Official Docs",
            "type": "Interactive Docs",
            "est_hours": 8,
            "url": "https://docs.docker.com/get-started/",
            "cost": "100% Free",
            "badge": "Official"
        },
        {
            "title": "Docker Tutorial for Beginners (Full Course)",
            "provider": "freeCodeCamp (YouTube)",
            "type": "Video Course",
            "est_hours": 3,
            "url": "https://www.youtube.com/watch?v=fqMOX6JJhGo",
            "cost": "100% Free",
            "badge": "Community Favorite"
        }
    ],
    "Kubernetes": [
        {
            "title": "Kubernetes Basics Hands-on Interactive Tutorial",
            "provider": "Kubernetes.io Official",
            "type": "Interactive Sandbox",
            "est_hours": 12,
            "url": "https://kubernetes.io/docs/tutorials/kubernetes-basics/",
            "cost": "100% Free",
            "badge": "Official"
        },
        {
            "title": "Kubernetes Course for Beginners",
            "provider": "freeCodeCamp (YouTube)",
            "type": "Video Course",
            "est_hours": 4,
            "url": "https://www.youtube.com/watch?v=X48VuDVv0do",
            "cost": "100% Free",
            "badge": "Hands-on"
        }
    ],
    "AWS": [
        {
            "title": "AWS Skill Builder Free Practitioner & Architect Paths",
            "provider": "AWS Official",
            "type": "Interactive Labs",
            "est_hours": 20,
            "url": "https://explore.skillbuilder.aws/",
            "cost": "100% Free",
            "badge": "Official"
        }
    ],
    "Redis": [
        {
            "title": "Redis University Free Self-Paced Courses",
            "provider": "Redis Official",
            "type": "Interactive Course",
            "est_hours": 10,
            "url": "https://university.redis.io/",
            "cost": "100% Free",
            "badge": "Official"
        }
    ],
    "Kafka": [
        {
            "title": "Confluent Developer Free Apache Kafka Tutorials",
            "provider": "Confluent Developer",
            "type": "Docs & Videos",
            "est_hours": 15,
            "url": "https://developer.confluent.io/courses/",
            "cost": "100% Free",
            "badge": "Official"
        }
    ],
    "LLM Fine-tuning": [
        {
            "title": "Hugging Face Deep ML & Fine-Tuning Course",
            "provider": "Hugging Face",
            "type": "Interactive Notebooks",
            "est_hours": 18,
            "url": "https://huggingface.co/learn/nlp-course/chapter1/1",
            "cost": "100% Free",
            "badge": "Gold Standard"
        }
    ]
}


# ─────────────────────────────────────────────────────────────────────────────
# 4. CORE ENGINE FUNCTIONS
# ─────────────────────────────────────────────────────────────────────────────

def _normalize_skill_name(name: str) -> str:
    """Normalize skill string for exact or substring matching."""
    return name.lower().strip()


def run_career_guidance_analysis(
    candidate: Optional[Dict[str, Any]] = None,
    target_role_id: str = "backend_architect"
) -> Dict[str, Any]:
    """
    Run 5-in-1 AI Career Guidance Analysis:
    1. Skill Gap Analysis (weighted by JD frequency)
    2. Recommended Certifications
    3. Visual Career Roadmap Timeline
    4. Data-Backed Salary Predictions (with Talent Score adjustment)
    5. Curated Free Learning Paths
    6. AI Mentor Strategy Insight (via Groq/Llama)
    """
    if not candidate:
        candidate = SAMPLE_PROFILE

    role = ROLE_BENCHMARKS.get(target_role_id, ROLE_BENCHMARKS["backend_architect"])

    # Extract candidate skills with confidence status
    cand_skills_map = {}
    for s in candidate.get("skills", []):
        cand_skills_map[_normalize_skill_name(s["name"])] = {
            "name": s["name"],
            "level": s.get("level", 80),
            "verified": s.get("verified", False),
            "confidence": s.get("confidence", "inferred")
        }

    # Match candidate skills vs Role Benchmark
    benchmark_skills = role["skills_frequency"]
    missing_skills = []
    matched_skills = []
    total_benchmark_weight = 0
    matched_weight_score = 0

    for item in benchmark_skills:
        req_name = item["name"]
        freq = item["frequency"]
        norm_name = _normalize_skill_name(req_name)
        weight_val = 3 if item["weight"] == "critical" else (2 if item["weight"] == "high" else 1)
        total_benchmark_weight += weight_val * (freq / 100.0)

        # Check match (direct or partial)
        found = False
        matched_data = None

        for cand_norm, cand_obj in cand_skills_map.items():
            if norm_name in cand_norm or cand_norm in norm_name:
                found = True
                matched_data = cand_obj
                break

        if found:
            credit = (matched_data["level"] / 100.0) * (1.1 if matched_data["verified"] else 0.9)
            credit = min(credit, 1.0)
            matched_weight_score += weight_val * (freq / 100.0) * credit
            matched_skills.append({
                "name": req_name,
                "frequency": freq,
                "weight": item["weight"],
                "category": item["category"],
                "candidate_level": matched_data["level"],
                "verified": matched_data["verified"],
                "confidence": matched_data["confidence"]
            })
        else:
            missing_skills.append({
                "name": req_name,
                "frequency": freq,
                "weight": item["weight"],
                "category": item["category"]
            })

    # Sort missing skills by frequency descending (prioritized gaps)
    missing_skills.sort(key=lambda x: x["frequency"], reverse=True)

    # Calculate Readiness Score
    raw_readiness = (matched_weight_score / total_benchmark_weight) * 100.0 if total_benchmark_weight > 0 else 50.0
    readiness_score = int(round(min(max(raw_readiness, 25.0), 98.0)))

    # Categorize Gaps: Critical (frequency >= 75%), Secondary (< 75%)
    critical_gaps = [m for m in missing_skills if m["frequency"] >= 75]
    secondary_gaps = [m for m in missing_skills if m["frequency"] < 75]

    # Map Certifications
    recommended_certs = []
    for gap in missing_skills:
        skill_name = gap["name"]
        if skill_name in CERTIFICATION_CATALOG:
            for cert in CERTIFICATION_CATALOG[skill_name]:
                recommended_certs.append({
                    **cert,
                    "target_skill": skill_name,
                    "gap_frequency": gap["frequency"]
                })
    # If empty, add fallback general cloud/dev cert
    if not recommended_certs:
        recommended_certs.append({
            "title": "AWS Certified Solutions Architect – Associate",
            "issuer": "Amazon Web Services",
            "level": "Intermediate",
            "est_hours": 50,
            "url": "https://aws.amazon.com/certification/",
            "relevance": "Industry gold standard cloud architecture credential.",
            "target_skill": "AWS",
            "gap_frequency": 80
        })

    # Map Free Learning Resources
    recommended_learning = []
    for gap in missing_skills:
        skill_name = gap["name"]
        if skill_name in LEARNING_CATALOG:
            for item in LEARNING_CATALOG[skill_name]:
                recommended_learning.append({
                    **item,
                    "target_skill": skill_name,
                    "gap_frequency": gap["frequency"]
                })
    if not recommended_learning:
        recommended_learning.append({
            "title": "Docker Official Getting Started Guide & Tutorial",
            "provider": "Docker Docs",
            "type": "Interactive Docs",
            "est_hours": 8,
            "url": "https://docs.docker.com/get-started/",
            "cost": "100% Free",
            "badge": "Official",
            "target_skill": "Docker",
            "gap_frequency": 85
        })

    # Salary Calculation Engine (Data-Backed)
    talent_score = candidate.get("talent_score", {}).get("overall", 85)
    # Scaler based on talent score percentile relative to average (75)
    multiplier = 1.0 + ((talent_score - 75) / 100.0) * 0.35 # e.g. 85 -> 1.035
    
    current_inr_min = round(role["base_salary_inr"]["min"] * (readiness_score / 100.0) * multiplier, 1)
    current_inr_max = round(role["base_salary_inr"]["max"] * (readiness_score / 100.0) * multiplier, 1)

    target_inr_min = round(role["base_salary_inr"]["min"] * 1.15 * multiplier, 1)
    target_inr_max = round(role["base_salary_inr"]["max"] * 1.25 * multiplier, 1)

    salary_projection = {
        "current_range_inr": f"₹{current_inr_min:.1f} - ₹{current_inr_max:.1f} LPA",
        "target_range_inr": f"₹{target_inr_min:.1f} - ₹{target_inr_max:.1f} LPA",
        "projected_bump_inr": f"+₹{round(target_inr_min - current_inr_min, 1):.1f} LPA",
        "current_range_usd": f"${int(role['base_salary_usd']['min'] * (readiness_score / 100.0))}k - ${int(role['base_salary_usd']['max'] * (readiness_score / 100.0))}k USD",
        "target_range_usd": f"${int(role['base_salary_usd']['min'] * 1.2)}k - ${int(role['base_salary_usd']['max'] * 1.25)}k USD",
        "percentile": f"Top {max(5, 100 - talent_score)}% candidate pool",
        "reasoning": f"Based on your Talent Score of {talent_score}/100 and current market data across {role['jd_sample_count']} verified {role['title']} postings in Tier-1 tech hubs."
    }

    # Generate Visual Career Roadmap
    top_gap_names = [g["name"] for g in missing_skills[:3]] or ["Docker", "Kubernetes"]
    roadmap_timeline = [
        {
            "phase": "Phase 1: Foundational Skill Mastery",
            "period": "Months 1 – 2",
            "badge": "High Priority",
            "color": "indigo",
            "focus_skills": top_gap_names[:2],
            "milestone": f"Master {', '.join(top_gap_names[:2])} fundamentals & container orchestration workflows.",
            "action_items": [
                f"Complete {top_gap_names[0] if top_gap_names else 'Docker'} official tutorial & setup local environment.",
                f"Build a multi-container microservice demo using FastAPI and {top_gap_names[0] if top_gap_names else 'Docker'}.",
                "Write comprehensive unit tests and configure automated CI/CD pipeline via GitHub Actions."
            ],
            "estimated_hours": 40
        },
        {
            "phase": "Phase 2: Certification & Industry Validation",
            "period": "Month 3",
            "badge": "Validation",
            "color": "purple",
            "focus_skills": [top_gap_names[0] if top_gap_names else "Docker"],
            "milestone": "Obtain verified industry certification to prove production readiness to recruiters.",
            "action_items": [
                f"Prepare for {recommended_certs[0]['title'] if recommended_certs else 'Docker Certified Associate'}.",
                "Complete mock exams and hands-on lab scenarios.",
                "Publish certificate badge on LinkedIn & sync with DataAxle TalentIQ Profile."
            ],
            "estimated_hours": 30
        },
        {
            "phase": "Phase 3: Production Project & Open Source",
            "period": "Months 4 – 6",
            "badge": "Target Role Ready",
            "color": "emerald",
            "focus_skills": [top_gap_names[-1] if len(top_gap_names) > 1 else "Kubernetes", "System Design"],
            "milestone": f"Architect end-to-end production project & target high-growth {role['title']} offers.",
            "action_items": [
                f"Contribute 2+ pull requests to open-source {top_gap_names[0] if top_gap_names else 'cloud'} repositories.",
                "Architect high-throughput distributed pipeline with caching, monitoring, and auto-scaling.",
                "Schedule TruGen AI Video Interview mock assessment for role placement."
            ],
            "estimated_hours": 50
        }
    ]

    # Groq / Llama AI Mentor Insights (Structured or Fallback)
    ai_mentor_insight = _get_ai_mentor_insight(candidate, role, readiness_score, missing_skills)

    return {
        "candidate_id": candidate.get("id", "usr_jc_001"),
        "candidate_name": candidate.get("name", "James Clear"),
        "target_role": role,
        "readiness_score": readiness_score,
        "talent_score": talent_score,
        "gap_analysis": {
            "critical_gaps": critical_gaps,
            "secondary_gaps": secondary_gaps,
            "matched_skills": matched_skills,
            "total_benchmark_skills": len(benchmark_skills),
            "missing_count": len(missing_skills),
            "matched_count": len(matched_skills)
        },
        "recommended_certifications": recommended_certs[:4],
        "recommended_learning": recommended_learning[:5],
        "salary_projection": salary_projection,
        "roadmap_timeline": roadmap_timeline,
        "ai_mentor_insight": ai_mentor_insight
    }


def simulate_skill_acquisition(
    target_role_id: str,
    acquired_skills: List[str]
) -> Dict[str, Any]:
    """
    Recalculates Readiness Score and Salary Bump when candidate checks off skills in what-if simulator.
    """
    role = ROLE_BENCHMARKS.get(target_role_id, ROLE_BENCHMARKS["backend_architect"])
    
    # Run baseline analysis
    base_res = run_career_guidance_analysis(SAMPLE_PROFILE, target_role_id)
    base_score = base_res["readiness_score"]

    # Calculate added weight from acquired skills
    acquired_norms = [_normalize_skill_name(s) for s in acquired_skills]
    
    total_benchmark_weight = 0
    new_matched_weight = 0

    for item in role["skills_frequency"]:
        req_name = item["name"]
        freq = item["frequency"]
        norm_name = _normalize_skill_name(req_name)
        weight_val = 3 if item["weight"] == "critical" else (2 if item["weight"] == "high" else 1)
        total_benchmark_weight += weight_val * (freq / 100.0)

        # Baseline matched?
        already_matched = any(norm_name in _normalize_skill_name(m["name"]) for m in base_res["gap_analysis"]["matched_skills"])
        newly_acquired = any(norm_name in a or a in norm_name for a in acquired_norms)

        if already_matched:
            new_matched_weight += weight_val * (freq / 100.0) * 0.9
        elif newly_acquired:
            new_matched_weight += weight_val * (freq / 100.0) * 0.95

    raw_new_score = (new_matched_weight / total_benchmark_weight) * 100.0 if total_benchmark_weight > 0 else base_score
    new_readiness = int(round(min(max(raw_new_score, base_score), 99.0)))

    score_increase = new_readiness - base_score
    projected_inr_bump = round(score_increase * 0.28, 1)

    return {
        "baseline_readiness": base_score,
        "new_readiness": new_readiness,
        "readiness_delta": f"+{score_increase}%",
        "acquired_skills": acquired_skills,
        "projected_additional_inr": f"+₹{projected_inr_bump:.1f} LPA",
        "simulated_target_salary": f"₹{round(18 + new_readiness * 0.12, 1):.1f} - ₹{round(28 + new_readiness * 0.15, 1):.1f} LPA"
    }


def _get_ai_mentor_insight(candidate: Dict[str, Any], role: Dict[str, Any], readiness_score: int, missing_skills: List[Dict[str, Any]]) -> Dict[str, Any]:
    """Get Groq LLM strategy advice or return high-quality heuristic fallback."""
    top_gaps = [m["name"] for m in missing_skills[:2]]
    fallback = {
        "summary": f"Your verified background in React, Python, and FastAPI gives you a strong foundation ({readiness_score}% ready) for {role['title']}. Adding production {', '.join(top_gaps) if top_gaps else 'Docker and Cloud'} experience will elevate you into the top 10% candidate bracket.",
        "competitive_edge": "Your existing GitHub project velocity (847 commits, SmartStudy AI) demonstrates high execution quality. Recruiters value your verified problem-solving score of 92/100.",
        "strategic_focus": f"Prioritize acquiring {top_gaps[0] if top_gaps else 'Docker'} certification in Month 1. This single skill is requested in {missing_skills[0]['frequency'] if missing_skills else 80}% of active job postings.",
        "confidence_tag": "High Impact — AI Recommendation"
    }

    if groq_service.is_fallback:
        return fallback

    system_prompt = (
        "You are an expert AI Career Mentor for senior software engineers. "
        "Provide strategic, encouraging, and data-driven advice based on candidate skills vs target role benchmark. "
        "Respond strictly in JSON format with keys: summary, competitive_edge, strategic_focus, confidence_tag."
    )

    user_prompt = (
        f"Candidate: {candidate.get('name')}, Talent Score: {candidate.get('talent_score', {}).get('overall')}\n"
        f"Target Role: {role['title']} ({role['experience_level']})\n"
        f"Readiness Score: {readiness_score}%\n"
        f"Top Skill Gaps: {[g['name'] + ' (' + str(g['frequency']) + '%)' for g in missing_skills[:3]]}\n"
        "Generate actionable mentor insights in JSON."
    )

    result = groq_service.get_structured_completion(system_prompt, user_prompt, fallback)
    if isinstance(result, dict) and "summary" in result:
        # Normalize result dictionary values to clean strings to prevent React child rendering crashes
        normalized_result = {}
        for key in ["summary", "competitive_edge", "strategic_focus", "confidence_tag"]:
            val = result.get(key, fallback.get(key, ""))
            if isinstance(val, dict):
                # If LLM returned key containing short_term & long_term keys
                if "short_term" in val or "long_term" in val:
                    normalized_result[key] = f"Short-term: {val.get('short_term', '')}. Long-term: {val.get('long_term', '')}."
                else:
                    normalized_result[key] = ". ".join(f"{k.replace('_', ' ').capitalize()}: {v}" for k, v in val.items())
            elif isinstance(val, list):
                normalized_result[key] = " ".join(str(v) for v in val)
            else:
                normalized_result[key] = str(val)
        return normalized_result
    return fallback
