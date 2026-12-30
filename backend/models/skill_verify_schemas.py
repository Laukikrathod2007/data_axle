from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any

class ExecuteCodeRequest(BaseModel):
    source_code: str
    language_id: int
    test_cases: List[Dict[str, Any]]
    challenge_id: Optional[str] = None
    stdin: Optional[str] = ""

class TestResultDetail(BaseModel):
    input: str
    expected: str
    actual: str
    passed: bool
    time_ms: float

class ExecuteCodeResponse(BaseModel):
    status: str
    passed: int
    total: int
    time_ms: float
    memory_kb: float
    test_results: List[TestResultDetail]
    demo_mode: bool = False

class AnalyzeCodeRequest(BaseModel):
    code: str
    language: str
    problem_title: str
    test_results: Dict[str, Any]
    time_taken_sec: Optional[int] = 0
    tab_switches: Optional[int] = 0

class AnalyzeCodeResponse(BaseModel):
    overall_score: int
    code_quality: int
    edge_case_handling: int
    time_complexity_awareness: int
    readability: int
    strengths: List[str]
    improvements: List[str]
    verdict: str
    demo_mode: bool = False

class McqScoreRequest(BaseModel):
    skill: str
    answers: List[Dict[str, Any]]
    questions: Optional[List[Dict[str, Any]]] = []

class McqScoreResponse(BaseModel):
    skill: str
    score_percent: int
    passed: bool
    total_questions: int
    correct_count: int
    badge_unlocked: bool

class AnalyzeProjectRequest(BaseModel):
    github_url: str

class RealVsTutorialSignal(BaseModel):
    verdict: str
    confidence: int
    signals: List[str]
    warning_signals: Optional[List[str]] = []

class AnalyzeProjectResponse(BaseModel):
    repo_name: str
    code_quality_score: int
    has_tests: bool
    doc_quality: int
    commit_pattern: str
    real_vs_tutorial_signal: RealVsTutorialSignal
    analysis_summary: str
    improvement_suggestions: List[str]
    demo_mode: bool = False

class GitHubLang(BaseModel):
    name: str
    pct: float

class GitHubRepoItem(BaseModel):
    name: str
    stars: int
    language: Optional[str] = "Unknown"

class GitHubAnalysisResponse(BaseModel):
    username: str
    name: Optional[str] = None
    public_repos: int
    original_repos: int
    forked_repos: int
    total_stars: int
    total_forks_received: int
    followers: int
    active_since: str
    languages: List[GitHubLang]
    contribution_consistency: int
    commit_frequency: str
    notable_repos: List[GitHubRepoItem]
    verification_stamp: bool
    demo_mode: bool = False
