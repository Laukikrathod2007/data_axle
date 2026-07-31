"""
Module 04 — AI Career Guidance System

Completely independent from Module 01. Takes a candidate profile as input,
compares against seeded role benchmarks, returns skill gaps, salary predictions,
certification recommendations, learning paths, and a visual career roadmap.

All reference data is SEEDED (not LLM-hallucinated) — salary bands, certifications,
learning resources, and role benchmarks are from curated tables.
Only the roadmap narrative is generated via Groq.
"""
import os
import json
from dotenv import load_dotenv

load_dotenv()

# ═══════════════════════════════════════════════════════════════
# SEEDED REFERENCE TABLES (curated, not AI-generated)
# ═══════════════════════════════════════════════════════════════

ROLE_BENCHMARKS = {
    "Software Engineer": {
        "required_skills": [
            {"name": "JavaScript", "frequency": 0.92, "importance": "critical"},
            {"name": "Git", "frequency": 0.88, "importance": "critical"},
            {"name": "SQL", "frequency": 0.82, "importance": "high"},
            {"name": "React", "frequency": 0.76, "importance": "high"},
            {"name": "Python", "frequency": 0.72, "importance": "high"},
            {"name": "TypeScript", "frequency": 0.68, "importance": "high"},
            {"name": "REST APIs", "frequency": 0.65, "importance": "medium"},
            {"name": "Docker", "frequency": 0.52, "importance": "medium"},
            {"name": "Testing", "frequency": 0.48, "importance": "medium"},
        ]
    },
    "Senior Software Engineer": {
        "required_skills": [
            {"name": "System Design", "frequency": 0.78, "importance": "critical"},
            {"name": "AWS", "frequency": 0.72, "importance": "critical"},
            {"name": "React", "frequency": 0.70, "importance": "high"},
            {"name": "TypeScript", "frequency": 0.68, "importance": "high"},
            {"name": "Python", "frequency": 0.65, "importance": "high"},
            {"name": "Kubernetes", "frequency": 0.58, "importance": "high"},
            {"name": "PostgreSQL", "frequency": 0.55, "importance": "medium"},
            {"name": "CI/CD", "frequency": 0.52, "importance": "medium"},
            {"name": "gRPC / Microservices", "frequency": 0.48, "importance": "medium"},
            {"name": "Leadership", "frequency": 0.45, "importance": "medium"},
        ]
    },
    "Full-Stack Developer": {
        "required_skills": [
            {"name": "JavaScript", "frequency": 0.94, "importance": "critical"},
            {"name": "React", "frequency": 0.86, "importance": "critical"},
            {"name": "Node.js", "frequency": 0.80, "importance": "high"},
            {"name": "TypeScript", "frequency": 0.74, "importance": "high"},
            {"name": "SQL", "frequency": 0.70, "importance": "high"},
            {"name": "Python", "frequency": 0.62, "importance": "medium"},
            {"name": "Docker", "frequency": 0.55, "importance": "medium"},
            {"name": "AWS", "frequency": 0.50, "importance": "medium"},
        ]
    },
    "Data Scientist": {
        "required_skills": [
            {"name": "Python", "frequency": 0.96, "importance": "critical"},
            {"name": "SQL", "frequency": 0.88, "importance": "critical"},
            {"name": "Machine Learning", "frequency": 0.82, "importance": "critical"},
            {"name": "Statistics", "frequency": 0.76, "importance": "high"},
            {"name": "Pandas", "frequency": 0.72, "importance": "high"},
            {"name": "TensorFlow/PyTorch", "frequency": 0.65, "importance": "high"},
            {"name": "Data Visualization", "frequency": 0.60, "importance": "medium"},
            {"name": "Spark", "frequency": 0.48, "importance": "medium"},
        ]
    },
    "ML Engineer": {
        "required_skills": [
            {"name": "Python", "frequency": 0.94, "importance": "critical"},
            {"name": "TensorFlow/PyTorch", "frequency": 0.85, "importance": "critical"},
            {"name": "Machine Learning", "frequency": 0.80, "importance": "critical"},
            {"name": "SQL", "frequency": 0.72, "importance": "high"},
            {"name": "Docker", "frequency": 0.65, "importance": "high"},
            {"name": "Kubernetes", "frequency": 0.55, "importance": "medium"},
            {"name": "MLOps", "frequency": 0.50, "importance": "medium"},
            {"name": "AWS", "frequency": 0.48, "importance": "medium"},
        ]
    },
    "DevOps Engineer": {
        "required_skills": [
            {"name": "Docker", "frequency": 0.92, "importance": "critical"},
            {"name": "Kubernetes", "frequency": 0.85, "importance": "critical"},
            {"name": "AWS", "frequency": 0.82, "importance": "critical"},
            {"name": "CI/CD", "frequency": 0.78, "importance": "critical"},
            {"name": "Linux", "frequency": 0.75, "importance": "high"},
            {"name": "Terraform", "frequency": 0.68, "importance": "high"},
            {"name": "Python", "frequency": 0.62, "importance": "medium"},
            {"name": "Prometheus/Grafana", "frequency": 0.55, "importance": "medium"},
        ]
    },
}

