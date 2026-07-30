"""Reusable Gemini client for multimodal (PDF / image) structured extraction.

Shared infrastructure — Module 9 uses it for pitch decks; Module 1 will reuse the
same `generate_json` entry point for resume, LinkedIn-PDF and certificate parsing.
"""

from __future__ import annotations

import base64
import json
import logging
import ssl
import time
from functools import lru_cache

import httpx

from app.core.config import settings
from app.core.errors import ApiError

logger = logging.getLogger(__name__)

API_BASE = "https://generativelanguage.googleapis.com/v1beta/models"

MAX_ATTEMPTS_PER_MODEL = 2
TRANSIENT_RETRY_SECONDS = 2.0


class GeminiResult:
    def __init__(self, data: dict, model: str):
        self.data = data
        self.model = model


@lru_cache
def _tls_verify() -> ssl.SSLContext | bool:
    """Resolve outbound TLS trust, tolerating networks with an inspecting proxy."""
    if not settings.SSL_VERIFY:
        logger.warning("SSL_VERIFY is disabled — outbound Gemini traffic is not certificate-verified.")
        return False
    if settings.CA_BUNDLE:
        return ssl.create_default_context(cafile=settings.CA_BUNDLE)
    try:
        import truststore

        return truststore.SSLContext(ssl.PROTOCOL_TLS_CLIENT)
    except ImportError:
        return True


def generate_json(
    *,
    prompt: str,
    response_schema: dict,
    pdf_bytes: bytes | None = None,
    pdf_mime_type: str = "application/pdf",
    temperature: float = 0.2,
    max_output_tokens: int = 8192,
) -> GeminiResult:
    """Call Gemini with an enforced JSON response schema, optionally with a PDF attached.

    Tries the configured model first, then the fallbacks, so a deprecated or
    unavailable model name does not break the endpoint.
    """
    if not settings.GEMINI_API_KEY:
        raise ApiError(
            "GEMINI_API_KEY is not configured on the server.",
            code="gemini_not_configured",
            status_code=503,
        )

    parts: list[dict] = []
    if pdf_bytes:
        parts.append(
            {
                "inline_data": {
                    "mime_type": pdf_mime_type,
                    "data": base64.b64encode(pdf_bytes).decode("ascii"),
                }
            }
        )
    parts.append({"text": prompt})

    payload = {
        "contents": [{"role": "user", "parts": parts}],
        "generationConfig": {
            "temperature": temperature,
            "maxOutputTokens": max_output_tokens,
            "responseMimeType": "application/json",
            "responseSchema": response_schema,
        },
    }

    last_error: str | None = None
    rate_limited = False

    with httpx.Client(timeout=settings.GEMINI_TIMEOUT_SECONDS, verify=_tls_verify()) as client:
        for model in settings.gemini_models:
            for attempt in range(1, MAX_ATTEMPTS_PER_MODEL + 1):
                try:
                    response = client.post(
                        f"{API_BASE}/{model}:generateContent",
                        headers={
                            "x-goog-api-key": settings.GEMINI_API_KEY,
                            "Content-Type": "application/json",
                        },
                        json=payload,
                    )
                except httpx.HTTPError as exc:
                    last_error = f"{model}: network error ({exc})"
                    logger.warning("Gemini request failed for %s: %s", model, exc)
                    break

                if response.status_code == 200:
                    return GeminiResult(_parse_response(response.json()), model)

                last_error = f"{model}: HTTP {response.status_code} {_error_message(response)}"
                logger.warning("Gemini rejected request on %s: %s", model, last_error)

                # The key itself is wrong — no point trying other models.
                if response.status_code in (401, 403):
                    raise ApiError(
                        "Gemini rejected the API key. Check GEMINI_API_KEY in .env.",
                        code="gemini_auth_failed",
                        status_code=502,
                    )

                # Free-tier quota is metered per model
                # (GenerateRequestsPerDayPerProjectPerModel), so an exhausted model
                # does not mean the next one is exhausted. Move on immediately
                # rather than sleeping — that is what the fallback list is for.
                if response.status_code == 429:
                    rate_limited = True
                    break

                # Transient overload: worth one short retry on the same model.
                if response.status_code == 503 and attempt < MAX_ATTEMPTS_PER_MODEL:
                    logger.info("%s is overloaded; retrying once", model)
                    time.sleep(TRANSIENT_RETRY_SECONDS)
                    continue

                # 400/404 usually mean an unavailable model name. Try the next one.
                break

    if rate_limited:
        raise ApiError(
            "Gemini free-tier quota is exhausted on every configured model "
            f"({', '.join(settings.gemini_models)}). The free tier allows 20 requests per day per model — "
            "add another model to GEMINI_FALLBACK_MODELS, use a different API key, or wait for the daily reset.",
            code="gemini_rate_limited",
            status_code=429,
            details={"last_error": last_error},
        )

    raise ApiError(
        f"Gemini analysis failed. Last error — {last_error}",
        code="gemini_request_failed",
        status_code=502,
    )


def _retry_delay_seconds(response: httpx.Response) -> float | None:
    """Read Google's RetryInfo hint (e.g. 'retryDelay': '17s') from a 429 body."""
    try:
        details = (response.json().get("error") or {}).get("details") or []
    except ValueError:
        return None
    for detail in details:
        raw = detail.get("retryDelay")
        if isinstance(raw, str) and raw.endswith("s"):
            try:
                return float(raw[:-1])
            except ValueError:
                continue
    return None


def _parse_response(body: dict) -> dict:
    candidates = body.get("candidates") or []
    if not candidates:
        reason = (body.get("promptFeedback") or {}).get("blockReason", "no candidates returned")
        raise ApiError(f"Gemini returned no content ({reason}).", code="gemini_empty_response", status_code=502)

    candidate = candidates[0]
    parts = (candidate.get("content") or {}).get("parts", [])
    # Thinking models emit internal reasoning parts; only the answer parts are JSON.
    text = "".join(part.get("text", "") for part in parts if not part.get("thought"))
    if not text.strip():
        finish = candidate.get("finishReason", "unknown")
        raise ApiError(
            f"Gemini returned an empty response (finishReason={finish}).",
            code="gemini_empty_response",
            status_code=502,
        )

    try:
        parsed = json.loads(text)
    except json.JSONDecodeError as exc:
        raise ApiError("Gemini returned malformed JSON.", code="gemini_invalid_json", status_code=502) from exc

    if not isinstance(parsed, dict):
        raise ApiError("Gemini returned an unexpected JSON shape.", code="gemini_invalid_json", status_code=502)
    return parsed


def _error_message(response: httpx.Response) -> str:
    try:
        return (response.json().get("error") or {}).get("message", response.text[:200])
    except ValueError:
        return response.text[:200]
