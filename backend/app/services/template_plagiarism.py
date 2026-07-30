"""Deterministic template-plagiarism audit across decks.

Scoped honestly per the PRD: this compares slide *layout* fingerprints and
description-level text overlap between submissions. It is explicitly not code
plagiarism detection, and it never returns a binary verdict.
"""

from __future__ import annotations

import re
from collections import Counter
from dataclasses import dataclass

from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app.models.pitch import PitchDeck

SHINGLE_SIZE = 5
MIN_DISTINCT_LAYOUTS = 3  # below this, layout alone is too coarse to trust
_WORD = re.compile(r"[a-z0-9]+")


@dataclass
class DeckComparison:
    deck_id: str
    submission_id: str | None
    filename: str
    layout_similarity: float
    text_similarity: float
    shared_slide_layouts: int
    layout_comparable: bool = True
    combined: float = 0.0


def audit(db: Session, deck: PitchDeck, *, limit: int = 5) -> dict:
    """Compare a deck against decks from *other* submissions in the same scope."""
    peers = _peer_decks(db, deck)

    distinct_layouts = len(set(deck.layout_fingerprints or []))
    own_layouts = Counter(deck.layout_fingerprints or [])
    own_shingles = Counter(_shingles(deck.extracted_text))
    own_scheme = _scheme(deck)

    comparisons: list[DeckComparison] = []
    for peer in peers:
        peer_layouts = Counter(peer.layout_fingerprints or [])
        # Fingerprints from different extractors describe different things, so a
        # PPTX shape tree can never be compared against PDF page metrics.
        comparable = _scheme(peer) == own_scheme
        layout_weight, text_weight, _ = _weights(distinct_layouts, comparable=comparable)

        comparison = DeckComparison(
            deck_id=peer.id,
            submission_id=peer.submission_id,
            filename=peer.filename,
            layout_similarity=_weighted_jaccard(own_layouts, peer_layouts) if comparable else 0.0,
            text_similarity=_weighted_jaccard(own_shingles, Counter(_shingles(peer.extracted_text))),
            shared_slide_layouts=(
                sum(min(count, peer_layouts[key]) for key, count in own_layouts.items()) if comparable else 0
            ),
            layout_comparable=comparable,
        )
        comparison.combined = round(
            comparison.layout_similarity * layout_weight + comparison.text_similarity * text_weight, 4
        )
        comparisons.append(comparison)

    comparisons.sort(key=lambda c: -c.combined)
    top = comparisons[:limit]

    highest = top[0].combined if top else 0.0
    risk_pct = round(highest * 100, 1)
    _, _, layout_confidence = _weights(
        distinct_layouts,
        comparable=top[0].layout_comparable if top else True,
    )

    return {
        "compared_against": len(peers),
        "scope": "event" if deck.event_id else "all_decks",
        "risk_pct": risk_pct,
        "risk_level": _risk_level(risk_pct),
        "duplicate_upload": any(peer.file_sha256 == deck.file_sha256 for peer in peers),
        "layout_confidence": layout_confidence,
        "distinct_slide_layouts": distinct_layouts,
        "fingerprint_scheme": own_scheme,
        "matches": [
            {
                "deck_id": c.deck_id,
                "submission_id": c.submission_id,
                "filename": c.filename,
                "layout_similarity_pct": round(c.layout_similarity * 100, 1),
                "text_similarity_pct": round(c.text_similarity * 100, 1),
                "shared_slide_layouts": c.shared_slide_layouts,
                "layout_comparable": c.layout_comparable,
                "combined_pct": round(c.combined * 100, 1),
            }
            for c in top
        ],
        "note": "Layout and description-level similarity between submissions. Not source-code plagiarism detection.",
    }


def to_flags(report: dict) -> list[dict]:
    flags: list[dict] = []

    if report.get("duplicate_upload"):
        flags.append(
            {
                "type": "duplicate_upload",
                "severity": "warning",
                "detail": "A byte-identical deck (same SHA-256) was already submitted by another submission.",
            }
        )

    risk = report.get("risk_pct", 0.0)
    top_match = (report.get("matches") or [{}])[0]
    target = top_match.get("submission_id") or top_match.get("deck_id")

    if risk >= 70:
        flags.append(
            {
                "type": "template_plagiarism",
                "severity": "critical",
                "detail": f"Very high template and content overlap ({risk}%) with submission {target} — needs manual review.",
            }
        )
    elif risk >= 45:
        flags.append(
            {
                "type": "template_plagiarism",
                "severity": "warning",
                "detail": f"Notable overlap ({risk}%) with submission {target}.",
            }
        )

    confidence = report.get("layout_confidence")
    if report.get("compared_against") and confidence in ("low", "incomparable"):
        detail = (
            "The closest match was extracted by a different method (PDF vs PowerPoint), so only text "
            "overlap could be compared."
            if confidence == "incomparable"
            else (
                f"Only {report.get('distinct_slide_layouts')} distinct slide layouts found, so the layout "
                "similarity signal was down-weighted in favour of text overlap."
            )
        )
        flags.append({"type": "layout_signal_weak", "severity": "info", "detail": detail})

    return flags


def _weights(distinct_layouts: int, *, comparable: bool = True) -> tuple[float, float, str]:
    """A deck built from one repeated layout carries little layout signal."""
    if not comparable:
        return 0.0, 1.0, "incomparable"
    if distinct_layouts < MIN_DISTINCT_LAYOUTS:
        return 0.25, 0.75, "low"
    return 0.6, 0.4, "normal"


def _scheme(deck: PitchDeck) -> str:
    return (deck.extraction_meta or {}).get("fingerprint_scheme", "unknown")


def _peer_decks(db: Session, deck: PitchDeck) -> list[PitchDeck]:
    """Other submissions' decks. A submission is never compared against itself."""
    stmt = select(PitchDeck).where(PitchDeck.id != deck.id)
    if deck.event_id:
        stmt = stmt.where(PitchDeck.event_id == deck.event_id)
    if deck.submission_id:
        stmt = stmt.where(
            or_(PitchDeck.submission_id.is_(None), PitchDeck.submission_id != deck.submission_id)
        )
    return list(db.scalars(stmt.limit(500)))


def _weighted_jaccard(left: Counter, right: Counter) -> float:
    """Multiset Jaccard — keeps repeat counts, unlike a plain set comparison."""
    if not left or not right:
        return 0.0
    keys = set(left) | set(right)
    intersection = sum(min(left[key], right[key]) for key in keys)
    union = sum(max(left[key], right[key]) for key in keys)
    return round(intersection / union, 4) if union else 0.0


def _shingles(text: str) -> list[str]:
    words = _WORD.findall((text or "").lower())
    if len(words) < SHINGLE_SIZE:
        return []
    return [" ".join(words[i : i + SHINGLE_SIZE]) for i in range(len(words) - SHINGLE_SIZE + 1)]


def _risk_level(risk_pct: float) -> str:
    if risk_pct >= 70:
        return "high"
    if risk_pct >= 45:
        return "medium"
    if risk_pct >= 20:
        return "low"
    return "minimal"