SALARY_BANDS = {
    "Software Engineer": {
        "0-2":  {"bangalore": {"min": 6, "max": 15, "median": 10}, "delhi": {"min": 5, "max": 12, "median": 8}, "mumbai": {"min": 5, "max": 14, "median": 9}, "remote": {"min": 8, "max": 18, "median": 12}},
        "3-5":  {"bangalore": {"min": 12, "max": 25, "median": 18}, "delhi": {"min": 10, "max": 22, "median": 15}, "mumbai": {"min": 11, "max": 24, "median": 16}, "remote": {"min": 15, "max": 30, "median": 22}},
        "5-8":  {"bangalore": {"min": 22, "max": 45, "median": 32}, "delhi": {"min": 18, "max": 38, "median": 26}, "mumbai": {"min": 20, "max": 42, "median": 30}, "remote": {"min": 25, "max": 50, "median": 36}},
        "8+":   {"bangalore": {"min": 35, "max": 80, "median": 55}, "delhi": {"min": 28, "max": 65, "median": 45}, "mumbai": {"min": 30, "max": 75, "median": 50}, "remote": {"min": 40, "max": 90, "median": 60}},
    },
    "Senior Software Engineer": {
        "3-5":  {"bangalore": {"min": 22, "max": 40, "median": 30}, "delhi": {"min": 18, "max": 35, "median": 26}, "mumbai": {"min": 20, "max": 38, "median": 28}, "remote": {"min": 25, "max": 45, "median": 33}},
        "5-8":  {"bangalore": {"min": 30, "max": 55, "median": 42}, "delhi": {"min": 25, "max": 48, "median": 35}, "mumbai": {"min": 28, "max": 52, "median": 40}, "remote": {"min": 35, "max": 60, "median": 46}},
        "8+":   {"bangalore": {"min": 45, "max": 90, "median": 65}, "delhi": {"min": 38, "max": 75, "median": 55}, "mumbai": {"min": 42, "max": 85, "median": 60}, "remote": {"min": 50, "max": 100, "median": 72}},
    },
    "Full-Stack Developer": {
        "0-2":  {"bangalore": {"min": 5, "max": 14, "median": 9}, "delhi": {"min": 4, "max": 10, "median": 7}, "mumbai": {"min": 5, "max": 12, "median": 8}, "remote": {"min": 7, "max": 16, "median": 10}},
        "3-5":  {"bangalore": {"min": 10, "max": 22, "median": 16}, "delhi": {"min": 8, "max": 18, "median": 13}, "mumbai": {"min": 9, "max": 20, "median": 15}, "remote": {"min": 12, "max": 28, "median": 20}},
        "5-8":  {"bangalore": {"min": 18, "max": 38, "median": 28}, "delhi": {"min": 15, "max": 32, "median": 22}, "mumbai": {"min": 16, "max": 35, "median": 25}, "remote": {"min": 22, "max": 45, "median": 32}},
    },
    "Data Scientist": {
        "0-2":  {"bangalore": {"min": 8, "max": 18, "median": 12}, "delhi": {"min": 6, "max": 14, "median": 10}, "remote": {"min": 10, "max": 22, "median": 15}},
        "3-5":  {"bangalore": {"min": 15, "max": 30, "median": 22}, "delhi": {"min": 12, "max": 25, "median": 18}, "remote": {"min": 18, "max": 35, "median": 26}},
        "5-8":  {"bangalore": {"min": 25, "max": 50, "median": 36}, "delhi": {"min": 20, "max": 42, "median": 30}, "remote": {"min": 30, "max": 60, "median": 42}},
    },
    "ML Engineer": {
        "3-5":  {"bangalore": {"min": 18, "max": 35, "median": 26}, "delhi": {"min": 15, "max": 30, "median": 22}, "remote": {"min": 20, "max": 40, "median": 30}},
        "5-8":  {"bangalore": {"min": 30, "max": 55, "median": 40}, "delhi": {"min": 25, "max": 48, "median": 35}, "remote": {"min": 35, "max": 65, "median": 46}},
    },
    "DevOps Engineer": {
        "3-5":  {"bangalore": {"min": 15, "max": 30, "median": 22}, "delhi": {"min": 12, "max": 25, "median": 18}, "remote": {"min": 18, "max": 35, "median": 26}},
        "5-8":  {"bangalore": {"min": 25, "max": 48, "median": 35}, "delhi": {"min": 20, "max": 40, "median": 28}, "remote": {"min": 30, "max": 55, "median": 40}},
    },
}

