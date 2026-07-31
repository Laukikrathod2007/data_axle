"""Minimal GitHub REST client.

Shared infrastructure: Module 10 uses it for commit forensics; Modules 1, 2 and 8
will reuse it for profile data and contribution analytics.
"""

from __future__ import annotations

import logging
import re
import ssl
from functools import lru_cache

import httpx

from app.core.config import settings
from app.core.errors import ApiError

logger = logging.getLogger(__name__)

_REPO_PATTERNS = (
    re.compile(r"^https?://(?:www\.)?github\.com/(?P<owner>[\w.-]+)/(?P<repo>[\w.-]+?)(?:\.git)?/?$"),
    re.compile(r"^git@github\.com:(?P<owner>[\w.-]+)/(?P<repo>[\w.-]+?)(?:\.git)?$"),
    re.compile(r"^(?P<owner>[\w.-]+)/(?P<repo>[\w.-]+?)(?:\.git)?$"),
)


@lru_cache
def _tls_verify() -> ssl.SSLContext | bool:
    if not settings.SSL_VERIFY:
        return False
    if settings.CA_BUNDLE:
        return ssl.create_default_context(cafile=settings.CA_BUNDLE)
    try:
        import truststore

        return truststore.SSLContext(ssl.PROTOCOL_TLS_CLIENT)
    except ImportError:
        return True


def parse_repo(reference: str) -> tuple[str, str]:
    """Accept a GitHub URL, an SSH remote, or plain `owner/repo`."""
    candidate = (reference or "").strip()
    for pattern in _REPO_PATTERNS:
        match = pattern.match(candidate)
        if match:
            return match.group("owner"), match.group("repo")
    raise ApiError(
        f"Could not read a GitHub repository from '{reference}'. "
        "Use a github.com URL or owner/repo.",
        code="invalid_repo_reference",
        status_code=422,
    )


def _headers() -> dict[str, str]:
    headers = {
        "Accept": "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
    }
    if settings.GITHUB_TOKEN:
        headers["Authorization"] = f"Bearer {settings.GITHUB_TOKEN}"
    return headers


class GitHubClient:
    """Thin synchronous wrapper. Use as a context manager to reuse the connection."""

    def __init__(self, timeout: float = 45.0):
        self._client = httpx.Client(timeout=timeout, verify=_tls_verify(), headers=_headers())

    def __enter__(self) -> GitHubClient:
        return self

    def __exit__(self, *_exc) -> None:
        self._client.close()

    def get(self, path: str, params: dict | None = None) -> dict | list:
        url = f"{settings.GITHUB_API_BASE}{path}"
        try:
            response = self._client.get(url, params=params)
        except httpx.HTTPError as exc:
            raise ApiError(f"Could not reach GitHub: {exc}", code="github_unreachable", status_code=502) from exc

        if response.status_code == 200:
            return response.json()

        if response.status_code == 404:
            raise ApiError(
                "Repository not found, or it is private and the server has no access.",
                code="github_not_found",
                status_code=404,
            )
        if response.status_code in (403, 429) and "rate limit" in response.text.lower():
            remaining = response.headers.get("x-ratelimit-reset", "")
            raise ApiError(
                "GitHub API rate limit reached. Set GITHUB_TOKEN in .env to raise the limit "
                "from 60 to 5000 requests/hour.",
                code="github_rate_limited",
                status_code=429,
                details={"reset_epoch": remaining},
            )
        if response.status_code == 401:
            raise ApiError(
                "GitHub rejected GITHUB_TOKEN. Check the value in .env.",
                code="github_auth_failed",
                status_code=502,
            )
        if response.status_code == 409:
            # Empty repository — no commits yet.
            return []

        raise ApiError(
            f"GitHub returned HTTP {response.status_code} for {path}.",
            code="github_request_failed",
            status_code=502,
        )

    def repo(self, owner: str, repo: str) -> dict:
        return self.get(f"/repos/{owner}/{repo}")  # type: ignore[return-value]

    def commit_list(self, owner: str, repo: str, *, per_page: int = 100) -> list[dict]:
        result = self.get(f"/repos/{owner}/{repo}/commits", {"per_page": min(per_page, 100)})
        return result if isinstance(result, list) else []

    def commit_detail(self, owner: str, repo: str, sha: str) -> dict:
        """Full commit including `stats` (additions/deletions) and `files`."""
        return self.get(f"/repos/{owner}/{repo}/commits/{sha}")  # type: ignore[return-value]

    def rate_limit_remaining(self) -> int | None:
        try:
            data = self.get("/rate_limit")
            return data["resources"]["core"]["remaining"]  # type: ignore[index]
        except Exception:
            return None


def token_configured() -> bool:
    return bool(settings.GITHUB_TOKEN)
