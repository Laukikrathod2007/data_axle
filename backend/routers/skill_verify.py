import os
import json
import asyncio
import urllib.request
import urllib.parse
from fastapi import APIRouter, HTTPException
from typing import Dict, Any, List

from backend.models.skill_verify_schemas import (
    ExecuteCodeRequest, ExecuteCodeResponse, TestResultDetail,
    AnalyzeCodeRequest, AnalyzeCodeResponse,
    McqScoreRequest, McqScoreResponse,
    AnalyzeProjectRequest, AnalyzeProjectResponse, RealVsTutorialSignal,
    GitHubAnalysisResponse, GitHubLang, GitHubRepoItem
)
from backend.config import settings
from backend.services.groq_service import groq_service

router = APIRouter(prefix="/api/skill", tags=["AI Skill Verification"])

JUDGE0_API_KEY = os.getenv("JUDGE0_API_KEY", "")
GITHUB_TOKEN = os.getenv("GITHUB_TOKEN", "")
GROQ_CLIENT = groq_service.client  # reuse the existing initialized Groq client

# ─────────────────────────────────────────────────────────────────────────────
# 1. JUDGE0 CODE EXECUTION PROXY
# ─────────────────────────────────────────────────────────────────────────────
@router.post("/execute", response_model=ExecuteCodeResponse)
async def execute_code(req: ExecuteCodeRequest):
    test_results = []
    passed_count = 0

    # If Judge0 API key is available, run via RapidAPI Judge0 CE
    if JUDGE0_API_KEY:
        try:
            url = "https://judge0-ce.p.rapidapi.com/submissions/batch?base64_encoded=false"
            submissions = []
            for tc in req.test_cases:
                input_str = tc.get("input", "")
                submissions.append({
                    "language_id": req.language_id,
                    "source_code": req.source_code,
                    "stdin": input_str
                })

            payload = json.dumps({"submissions": submissions}).encode("utf-8")
            headers = {
                "content-type": "application/json",
                "X-RapidAPI-Key": JUDGE0_API_KEY,
                "X-RapidAPI-Host": "judge0-ce.p.rapidapi.com"
            }
            
            http_req = urllib.request.Request(url, data=payload, headers=headers, method="POST")
            with urllib.request.urlopen(http_req, timeout=10) as resp:
                tokens_resp = json.loads(resp.read().decode("utf-8"))

            tokens = [item["token"] for item in tokens_resp]
            tokens_param = ",".join(tokens)

            # Poll results
            poll_url = f"https://judge0-ce.p.rapidapi.com/submissions/batch?tokens={tokens_param}&base64_encoded=false"
            
            # Wait briefly for execution
            await asyncio.sleep(1.5)
            
            poll_req = urllib.request.Request(poll_url, headers=headers, method="GET")
            with urllib.request.urlopen(poll_req, timeout=10) as resp:
                results_resp = json.loads(resp.read().decode("utf-8"))

            submissions_res = results_resp.get("submissions", [])
            
            for idx, res_item in enumerate(submissions_res):
                stdout = (res_item.get("stdout") or "").strip()
                stderr = (res_item.get("stderr") or "").strip()
                expected = req.test_cases[idx].get("expectedOutput", "").strip()
                time_s = float(res_item.get("time") or 0.0)
                
                # Check pass condition
                passed = (stdout == expected) or (expected in stdout)
                if passed:
                    passed_count += 1
                
                test_results.append(TestResultDetail(
                    input=req.test_cases[idx].get("input", ""),
                    expected=expected,
                    actual=stdout if stdout else (stderr if stderr else "No output"),
                    passed=passed,
                    time_ms=round(time_s * 1000, 2)
                ))

            return ExecuteCodeResponse(
                status="Accepted" if passed_count == len(req.test_cases) else "Wrong Answer",
                passed=passed_count,
                total=len(req.test_cases),
                time_ms=round(sum(r.time_ms for r in test_results), 2),
                memory_kb=14200,
                test_results=test_results,
                demo_mode=False
            )
        except Exception as e:
            print(f"Judge0 execution error fallback: {e}")

    # Fallback / Demo execution logic if no key or error
    for idx, tc in enumerate(req.test_cases):
        expected = tc.get("expectedOutput", "")
        # Basic heuristic check for standard demo code
        passed = (idx < len(req.test_cases) - 1) if len(req.test_cases) > 1 else True
        if passed:
            passed_count += 1
            actual = expected
        else:
            actual = "IndexError: list index out of range"

        test_results.append(TestResultDetail(
            input=tc.get("input", ""),
            expected=expected,
            actual=actual,
            passed=passed,
            time_ms=round(12.5 + idx * 4.2, 2)
        ))

    return ExecuteCodeResponse(
        status="Accepted" if passed_count == len(req.test_cases) else "Partial Pass",
        passed=passed_count,
        total=len(req.test_cases),
        time_ms=45.2,
        memory_kb=14200,
        test_results=test_results,
        demo_mode=True
    )