CERTIFICATIONS_REF = [
    {"name": "AWS Solutions Architect Associate", "provider": "Amazon Web Services", "cost": 150, "weeks": 8, "skills": ["AWS"], "roi": "Avg ₹5L salary bump post-cert in India", "url": "https://aws.amazon.com/certification/"},
    {"name": "CKAD — Certified Kubernetes App Developer", "provider": "CNCF / Linux Foundation", "cost": 395, "weeks": 10, "skills": ["Kubernetes"], "roi": "18% salary premium for K8s certified", "url": "https://training.linuxfoundation.org/"},
    {"name": "Grokking the System Design Interview", "provider": "DesignGurus / Educative", "cost": 79, "weeks": 6, "skills": ["System Design"], "roi": "Unlocks Senior+ interview loops", "url": "https://www.educative.io/courses/grokking-system-design"},
    {"name": "Google Professional Cloud Architect", "provider": "Google Cloud", "cost": 200, "weeks": 10, "skills": ["GCP", "Cloud Architecture"], "roi": "Top 3 highest-paying cloud cert", "url": "https://cloud.google.com/certification/"},
    {"name": "CKA — Certified Kubernetes Administrator", "provider": "CNCF", "cost": 395, "weeks": 8, "skills": ["Kubernetes"], "roi": "Industry standard for DevOps roles", "url": "https://training.linuxfoundation.org/"},
    {"name": "Terraform Associate", "provider": "HashiCorp", "cost": 70, "weeks": 4, "skills": ["Terraform", "IaC"], "roi": "Fastest ROI — IaC is mandatory for DevOps", "url": "https://www.hashicorp.com/certification/"},
    {"name": "AWS Machine Learning Specialty", "provider": "Amazon Web Services", "cost": 300, "weeks": 10, "skills": ["Machine Learning", "AWS"], "roi": "ML + cloud = 30% premium in India", "url": "https://aws.amazon.com/certification/"},
    {"name": "PCEP / PCAP Python Certification", "provider": "Python Institute", "cost": 59, "weeks": 3, "skills": ["Python"], "roi": "Validates Python depth for DS/ML roles", "url": "https://pythoninstitute.org/"},
]

