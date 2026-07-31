"""Certificate authenticity: SHA-256 fingerprinting + public issuer verification.

Honesty rules baked in (PRD section 24):
- A certificate is only marked `verified` when a public issuer verifier actually
  corroborates the credential. A bare HTTP 200 from a JavaScript app proves nothing,
  so that outcome is `verifier_inconclusive`, not `verified`.
- Issuers with no public verifier are marked `unverifiable` and routed to manual
  recruiter review — never silently passed.
- A 404 from a real verifier is the one strong negative signal: `contradicted`.

Fully deterministic. No AI.
"""

from __future__ import annotations

import hashlib
import io
import logging
import re
import ssl
from dataclasses import dataclass
from datetime import datetime, timezone
from functools import lru_cache

import httpx
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.errors import ApiError
from app.models.trust import CertificateVerification

logger = logging.getLogger(__name__)

MAX_CERT_MB = 10
SUPPORTED_SUFFIXES = {".pdf", ".png", ".jpg", ".jpeg", ".webp"}


@dataclass
class VerifierSpec:
    issuer: str
    url_template: str | None          # None => no public verifier exists
    notes: str = ""


# WHY THERE IS NO "content matching" HERE — measured, not assumed:
#   Coursera   /verify/<fabricated id> -> HTTP 200, generic marketing homepage, and the
#              fabricated ID is echoed back inside the page body.
#   Credly     /badges/<fabricated id> -> HTTP 200, empty JS app shell.
#   HackerRank /certificates/<fake>    -> HTTP 404.
# So neither "HTTP 200" nor "the ID appears in the body" implies a valid credential.
# An HTTP probe can prove a credential *absent* (a real 404); it cannot prove one valid.
# Do not reintroduce success-marker matching — it produces confident false positives.
# Granting `verified` requires a real issuer API integration (future work).


# Curated registry — intentionally hand-written, not AI-generated, so it stays trustworthy.
VERIFIERS: dict[str, VerifierSpec] = {
    "coursera": VerifierSpec(
        "Coursera",
        "https://www.coursera.org/account/accomplishments/verify/{credential_id}",
        "Serves a generic 200 page for unknown IDs, so only manual review is conclusive.",
    ),
    "credly": VerifierSpec(
        "Credly",
        "https://www.credly.com/badges/{credential_id}",
        "Backs AWS, Microsoft and Cisco badges. JS app; returns 200 for unknown IDs.",
    ),
    "accredible": VerifierSpec(
        "Accredible / credential.net",
        "https://www.credential.net/{credential_id}",
    ),
    "udemy": VerifierSpec(
        "Udemy",
        "https://www.udemy.com/certificate/{credential_id}/",
        "Returns a definitive 404 for unknown certificate codes.",
    ),
    "hackerrank": VerifierSpec(
        "HackerRank",
        "https://www.hackerrank.com/certificates/{credential_id}",
        "Returns a definitive 404 for unknown certificate hashes.",
    ),
    "freecodecamp": VerifierSpec(
        "freeCodeCamp",
        "https://www.freecodecamp.org/certification/{holder}/{credential_id}",
        "Needs the holder's username as well as the certification slug.",
    ),
    "aws": VerifierSpec(
        "AWS Certification",
        None,
        "AWS verification requires an interactive portal login; no public URL check exists.",
    ),
    "nptel": VerifierSpec("NPTEL", None, "No public per-credential verifier."),
    "linkedin_learning": VerifierSpec("LinkedIn Learning", None, "No public per-credential verifier."),
    "unknown": VerifierSpec("Unknown", None, "Issuer could not be determined."),
}

ISSUER_HINTS = (
    ("coursera", ("coursera",)),
    ("credly", ("credly",)),
    ("accredible", ("credential.net", "accredible")),
    ("udemy", ("udemy",)),
    ("hackerrank", ("hackerrank",)),
    ("freecodecamp", ("freecodecamp", "free code camp")),
    ("aws", ("amazon web services", "aws certified")),
    ("nptel", ("nptel", "swayam")),
    ("linkedin_learning", ("linkedin learning", "lynda")),
)