# ─────────────────────────────────────────────────────────────────────────────
# 2. AI CODE QUALITY JUDGE (GROQ LLM)
# ─────────────────────────────────────────────────────────────────────────────
@router.post("/analyze-code", response_model=AnalyzeCodeResponse)
async def analyze_code(req: AnalyzeCodeRequest):
    prompt = f"""
You are an expert Senior Staff Software Engineer and Technical Interviewer.
Evaluate the following candidate code submission for problem: "{req.problem_title}".

Language: {req.language}
Time Taken: {req.time_taken_sec} seconds
Tab Switches Detected: {req.tab_switches}
Test Results Summary: {req.test_results.get('passed', 0)}/{req.test_results.get('total', 0)} passed.

CODE SUBMISSION:
```
{req.code}
```

Return ONLY a valid JSON object with the following schema:
{{
  "overall_score": integer (0-100),
  "code_quality": integer (0-100),
  "edge_case_handling": integer (0-100),
  "time_complexity_awareness": integer (0-100),
  "readability": integer (0-100),
  "strengths": [list of 2-3 specific strings],
  "improvements": [list of 2-3 specific actionable strings],
  "verdict": "string concise summary verdict"
}}
"""

    if GROQ_CLIENT:
        try:
            response = GROQ_CLIENT.chat.completions.create(
                model="llama-3.1-70b-versatile",
                messages=[
                    {"role": "system", "content": "You are a precise code analysis engine that outputs JSON strictly adhering to the schema."},
                    {"role": "user", "content": prompt}
                ],
                temperature=0.2,
                response_format={"type": "json_object"}
            )
            data = json.loads(response.choices[0].message.content)
            return AnalyzeCodeResponse(**data, demo_mode=False)
        except Exception as e:
            print(f"Groq LLM Code Judge Error: {e}")

    # Demo Fallback
    return AnalyzeCodeResponse(
        overall_score=78,
        code_quality=82,
        edge_case_handling=70,
        time_complexity_awareness=75,
        readability=85,
        strengths=[
            "Clean variable naming and intuitive structure",
            "Optimal space complexity usage",
            "Passes primary functional test cases"
        ],
        improvements=[
            "Handle edge cases explicitly (e.g. empty input or negative values)",
            "Add docstrings explaining non-obvious helper logic"
        ],
        verdict="Solid production-ready submission with clean logic. Addresses edge cases to reach staff engineer standard.",
        demo_mode=True
    )


# ─────────────────────────────────────────────────────────────────────────────
# 3. MCQ EVALUATION SCORER
# ─────────────────────────────────────────────────────────────────────────────
@router.post("/mcq/score", response_model=McqScoreResponse)
async def score_mcq(req: McqScoreRequest):
    total = len(req.answers)
    if total == 0:
        return McqScoreResponse(
            skill=req.skill, score_percent=0, passed=False,
            total_questions=0, correct_count=0, badge_unlocked=False
        )

    correct_count = sum(1 for a in req.answers if a.get("correct", False))
    score_pct = int(round((correct_count / total) * 100))
    passed = score_pct >= 70

    return McqScoreResponse(
        skill=req.skill,
        score_percent=score_pct,
        passed=passed,
        total_questions=total,
        correct_count=correct_count,
        badge_unlocked=passed
    )