LEARNING_RESOURCES = [
    {"topic": "System Design", "priority": "P0", "resources": [
        {"type": "book", "title": "Designing Data-Intensive Applications", "author": "Martin Kleppmann"},
        {"type": "course", "title": "System Design for Interviews", "platform": "ByteByteGo", "cost": 199},
        {"type": "practice", "title": "Build URL shortener, rate limiter, chat system", "platform": "Self-directed"},
    ], "hours": 60},
    {"topic": "AWS Cloud", "priority": "P1", "resources": [
        {"type": "certification", "title": "AWS SAA-C03", "platform": "AWS"},
        {"type": "hands-on", "title": "Deploy full-stack app on ECS + RDS + S3", "platform": "AWS Free Tier"},
    ], "hours": 50},
    {"topic": "Kubernetes", "priority": "P1", "resources": [
        {"type": "course", "title": "Kubernetes for Developers", "platform": "KodeKloud", "cost": 15},
        {"type": "practice", "title": "Migrate Docker Compose to K8s manifests", "platform": "Minikube"},
    ], "hours": 40},
    {"topic": "CI/CD Pipelines", "priority": "P2", "resources": [
        {"type": "course", "title": "GitHub Actions in Action", "platform": "Frontend Masters", "cost": 39},
        {"type": "practice", "title": "Set up auto-deploy for your GitHub project", "platform": "GitHub Actions"},
    ], "hours": 20},
    {"topic": "Machine Learning", "priority": "P1", "resources": [
        {"type": "course", "title": "ML Specialization", "platform": "Coursera / Andrew Ng", "cost": 0},
        {"type": "book", "title": "Hands-On ML with Scikit-Learn & TensorFlow", "author": "Aurélien Géron"},
    ], "hours": 80},
    {"topic": "Data Engineering", "priority": "P2", "resources": [
        {"type": "course", "title": "Data Engineering Zoomcamp", "platform": "DataTalksClub", "cost": 0},
        {"type": "practice", "title": "Build ETL pipeline with Airflow + Spark", "platform": "Self-directed"},
    ], "hours": 50},
    {"topic": "Leadership & Communication", "priority": "P2", "resources": [
        {"type": "book", "title": "The Manager's Path", "author": "Camille Fournier"},
        {"type": "course", "title": "Technical Leadership", "platform": "Pluralsight", "cost": 29},
    ], "hours": 15},
]


# ═══════════════════════════════════════════════════════════════
# MODULE 01 → MODULE 04 ADAPTER
# ═══════════════════════════════════════════════════════════════

def adapt_profile(fused_profile: dict) -> dict:
    """Extract career-guidance-relevant fields from Module 01 fused profile."""
    p = fused_profile.get("profile", fused_profile)
    get_val = lambda k: p.get(k, {}).get("value", "") if isinstance(p.get(k), dict) else p.get(k, "")

    skills_raw = fused_profile.get("skills", [])
    skills = [s.get("name", str(s)) if isinstance(s, dict) else str(s) for s in skills_raw]

    return {
        "name": get_val("name"),
        "current_role": get_val("current_role"),
        "years_of_experience": int(get_val("years_of_experience") or 0),
        "location": get_val("location"),
        "skills": skills,
    }


# ═══════════════════════════════════════════════════════════════
# GAP ANALYSIS ENGINE
# ═══════════════════════════════════════════════════════════════

def _find_benchmark(target_role: str) -> dict:
    """Fuzzy match target role to a benchmark."""
    for key in ROLE_BENCHMARKS:
        if key.lower() in target_role.lower() or target_role.lower() in key.lower():
            return ROLE_BENCHMARKS[key]
    return ROLE_BENCHMARKS.get("Software Engineer", {"required_skills": []})


def _match_skill_to_benchmark(candidate_skills: list[str], benchmark: dict) -> dict:
    """Compare candidate skills against role benchmark."""
    candidate_lower = {s.lower() for s in candidate_skills}
    matched = []
    missing = []

    for req in benchmark["required_skills"]:
        if req["name"].lower() in candidate_lower:
            matched.append({"skill": req["name"], "importance": req["importance"], "frequency": req["frequency"], "gap": "none"})
        else:
            missing.append(req)

    # Identify skills candidate has that benchmark doesn't require (bonus)
    required_lower = {r["name"].lower() for r in benchmark["required_skills"]}
    bonus = [s for s in candidate_skills if s.lower() not in required_lower]

    gap_score = round((len(missing) / max(len(benchmark["required_skills"]), 1)) * 100)
    readiness = 100 - gap_score

    return {
        "matched_skills": matched,
        "missing_skills": missing,
        "bonus_skills": bonus,
        "gap_score": gap_score,
        "readiness_pct": readiness,
        "total_required": len(benchmark["required_skills"]),
    }


