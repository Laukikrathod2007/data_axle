"""
Session authentication service — Supabase Auth token verification.

The frontend signs users in with Supabase (email/password or GitHub OAuth) and sends
the resulting access token as `Authorization: Bearer <token>` on every TalentIQ API
request. This service verifies the token against Supabase's auth server and returns
the authenticated user identity. When Supabase credentials are absent (local demo
mode) verification is disabled and callers keep the existing anonymous fallback.
"""
import os
import time
from typing import Optional

import httpx
from dotenv import load_dotenv

load_dotenv()

_TOKEN_CACHE_TTL_SECONDS = 60
_FAILURE_CACHE_TTL_SECONDS = 10

_cache: dict[str, tuple[float, Optional[dict]]] = {}


def _supabase_config() -> tuple[str, str]:
    url = (os.getenv("SUPABASE_URL") or "").strip()
    key = (os.getenv("SUPABASE_ANON_KEY") or "").strip()
    return url, key


def supabase_auth_configured() -> bool:
    url, key = _supabase_config()
    if not url or not key:
        return False
    placeholders = ("your-project", "your_anon_key", "your-anon-key")
    return not any(marker in url or marker in key for marker in placeholders)


def require_auth_enabled() -> bool:
    """When true, identity-bound endpoints reject unauthenticated requests (401)."""
    return os.getenv("REQUIRE_AUTH", "false").strip().lower() in ("1", "true", "yes")


def verify_access_token(token: str) -> Optional[dict]:
    """Verify a Supabase access token and return {"id", "email"} or None.

    Tokens are validated by Supabase's /auth/v1/user endpoint (no local JWT key
    handling required) and cached briefly to keep request latency low.
    """
    token = (token or "").strip()
    if not token or not supabase_auth_configured():
        return None

    now = time.monotonic()
    cached = _cache.get(token)
    if cached:
        cached_at, cached_user = cached
        ttl = _TOKEN_CACHE_TTL_SECONDS if cached_user else _FAILURE_CACHE_TTL_SECONDS
        if now - cached_at < ttl:
            return cached_user

    url, key = _supabase_config()
    user: Optional[dict] = None
    try:
        response = httpx.get(
            f"{url.rstrip('/')}/auth/v1/user",
            headers={"apikey": key, "Authorization": f"Bearer {token}"},
            timeout=10,
        )
        if response.status_code == 200:
            payload = response.json()
            user = {"id": str(payload.get("id", "")), "email": payload.get("email") or ""}
            if not user["id"]:
                user = None
    except Exception:
        user = None

    if len(_cache) > 256:
        _cache.clear()
    _cache[token] = (now, user)
    return user
