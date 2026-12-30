import re
from typing import Dict, Any

def score_resume(resume_content: Dict[str, Any], target_role: str = None, target_jd: str = None) -> Dict[str, Any]:
    # Deterministic scoring logic
    overall_score = 75
    keyword_match = 70
    impact_metrics = 80
    ats_readability = 90
    verb_strength = 60
    
    issues = []
    
    text_content = str(resume_content).lower()
    
    if target_role and target_role.lower() not in text_content:
        keyword_match -= 10
        overall_score -= 5
        issues.append({
            "severity": "high",
            "message": f"Target role '{target_role}' not found prominently in resume.",
            "section": "summary",
            "fix_suggestion": f"Add '{target_role}' to your professional summary or headline."
        })
        
    if target_jd:
        # Dummy logic: just checking if 'python' or 'react' are there
        jd_lower = target_jd.lower()
        if "python" in jd_lower and "python" not in text_content:
            keyword_match -= 15
            overall_score -= 5
            issues.append({
                "severity": "high",
                "message": "Missing key skill from JD (e.g., Python)",
                "section": "skills",
                "fix_suggestion": "Add missing skills if you have them."
            })
            
    # Check for numbers in experience
    has_numbers = bool(re.search(r'\d+', text_content))
    if not has_numbers:
        impact_metrics -= 30
        overall_score -= 10
        issues.append({
            "severity": "medium",
            "message": "Few quantifiable metrics found.",
            "section": "experience",
            "fix_suggestion": "Add numbers, percentages, or dollar amounts to show impact."
        })
        
    # Check sections
    if "experience" not in text_content and "projects" not in text_content:
        ats_readability -= 20
        overall_score -= 20
        issues.append({
            "severity": "high",
            "message": "Missing experience or projects section.",
            "section": "general",
            "fix_suggestion": "Ensure standard section headers are used."
        })

    # Clamp scores
    overall_score = max(0, min(100, overall_score))
    keyword_match = max(0, min(100, keyword_match))
    impact_metrics = max(0, min(100, impact_metrics))
    ats_readability = max(0, min(100, ats_readability))
    verb_strength = max(0, min(100, verb_strength))
    
    return {
        "overall_score": overall_score,
        "sub_scores": {
            "keyword_match": keyword_match,
            "impact_metrics": impact_metrics,
            "ats_readability": ats_readability,
            "verb_strength": verb_strength
        },
        "issues": issues
    }
