from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any

class ResumeGenerateRequest(BaseModel):
    profile_data: Optional[Dict[str, Any]] = None
    target_role: Optional[str] = None
    template: str = "classic"

class ResumeGenerateResponse(BaseModel):
    resume_content: Dict[str, Any]
    template: str
    generated_at: str

class EnhanceTextRequest(BaseModel):
    text: str
    enhancement_type: str

class EnhanceTextResponse(BaseModel):
    original_text: str
    enhanced_text: str
    changes_summary: str

class AtsScoreRequest(BaseModel):
    resume_content: Dict[str, Any]
    target_role: Optional[str] = None
    target_jd: Optional[str] = None

class SubScores(BaseModel):
    keyword_match: int
    impact_metrics: int
    ats_readability: int
    verb_strength: int

class Issue(BaseModel):
    severity: str
    message: str
    section: str
    fix_suggestion: str

class AtsScoreResponse(BaseModel):
    overall_score: int
    sub_scores: SubScores
    issues: List[Issue]

class CoverLetterGenerateRequest(BaseModel):
    profile_data: Optional[Dict[str, Any]] = None
    job_description: str
    company_name: str
    role_title: str
    tone: str
    highlight_points: List[str]

class ProfileReference(BaseModel):
    text_snippet: str
    source_type: str
    source_detail: str

class CoverLetterGenerateResponse(BaseModel):
    cover_letter_text: str
    profile_references: List[ProfileReference]
    word_count: int
    tone_used: str

class JdAnalyzeRequest(BaseModel):
    job_description: str

class Requirement(BaseModel):
    skill: str
    importance: str
    match_status: str
    evidence: str

class Gap(BaseModel):
    skill: str
    suggestion: str

class JdAnalyzeResponse(BaseModel):
    requirements: List[Requirement]
    match_score: int
    gaps: List[Gap]
    optimized_summary: str = ""

class JdOptimizeRequest(BaseModel):
    job_description: str
    current_resume_content: Dict[str, Any]

class Change(BaseModel):
    section: str
    original: str
    optimized: str
    change_type: str

class JdOptimizeResponse(BaseModel):
    optimized_content: Dict[str, Any]
    changes: List[Change]
    match_score_before: int
    match_score_after: int