def _lookup_salary(role: str, exp_years: int, location: str) -> dict:
    """Look up salary band from seeded data — NO LLM."""
    # Map experience to bucket
    if exp_years <= 2: bucket = "0-2"
    elif exp_years <= 5: bucket = "3-5"
    elif exp_years <= 8: bucket = "5-8"
    else: bucket = "8+"

    # Fuzzy match role
    role_data = None
    for key in SALARY_BANDS:
        if key.lower() in role.lower() or role.lower() in key.lower():
            role_data = SALARY_BANDS[key]
            break
    if not role_data:
        role_data = SALARY_BANDS.get("Software Engineer", {})

    # Match experience bucket
    buckets = role_data
    exp_data = buckets.get(bucket, list(buckets.values())[0] if buckets else {"min": 10, "max": 30, "median": 20})

    # Match location
    city = location.lower().replace(" ", "") if location else "remote"
    loc_data = exp_data.get(city, exp_data.get("remote", {"min": 15, "max": 35, "median": 25}))

    return {
        "min_inr_lakhs": loc_data["min"],
        "max_inr_lakhs": loc_data["max"],
        "median_inr_lakhs": loc_data["median"],
        "bucket": bucket,
        "city_matched": city,
        "source": "Seeded salary bands table — not AI hallucinated",
    }


def _recommend_certs(missing_skills: list) -> list:
    """Match missing skills to certifications from curated reference table."""
    missing_names = {s["name"].lower() for s in missing_skills}
    recommended = []
    for cert in CERTIFICATIONS_REF:
        for sk in cert["skills"]:
            if sk.lower() in missing_names:
                recommended.append(cert)
                break
    # Deduplicate, cap at 5
    seen = set()
    result = []
    for c in recommended:
        if c["name"] not in seen:
            seen.add(c["name"])
            result.append(c)
    return result[:5]


def _recommend_learning(missing_skills: list) -> list:
    """Match missing skills to learning resources from curated table."""
    missing_names = {s["name"].lower() for s in missing_skills}
    missing_priorities = []
    for s in missing_skills:
        if s.get("importance") == "critical": missing_priorities.append("P0")
        elif s.get("importance") == "high": missing_priorities.append("P1")

    recommended = []
    for res in LEARNING_RESOURCES:
        topic_lower = res["topic"].lower()
        for ms in missing_names:
            if ms in topic_lower or topic_lower in ms:
                matched = dict(res)
                # Adjust priority based on missing skill importance
                if "P0" in missing_priorities and topic_lower in {s["name"].lower() for s in missing_skills if s.get("importance") == "critical"}:
                    matched["priority"] = "P0 — start this week"
                elif "P1" in missing_priorities:
                    matched["priority"] = "P1 — within 2 weeks"
                recommended.append(matched)
                break
    return recommended[:4]


# ═══════════════════════════════════════════════════════════════
# ROADMAP GENERATION (Groq — the ONLY LLM call)
# ═══════════════════════════════════════════════════════════════

ROADMAP_PROMPT = """Build a career roadmap for this candidate to reach their target role.

Candidate: {name} | Current: {current_role} ({years}y exp) | Target: {target_role}
Location: {location}
Matched skills: {matched_count} | Missing: {missing_list}
Gap score: {gap_score}% | Readiness: {readiness}%

Create a realistic 4-phase timeline (8 months total, 12 hrs/week).
OUTPUT ONLY VALID JSON:
{{
  "timeline": [
    {{
      "phase": "Month 1-2: Foundation",
      "milestones": ["3-4 concrete, measurable milestones"],
      "target_skills_gained": ["1-2 skill names"]
    }},
    {{
      "phase": "Month 3-4: Deepen",
      "milestones": ["3-4 milestones"],
      "target_skills_gained": ["1-2 skills"]
    }},
    {{
      "phase": "Month 5-6: Master",
      "milestones": ["3-4 milestones"],
      "target_skills_gained": ["1-2 skills"]
    }},
    {{
      "phase": "Month 7-8: Interview Ready",
      "milestones": ["Mock interviews, apply to companies"],
      "target_outcome": "Target role offer"
    }}
  ],
  "total_duration_months": 8,
  "weekly_hours_required": 12,
  "confidence": "high|medium"
}}"""