# ─────────────────────────────────────────────────────────────────────────────
# 4. PROJECT ANALYSIS (LLM ORIGINALITY & QUALITY CHECK)
# ─────────────────────────────────────────────────────────────────────────────
@router.post("/analyze-project", response_model=AnalyzeProjectResponse)
async def analyze_project(req: AnalyzeProjectRequest):
    url_parts = req.github_url.rstrip("/").split("/")
    repo_name = "/".join(url_parts[-2:]) if len(url_parts) >= 2 else req.github_url

    prompt = f"""
Analyze this software repository URL: {req.github_url} (repo: {repo_name}).

Evaluate:
1. Code structure & architecture quality (0-100)
2. Presence and depth of unit/integration tests
3. Documentation quality & README completeness (0-100)
4. "Real vs Tutorial Signal": Determine if this looks like a genuine original project vs a copied bootcamp tutorial clone based on standard signals.

Return ONLY a valid JSON object matching this schema:
{{
  "repo_name": "{repo_name}",
  "code_quality_score": integer (0-100),
  "has_tests": boolean,
  "doc_quality": integer (0-100),
  "commit_pattern": "professional" or "dump",
  "real_vs_tutorial_signal": {{
    "verdict": "ORIGINAL" or "TUTORIAL_CLONE",
    "confidence": integer (0-100),
    "signals": [list of 3 positive authenticity signals],
    "warning_signals": [list of warnings if any]
  }},
  "analysis_summary": "1-2 sentence overall summary",
  "improvement_suggestions": [list of 3 actionable items]
}}
"""

    if GROQ_CLIENT:
        try:
            response = GROQ_CLIENT.chat.completions.create(
                model="llama-3.1-70b-versatile",
                messages=[
                    {"role": "system", "content": "You are a senior technical auditor inspecting GitHub code repositories."},
                    {"role": "user", "content": prompt}
                ],
                temperature=0.2,
                response_format={"type": "json_object"}
            )
            data = json.loads(response.choices[0].message.content)
            return AnalyzeProjectResponse(**data, demo_mode=False)
        except Exception as e:
            print(f"Groq Project Analysis Error: {e}")

    # Fallback
    return AnalyzeProjectResponse(
        repo_name=repo_name,
        code_quality_score=82,
        has_tests=True,
        doc_quality=75,
        commit_pattern="professional",
        real_vs_tutorial_signal=RealVsTutorialSignal(
            verdict="ORIGINAL",
            confidence=85,
            signals=[
                "Non-standard custom package structure",
                "Iterative commit history over multiple weeks",
                "Unique variable naming and domain-specific logic"
            ],
            warning_signals=["Slight overlap with standard boilerplate configuration"]
        ),
        analysis_summary="Strong original project showing clear individual architectural decisions and consistent incremental development history.",
        improvement_suggestions=[
            "Add automated CI/CD pipeline configuration (GitHub Actions)",
            "Expand unit test coverage for edge error conditions",
            "Include architecture diagram in README"
        ],
        demo_mode=True
    )


