"""Duplicate-profile detection: exact identifiers plus fuzzy name/handle/resume matching.

Deterministic. Exact matches on normalised email/phone are strong evidence; fuzzy
matches are advisory only, because people share names.

NOTE ON THE PRD: the spec calls for resume-text similarity via `pgvector` embeddings.
Module 5 (which owns the embedding infrastructure) does not exist yet, so resume
similarity uses word-shingle Jaccard — the same technique already proven in Module 9's
plagiarism audit. When Module 5 lands, swap `_resume_similarity` for a vector query;
nothing else here needs to change.
"""

from __future__ import annotations

import re
from collections import Counter
from dataclasses import dataclass
from difflib import SequenceMatcher

from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app.models.trust import CandidateIdentity

SHINGLE_SIZE = 5
NAME_MATCH_THRESHOLD = 0.88
RESUME_MATCH_THRESHOLD = 0.35

_WORD = re.compile(r"[a-z0-9]+")
_NON_DIGIT = re.compile(r"\D")


@dataclass
class DuplicateMatch:
    candidate_id: str
    identity_id: str
    reasons: list[str]
    confidence: str            # exact | strong | possible
    name_similarity: float
    resume_similarity: float


def normalize_email(value: str | None) -> str:
    """Lowercase, and fold Gmail dots/plus-tags so aliases collapse together."""
    email = (value or "").strip().lower()
    if "@" not in email:
        return email
    local, _, domain = email.partition("@")
    local = local.split("+", 1)[0]
    if domain in ("gmail.com", "googlemail.com"):
        local = local.replace(".", "")
        domain = "gmail.com"
    return f"{local}@{domain}" if local else ""


def normalize_phone(value: str | None) -> str:
    """Digits only, keeping the last 10 so country-code formatting doesn't matter."""
    digits = _NON_DIGIT.sub("", value or "")
    return digits[-10:] if len(digits) >= 10 else digits


def normalize_name(value: str | None) -> str:
    """Lowercase, punctuation-stripped, token-sorted so word order doesn't matter."""
    tokens = _WORD.findall((value or "").lower())
    return " ".join(sorted(tokens))


def upsert_identity(
    db: Session,
    *,
    candidate_id: str,
    full_name: str | None = None,
    email: str | None = None,
    phone: str | None = None,
    github_username: str | None = None,
    resume_text: str | None = None,
) -> CandidateIdentity:
    """Record or refresh a candidate's identity fields."""
    identity = db.scalar(select(CandidateIdentity).where(CandidateIdentity.candidate_id == candidate_id))
    if identity is None:
        identity = CandidateIdentity(candidate_id=candidate_id)
        db.add(identity)

    if full_name is not None:
        identity.full_name = full_name.strip()
        identity.name_normalized = normalize_name(full_name)
    if email is not None:
        identity.email = email.strip()
        identity.email_normalized = normalize_email(email)
    if phone is not None:
        identity.phone = phone.strip()
        identity.phone_normalized = normalize_phone(phone)
    if github_username is not None:
        identity.github_username = github_username.strip().lstrip("@").lower()
    if resume_text is not None:
        identity.resume_text = resume_text[:40_000]

    db.flush()
    return identity


def find_duplicates(db: Session, identity: CandidateIdentity) -> list[DuplicateMatch]:
    """Compare one identity against every other recorded identity."""
    peers = list(
        db.scalars(
            select(CandidateIdentity).where(CandidateIdentity.candidate_id != identity.candidate_id)
        )
    )
    own_shingles = Counter(_shingles(identity.resume_text))

    matches: list[DuplicateMatch] = []
    for peer in peers:
        reasons: list[str] = []
        confidence = "possible"

        if identity.email_normalized and identity.email_normalized == peer.email_normalized:
            reasons.append(f"identical email ({identity.email_normalized})")
            confidence = "exact"
        if identity.phone_normalized and identity.phone_normalized == peer.phone_normalized:
            reasons.append(f"identical phone (…{identity.phone_normalized[-4:]})")
            confidence = "exact"
        if identity.github_username and identity.github_username == peer.github_username:
            reasons.append(f"identical GitHub handle ({identity.github_username})")
            confidence = "exact"

        name_similarity = _name_similarity(identity.name_normalized, peer.name_normalized)
        if name_similarity >= NAME_MATCH_THRESHOLD:
            reasons.append(f"near-identical name ({round(name_similarity * 100)}% match)")
            if confidence != "exact":
                confidence = "strong" if name_similarity >= 0.97 else "possible"

        resume_similarity = _resume_similarity(own_shingles, peer.resume_text)
        if resume_similarity >= RESUME_MATCH_THRESHOLD:
            reasons.append(f"overlapping resume text ({round(resume_similarity * 100)}% shingle overlap)")
            if confidence == "possible":
                confidence = "strong"

        if reasons:
            matches.append(
                DuplicateMatch(
                    candidate_id=peer.candidate_id,
                    identity_id=peer.id,
                    reasons=reasons,
                    confidence=confidence,
                    name_similarity=round(name_similarity, 4),
                    resume_similarity=round(resume_similarity, 4),
                )
            )

    order = {"exact": 0, "strong": 1, "possible": 2}
    matches.sort(key=lambda m: (order[m.confidence], -m.name_similarity))
    return matches


def to_report(identity: CandidateIdentity, matches: list[DuplicateMatch], peer_count: int) -> dict:
    return {
        "candidate_id": identity.candidate_id,
        "compared_against": peer_count,
        "duplicate_count": len(matches),
        "highest_confidence": matches[0].confidence if matches else "none",
        "similarity_method": "exact identifiers + token-sorted name ratio + 5-word resume shingles",
        "matches": [
            {
                "candidate_id": m.candidate_id,
                "confidence": m.confidence,
                "reasons": m.reasons,
                "name_similarity_pct": round(m.name_similarity * 100, 1),
                "resume_similarity_pct": round(m.resume_similarity * 100, 1),
            }
            for m in matches
        ],
        "note": "Duplicate suspicion only. Shared names and recycled resume phrasing are both legitimate.",
    }


def to_flags(matches: list[DuplicateMatch]) -> list[dict]:
    flags: list[dict] = []
    for match in matches:
        if match.confidence == "exact":
            severity = "critical"
        elif match.confidence == "strong":
            severity = "warning"
        else:
            severity = "info"
        flags.append(
            {
                "type": "duplicate_profile",
                "severity": severity,
                "detail": f"Possible duplicate of candidate {match.candidate_id}: " + "; ".join(match.reasons),
                "source": "deterministic",
            }
        )
    return flags


# ------------------------------------------------------------------------ internals


def _name_similarity(left: str, right: str) -> float:
    if not left or not right:
        return 0.0
    return SequenceMatcher(None, left, right).ratio()


def _resume_similarity(own_shingles: Counter, peer_text: str) -> float:
    peer_shingles = Counter(_shingles(peer_text))
    if not own_shingles or not peer_shingles:
        return 0.0
    keys = set(own_shingles) | set(peer_shingles)
    intersection = sum(min(own_shingles[k], peer_shingles[k]) for k in keys)
    union = sum(max(own_shingles[k], peer_shingles[k]) for k in keys)
    return intersection / union if union else 0.0


def _shingles(text: str) -> list[str]:
    words = _WORD.findall((text or "").lower())
    if len(words) < SHINGLE_SIZE:
        return []
    return [" ".join(words[i : i + SHINGLE_SIZE]) for i in range(len(words) - SHINGLE_SIZE + 1)]