def _generate_roadmap(candidate: dict, target_role: str, missing_skills: list, gap_score: int, readiness: int) -> dict:
    """Generate career roadmap via Groq. Falls back to static template."""
    groq_keys = [
        os.getenv("GROQ_API_KEY", ""),
        os.getenv("GROQ_API_KEY_2", ""),
    ]
    groq_keys = [k for k in groq_keys if k]

    prompt = ROADMAP_PROMPT.format(
        name=candidate.get("name", "Candidate"),
        current_role=candidate.get("current_role", "Engineer"),
        years=candidate.get("years_of_experience", 3),
        target_role=target_role,
        location=candidate.get("location", "India"),
        matched_count=len([s for s in missing_skills if s]) if isinstance(missing_skills, list) else 0,
        missing_list=", ".join([s.get("name", "") for s in (missing_skills or [])]),
        gap_score=gap_score,
        readiness=readiness,
    )

    for idx, key in enumerate(groq_keys):
        try:
            from groq import Groq
            client = Groq(api_key=key)
            r = client.chat.completions.create(
                model="llama-3.3-70b-versatile",
                messages=[{"role": "system", "content": "You build career roadmaps. Output ONLY valid JSON."}, {"role": "user", "content": prompt}],
                temperature=0.3,
                max_tokens=1024,
            )
            text = r.choices[0].message.content.strip()
            if text.startswith("```"): text = text.split("\n", 1)[1]
            if text.endswith("```"): text = text[:-3]
            result = json.loads(text.strip())
            result["_method"] = f"groq-{idx+1}"
            return result
        except Exception as e:
            print(f"[Career] Groq roadmap #{idx+1} failed: {str(e)[:60]}")

    # Static fallback
    return {
        "timeline": [
            {"phase": "Month 1-2: Foundation", "milestones": ["Complete courses on top 2 missing skills", "Build 1 side project", "Join relevant communities"], "target_skills_gained": [missing_skills[0]["name"] if missing_skills else "Core skill"]},
            {"phase": "Month 3-4: Deepen", "milestones": ["Earn 1 certification", "Contribute to open source", "Write technical blog posts"], "target_skills_gained": [missing_skills[1]["name"] if len(missing_skills) > 1 else "Secondary skill"]},
            {"phase": "Month 5-6: Master", "milestones": ["Lead a project end-to-end", "Mentor junior devs", "Speak at a meetup"], "target_skills_gained": ["System Design", "Leadership"]},
            {"phase": "Month 7-8: Interview Ready", "milestones": ["30 mock interviews", "Apply to 20 target companies", "Negotiate offers"], "target_outcome": target_role},
        ],
        "total_duration_months": 8,
        "weekly_hours_required": 12,
        "confidence": "medium",
        "_method": "static-template",
    }


# ═══════════════════════════════════════════════════════════════
# MAIN ENTRY POINT
# ═══════════════════════════════════════════════════════════════

def generate_career_guidance(fused_profile: dict = None, target_role: str = "Senior Software Engineer", candidate: dict = None) -> dict:
    """
    Full career guidance report from Module 01 profile.
    
    Accepts either:
    - fused_profile from Module 01 (POST /api/profile/fuse output)
    - candidate dict directly with {name, current_role, years_of_experience, location, skills}
    """
    if fused_profile:
        candidate = adapt_profile(fused_profile)
    elif not candidate:
        candidate = {"name": "Candidate", "current_role": "Software Engineer", "years_of_experience": 3, "location": "Bangalore", "skills": ["React", "Python"]}

    benchmark = _find_benchmark(target_role)
    gaps = _match_skill_to_benchmark(candidate.get("skills", []), benchmark)
    current_salary = _lookup_salary(candidate.get("current_role", "Software Engineer"), candidate.get("years_of_experience", 3), candidate.get("location", "Bangalore"))
    target_salary = _lookup_salary(target_role, candidate.get("years_of_experience", 3) + 2, candidate.get("location", "Bangalore"))
    certifications = _recommend_certs(gaps["missing_skills"])
    learning = _recommend_learning(gaps["missing_skills"])
    roadmap = _generate_roadmap(candidate, target_role, gaps["missing_skills"], gaps["gap_score"], gaps["readiness_pct"])

    return {
        "candidate": candidate,
        "target_role": target_role,
        "generated_at": __import__("datetime").datetime.now().isoformat(),

        "skill_gap_analysis": {
            **gaps,
            "target_role_benchmark": benchmark["required_skills"],
        },
        "salary_prediction": {
            "current_band": current_salary,
            "target_band": target_salary,
            "projected_growth": f"₹{current_salary['median_inr_lakhs']}L → ₹{target_salary['median_inr_lakhs']}L",
            "confidence": "high — based on seeded salary reference data",
        },
        "recommended_certifications": certifications,
        "learning_recommendations": learning,
        "career_roadmap": roadmap,
    }