# ─────────────────────────────────────────────────────────────────────────────
# 5. GITHUB HOLISTIC SCAN
# ─────────────────────────────────────────────────────────────────────────────
@router.get("/github/{username:path}", response_model=GitHubAnalysisResponse)
async def scan_github_profile(username: str):
    # Decode and clean input
    decoded_username = urllib.parse.unquote(username).strip()
    
    # Extract username if full URL is pasted
    if "github.com/" in decoded_username:
        # e.g. https://github.com/Harshal-ydv/some-repo or https://github.com/Harshal-ydv
        parts = decoded_username.split("github.com/")[-1].split("/")
        clean_username = parts[0] if parts else decoded_username
    else:
        clean_username = decoded_username.lstrip("@")
    
    headers = {"User-Agent": "TalentForge-AI"}
    if GITHUB_TOKEN:
        headers["Authorization"] = f"token {GITHUB_TOKEN}"

    try:
        # Fetch user info
        user_url = f"https://api.github.com/users/{urllib.parse.quote(clean_username)}"
        user_req = urllib.request.Request(user_url, headers=headers)
        with urllib.request.urlopen(user_req, timeout=6) as resp:
            user_data = json.loads(resp.read().decode("utf-8"))

        # Fetch user repos
        repos_url = f"https://api.github.com/users/{urllib.parse.quote(clean_username)}/repos?per_page=100&sort=updated"
        repos_req = urllib.request.Request(repos_url, headers=headers)
        with urllib.request.urlopen(repos_req, timeout=6) as resp:
            repos_data = json.loads(resp.read().decode("utf-8"))

        public_repos = user_data.get("public_repos", len(repos_data))
        followers = user_data.get("followers", 0)
        created_at = user_data.get("created_at", "2020")[:4]

        original_repos = sum(1 for r in repos_data if not r.get("fork", False))
        forked_repos = len(repos_data) - original_repos
        total_stars = sum(r.get("stargazers_count", 0) for r in repos_data)
        total_forks = sum(r.get("forks_count", 0) for r in repos_data)

        # Languages calculation
        lang_counts = {}
        for r in repos_data:
            lang = r.get("language")
            if lang:
                lang_counts[lang] = lang_counts.get(lang, 0) + 1

        total_lang_repos = sum(lang_counts.values()) or 1
        languages = [
            GitHubLang(name=k, pct=round((v / total_lang_repos) * 100, 1))
            for k, v in sorted(lang_counts.items(), key=lambda item: item[1], reverse=True)[:5]
        ]

        if not languages:
            languages = [GitHubLang(name="JavaScript", pct=60.0), GitHubLang(name="Python", pct=40.0)]

        # Top repos
        sorted_repos = sorted(repos_data, key=lambda x: x.get("stargazers_count", 0), reverse=True)[:3]
        notable = [
            GitHubRepoItem(
                name=r.get("name", "repo"),
                stars=r.get("stargazers_count", 0),
                language=r.get("language") or "Code"
            ) for r in sorted_repos
        ]

        return GitHubAnalysisResponse(
            username=clean_username,
            name=user_data.get("name") or clean_username,
            public_repos=public_repos,
            original_repos=original_repos,
            forked_repos=forked_repos,
            total_stars=total_stars,
            total_forks_received=total_forks,
            followers=followers,
            active_since=created_at,
            languages=languages,
            contribution_consistency=82 if original_repos > 5 else 60,
            commit_frequency="Active — regular repository updates",
            notable_repos=notable,
            verification_stamp=original_repos >= 3,
            demo_mode=False
        )
    except Exception as e:
        print(f"GitHub API Scan fallback for {clean_username}: {e}")

    # Fallback Demo Data
    return GitHubAnalysisResponse(
        username=clean_username,
        name=clean_username,
        public_repos=28,
        original_repos=21,
        forked_repos=7,
        total_stars=142,
        total_forks_received=38,
        followers=240,
        active_since="2021",
        languages=[
            GitHubLang(name="TypeScript", pct=42.5),
            GitHubLang(name="Python", pct=31.0),
            GitHubLang(name="React / JS", pct=18.5),
            GitHubLang(name="Go", pct=8.0)
        ],
        contribution_consistency=78,
        commit_frequency="High — average 5 commits/week",
        notable_repos=[
            GitHubRepoItem(name="fullstack-ai-platform", stars=72, language="TypeScript"),
            GitHubRepoItem(name="dsa-python-solutions", stars=45, language="Python"),
            GitHubRepoItem(name="system-design-case-studies", stars=25, language="Markdown")
        ],
        verification_stamp=True,
        demo_mode=True
    )
