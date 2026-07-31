"""GitHub service — fetches REAL public profile data from GitHub REST API.
No OAuth needed for public data. Uses user's actual GitHub username."""
import os
import httpx
from dotenv import load_dotenv

load_dotenv()

GITHUB_TOKEN = os.getenv("GITHUB_PERSONAL_TOKEN", "")

# Try to use token for higher rate limit (5000 vs 60 req/hr)
headers = {"Accept": "application/vnd.github.v3+json"}
if GITHUB_TOKEN:
    headers["Authorization"] = f"token {GITHUB_TOKEN}"
    print("[GitHub] Using personal access token — 5000 req/hr limit")
else:
    print("[GitHub] No token — 60 req/hr limit. Set GITHUB_PERSONAL_TOKEN in .env for higher limits")


def get_profile_data(username: str) -> dict:
    """
    Fetch REAL GitHub profile data for a given username or URL.
    Falls back to demo data only if the username doesn't exist or API fails.
    """
    if not username or not username.strip():
        return {
            "error": "No GitHub username provided",
            "tip": "Enter a GitHub username (e.g. 'torvalds', 'gaearon') or GitHub URL"
        }

    # Clean username if full URL is passed
    username = username.strip().rstrip('/')
    if 'github.com/' in username:
        username = username.split('github.com/')[-1].split('/')[0]

    print(f"[GitHub] Fetching real data for cleaned username: {username}")

    try:
        # Fetch user profile
        user_resp = httpx.get(f"https://api.github.com/users/{username}", headers=headers, timeout=10)
        if user_resp.status_code != 200:
            print(f"[GitHub] User '{username}' not found — falling back to demo")
            return _demo_data(username)

        user = user_resp.json()

        # Fetch repos (sorted by stars)
        repos_resp = httpx.get(
            f"https://api.github.com/users/{username}/repos?sort=stars&per_page=30&type=owner",
            headers=headers, timeout=10
        )
        repos = repos_resp.json() if repos_resp.status_code == 200 else []

        # Fetch events for contribution data
        events_resp = httpx.get(
            f"https://api.github.com/users/{username}/events/public?per_page=100",
            headers=headers, timeout=10
        )
        events = events_resp.json() if events_resp.status_code == 200 else []

        # Compute stats from real data
        total_stars = sum(r.get("stargazers_count", 0) for r in repos)
        languages = list(set(
            r.get("language") for r in repos if r.get("language")
        ))
        push_events = [e for e in events if e.get("type") == "PushEvent"]
        pr_events = [e for e in events if e.get("type") == "PullRequestEvent"]

        recent_repos = sorted(repos, key=lambda r: r.get("stargazers_count", 0), reverse=True)[:10]

        return {
            "username": username,
            "name": user.get("name"),
            "bio": user.get("bio"),
            "public_repos": user.get("public_repos", 0),
            "followers": user.get("followers", 0),
            "following": user.get("following", 0),
            "total_stars": total_stars,
            "top_languages": languages[:8] if languages else [],
            "recent_push_events": len(push_events),
            "recent_pr_events": len(pr_events),
            "account_age_days": _account_age(user.get("created_at")),
            "avatar_url": user.get("avatar_url"),
            "html_url": user.get("html_url"),
            "blog": user.get("blog"),
            "company": user.get("company"),
            "location": user.get("location"),
            "recent_repos": [
                {
                    "name": r.get("name"),
                    "stars": r.get("stargazers_count", 0),
                    "language": r.get("language"),
                    "description": r.get("description", ""),
                    "url": r.get("html_url")
                }
                for r in recent_repos
            ],
            "source": "live_github_api",
            "demo_mode": False
        }

    except Exception as e:
        print(f"[GitHub] API error: {e} — falling back to demo")
        return _demo_data(username)


def _account_age(created_at):
    """Calculate account age in days."""
    if not created_at:
        return 0
    from datetime import datetime
    created = datetime.fromisoformat(created_at.replace("Z", "+00:00"))
    return (datetime.now(created.tzinfo) - created).days


def _demo_data(username):
    """Fallback demo data when GitHub API fails."""
    return {
        "username": username,
        "public_repos": 47,
        "followers": 312,
        "following": 89,
        "total_stars": 1280,
        "top_languages": ["TypeScript", "Python", "Rust", "Go"],
        "recent_push_events": 45,
        "recent_pr_events": 12,
        "account_age_days": 1825,
        "bio": "Full-stack developer passionate about distributed systems",
        "recent_repos": [
            {"name": "real-time-analytics", "stars": 128, "language": "TypeScript", "description": "Streaming analytics dashboard"},
            {"name": "ml-pipeline", "stars": 67, "language": "Python", "description": "Production ML inference pipeline"},
            {"name": "rust-auth", "stars": 43, "language": "Rust", "description": "OAuth2 server"},
        ],
        "source": "demo_fallback",
        "demo_mode": True,
        "tip": "GitHub API rate limited (60/hr without token). Add a GITHUB_PERSONAL_TOKEN in .env for 5000/hr"
    }
