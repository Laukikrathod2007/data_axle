"""Innovation scoring: how distinct a submission is from the rest of its event.

Innovation is inherently *relative* — "novel" only means anything compared with what
everyone else built. Each submission's problem + solution text is compared against every
other submission in the same event; the more it overlaps, the less distinct it is.

Deterministic, no AI.

NOTE ON THE PRD: the spec calls for embedding-clustering via `pgvector`. Module 5 owns
that infrastructure and does not exist yet, so this uses word-shingle Jaccard plus
token-overlap — the same technique already used by Module 9's plagiarism audit and
Module 10's duplicate detection. Swap `_similarity` for a vector query when Module 5 lands.
"""

from __future__ import annotations

import re
from collections import Counter
from dataclasses import dataclass

SHINGLE_SIZE = 4
NEAR_DUPLICATE_THRESHOLD = 0.55
_WORD = re.compile(r"[a-z0-9]+")

# Words shared by nearly every hackathon pitch; they say nothing about distinctiveness.
STOPWORDS = {
    "the", "a", "an", "and", "or", "for", "with", "that", "this", "our", "we", "to", "of",
    "in", "on", "is", "are", "be", "by", "as", "it", "using", "use", "uses", "used",
    "platform", "solution", "system", "app", "application", "project", "users", "user",
    "data", "ai", "based", "help", "helps", "make", "makes", "can", "will", "provide",
    "provides", "problem", "build", "built", "building", "new",
}


@dataclass
class SubmissionText:
    submission_id: str
    submission_key: str
    team_name: str
    text: str


@dataclass
class InnovationResult:
    submission_id: str
    innovation_score: float | None
    mean_similarity: float
    max_similarity: float
    nearest: list[dict]
    peer_count: int


def score_event(entries: list[SubmissionText]) -> dict[str, InnovationResult]:
    """Score every submission in an event relative to its peers."""
    prepared = {e.submission_id: (Counter(_shingles(e.text)), _keywords(e.text)) for e in entries}
    results: dict[str, InnovationResult] = {}

    for entry in entries:
        own_shingles, own_keywords = prepared[entry.submission_id]
        comparisons: list[dict] = []

        for peer in entries:
            if peer.submission_id == entry.submission_id:
                continue
            peer_shingles, peer_keywords = prepared[peer.submission_id]
            similarity = _similarity(own_shingles, peer_shingles, own_keywords, peer_keywords)
            comparisons.append(
                {
                    "submission_id": peer.submission_id,
                    "submission_key": peer.submission_key,
                    "team_name": peer.team_name,
                    "similarity_pct": round(similarity * 100, 1),
                }
            )

        if not comparisons:
            # A single-entry event has no basis for a relative judgement.
            results[entry.submission_id] = InnovationResult(
                submission_id=entry.submission_id,
                innovation_score=None,
                mean_similarity=0.0,
                max_similarity=0.0,
                nearest=[],
                peer_count=0,
            )
            continue

        similarities = [c["similarity_pct"] / 100 for c in comparisons]
        mean_similarity = sum(similarities) / len(similarities)
        max_similarity = max(similarities)
        comparisons.sort(key=lambda c: -c["similarity_pct"])

        # Weight the closest match more heavily than the average: building the same thing
        # as one other team matters more than sharing vocabulary with the whole field.
        blended = mean_similarity * 0.4 + max_similarity * 0.6
        innovation = round(max(0.0, min(100.0, (1.0 - blended) * 100)), 1)

        results[entry.submission_id] = InnovationResult(
            submission_id=entry.submission_id,
            innovation_score=innovation,
            mean_similarity=round(mean_similarity, 4),
            max_similarity=round(max_similarity, 4),
            nearest=comparisons[:3],
            peer_count=len(comparisons),
        )

    return results


def near_duplicate_flags(entry: SubmissionText, result: InnovationResult) -> list[dict]:
    """Description-level overlap between submissions — Module 10 aggregates these.

    Scoped honestly: this compares write-ups, not source code.
    """
    if not result.nearest:
        return []

    closest = result.nearest[0]
    similarity = closest["similarity_pct"] / 100

    if similarity >= 0.8:
        severity = "critical"
    elif similarity >= NEAR_DUPLICATE_THRESHOLD:
        severity = "warning"
    else:
        return []

    return [
        {
            "type": "submission_description_overlap",
            "severity": severity,
            "detail": (
                f"Submission '{entry.team_name}' describes its problem and solution "
                f"{closest['similarity_pct']}% similarly to '{closest['team_name']}' "
                f"({closest['submission_key']}). Write-up level only — not a code-plagiarism finding."
            ),
            "source": "deterministic",
        }
    ]


# ------------------------------------------------------------------------ internals


def _similarity(
    own_shingles: Counter, peer_shingles: Counter, own_keywords: set[str], peer_keywords: set[str]
) -> float:
    """Blend phrase-level and concept-level overlap.

    Shingles catch copied phrasing; keyword overlap catches the same idea expressed
    in different words. Neither alone is enough.
    """
    phrase = _weighted_jaccard(own_shingles, peer_shingles)
    concept = _set_jaccard(own_keywords, peer_keywords)
    return phrase * 0.5 + concept * 0.5


def _weighted_jaccard(left: Counter, right: Counter) -> float:
    if not left or not right:
        return 0.0
    keys = set(left) | set(right)
    intersection = sum(min(left[k], right[k]) for k in keys)
    union = sum(max(left[k], right[k]) for k in keys)
    return intersection / union if union else 0.0


def _set_jaccard(left: set[str], right: set[str]) -> float:
    if not left or not right:
        return 0.0
    return len(left & right) / len(left | right)


def _shingles(text: str) -> list[str]:
    words = _WORD.findall((text or "").lower())
    if len(words) < SHINGLE_SIZE:
        return []
    return [" ".join(words[i : i + SHINGLE_SIZE]) for i in range(len(words) - SHINGLE_SIZE + 1)]


def _keywords(text: str) -> set[str]:
    return {w for w in _WORD.findall((text or "").lower()) if len(w) > 3 and w not in STOPWORDS}
