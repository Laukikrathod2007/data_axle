from typing import Dict, Any

def assemble_portfolio(profile_data: Dict[str, Any]) -> Dict[str, Any]:
    # Pure data transformation without LLM
    portfolio = {
        "header": {
            "name": profile_data.get("name"),
            "title": profile_data.get("title"),
            "links": {
                "email": profile_data.get("email"),
                "github": profile_data.get("github"),
                "linkedin": profile_data.get("linkedin"),
                "portfolio": profile_data.get("portfolio_url")
            },
            "summary": profile_data.get("summary")
        },
        "stats": profile_data.get("github_stats", {}),
        "featured_projects": sorted(
            profile_data.get("projects", []), 
            key=lambda x: x.get("stars", 0), 
            reverse=True
        )[:3],
        "skills_cloud": [s["name"] for s in profile_data.get("skills", []) if s.get("level", 0) > 80],
        "achievements": profile_data.get("hackathons", []) + profile_data.get("certifications", [])
    }
    return portfolio