CREDENTIAL_ID_PATTERNS = (
    re.compile(r"(?:credential\s*id|certificate\s*(?:id|no|number)|verification\s*code)\s*[:#]?\s*([A-Z0-9\-]{6,40})", re.I),
    re.compile(r"coursera\.org/(?:account/accomplishments/)?verify/([A-Z0-9]{8,20})", re.I),
    re.compile(r"credly\.com/badges/([a-f0-9\-]{20,40})", re.I),
    re.compile(r"udemy\.com/certificate/(UC-[A-Za-z0-9\-]+)", re.I),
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


def sha256_hex(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


def verify(
    db: Session,
    *,
    filename: str,
    content: bytes,
    candidate_id: str | None,
    issuer: str | None = None,
    credential_id: str | None = None,
    title: str | None = None,
    holder: str | None = None,
) -> CertificateVerification:
    """Hash the certificate, resolve its issuer, and check a public verifier if one exists."""
    suffix = "." + filename.rsplit(".", 1)[-1].lower() if "." in filename else ""
    if suffix not in SUPPORTED_SUFFIXES:
        raise ApiError(
            f"Unsupported certificate type '{suffix or 'unknown'}'. Use PDF, PNG, JPG or WEBP.",
            code="unsupported_file_type",
            status_code=415,
        )
    if not content:
        raise ApiError("Uploaded certificate is empty.", code="empty_file", status_code=400)
    if len(content) > MAX_CERT_MB * 1024 * 1024:
        raise ApiError(f"Certificate exceeds the {MAX_CERT_MB}MB limit.", code="file_too_large", status_code=413)

    digest = sha256_hex(content)
    extracted_text = _extract_text(content) if suffix == ".pdf" else ""

    resolved_issuer = (issuer or "").strip().lower() or _detect_issuer(extracted_text)
    resolved_credential = (credential_id or "").strip() or _detect_credential_id(extracted_text)
    spec = VERIFIERS.get(resolved_issuer, VERIFIERS["unknown"])

    # The same file submitted by a different candidate is a strong sharing/forgery signal.
    reused_by = _reused_by_other_candidate(db, digest, candidate_id)

    status, verifier_url, evidence = _check_verifier(spec, resolved_credential, holder)
    if reused_by:
        status = "duplicate_hash"
        evidence["reused_by_candidate_id"] = reused_by

    # One row per (candidate, file hash) — re-uploading the same certificate updates it
    # in place. A fresh row each time would attach a second set of signals to a new
    # reference_id and double-count the same certificate in the authenticity score.
    record = db.scalar(
        select(CertificateVerification).where(
            CertificateVerification.candidate_id == candidate_id,
            CertificateVerification.file_sha256 == digest,
        )
    )
    if record is None:
        record = CertificateVerification(candidate_id=candidate_id, file_sha256=digest)
        db.add(record)

    record.filename = filename
    record.content_type = "application/pdf" if suffix == ".pdf" else f"image/{suffix.lstrip('.')}"
    record.file_size_bytes = len(content)
    record.issuer = spec.issuer
    record.credential_id = resolved_credential
    record.title = (title or _detect_title(extracted_text))[:255]
    record.status = status
    record.verifier_url = verifier_url
    record.has_public_verifier = spec.url_template is not None
    record.requires_manual_review = status != "verified"
    record.evidence_json = {
        **evidence,
        "issuer_key": resolved_issuer,
        "issuer_notes": spec.notes,
        "credential_id_source": "provided" if credential_id else ("extracted" if resolved_credential else "none"),
        "text_extracted": bool(extracted_text),
    }
    record.verified_at = _utcnow()
    db.flush()
    return record


def to_flags(record: CertificateVerification) -> list[dict]:
    """Advisory signals for the shared fraud_signals table."""
    label = f"{record.issuer} certificate '{record.title or record.filename}'"

    if record.status == "verified":
        return []

    if record.status == "contradicted":
        return [
            {
                "type": "certificate_not_found",
                "severity": "critical",
                "detail": f"{label}: the issuer's verifier reports no such credential ({record.verifier_url}).",
                "source": "deterministic",
            }
        ]

    if record.status == "duplicate_hash":
        other = (record.evidence_json or {}).get("reused_by_candidate_id")
        return [
            {
                "type": "certificate_file_reused",
                "severity": "critical",
                "detail": (
                    f"{label}: byte-identical file (SHA-256 {record.file_sha256[:12]}…) was already "
                    f"submitted by candidate {other}."
                ),
                "source": "deterministic",
            }
        ]

    if record.status == "verifier_inconclusive":
        return [
            {
                "type": "certificate_unconfirmed",
                "severity": "info",
                "detail": f"{label}: verifier reachable but did not corroborate the credential. Manual review advised.",
                "source": "deterministic",
            }
        ]

    if record.status == "verifier_unreachable":
        return [
            {
                "type": "certificate_verifier_unreachable",
                "severity": "info",
                "detail": f"{label}: issuer verifier could not be reached. Retry before drawing conclusions.",
                "source": "deterministic",
            }
        ]

    # unverifiable
    reason = "no credential ID supplied" if not record.credential_id else "issuer has no public verifier"
    return [
        {
            "type": "certificate_unverifiable",
            "severity": "info",
            "detail": f"{label}: cannot be automatically verified ({reason}). Flagged for manual recruiter review.",
            "source": "deterministic",
        }
    ]


# ------------------------------------------------------------------------ internals


def _check_verifier(spec: VerifierSpec, credential_id: str, holder: str | None) -> tuple[str, str, dict]:
    if spec.url_template is None or not credential_id:
        return "unverifiable", "", {"checked": False}

    if "{holder}" in spec.url_template and not holder:
        return "unverifiable", "", {"checked": False, "reason": "issuer requires the holder's username"}

    url = spec.url_template.format(credential_id=credential_id, holder=holder or "")

    try:
        with httpx.Client(timeout=20.0, verify=_tls_verify(), follow_redirects=True) as client:
            response = client.get(url, headers={"User-Agent": "DataAxle-TalentIQ/0.1 (credential verification)"})
    except httpx.HTTPError as exc:
        logger.info("Verifier unreachable for %s: %s", url, exc)
        return "verifier_unreachable", url, {"checked": True, "error": str(exc)[:200]}

    evidence = {"checked": True, "http_status": response.status_code}

    # The only conclusive automated outcome: the issuer says this credential does not exist.
    if response.status_code == 404:
        evidence["conclusion"] = "issuer returned 404 — credential not found"
        return "contradicted", url, evidence

    if response.status_code != 200:
        return "verifier_unreachable", url, evidence

    # A 200 proves the verifier is up, nothing more (see the note above the registry).
    evidence["conclusion"] = (
        "verifier reachable but cannot confirm validity over HTTP; routed to manual review"
    )
    return "verifier_inconclusive", url, evidence


def _reused_by_other_candidate(db: Session, digest: str, candidate_id: str | None) -> str | None:
    stmt = select(CertificateVerification).where(CertificateVerification.file_sha256 == digest)
    for existing in db.scalars(stmt):
        if existing.candidate_id and existing.candidate_id != candidate_id:
            return existing.candidate_id
    return None


def _extract_text(data: bytes) -> str:
    try:
        from pypdf import PdfReader

        reader = PdfReader(io.BytesIO(data))
        return "\n".join((page.extract_text() or "") for page in reader.pages[:3])
    except Exception:
        return ""


def _detect_issuer(text: str) -> str:
    lowered = (text or "").lower()
    for key, hints in ISSUER_HINTS:
        if any(hint in lowered for hint in hints):
            return key
    return "unknown"


def _detect_credential_id(text: str) -> str:
    for pattern in CREDENTIAL_ID_PATTERNS:
        match = pattern.search(text or "")
        if match:
            return match.group(1).strip()
    return ""


def _detect_title(text: str) -> str:
    for line in (text or "").splitlines():
        stripped = line.strip()
        if 12 <= len(stripped) <= 120 and not stripped.lower().startswith(("certificate", "this is to certify")):
            return stripped
    return ""
