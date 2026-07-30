"""Deterministic 'genericness' scoring for deck copy.

Per the PRD's Responsible-AI stance we make no claim of detecting AI authorship.
Instead we measure observable, reproducible properties of the text: buzzword
density, vague/unsupported claims, templated boilerplate, and how much of the
deck is actually quantified. Higher score = more generic.
"""

from __future__ import annotations

import re

BUZZWORDS = (
    "revolutionary", "revolutionize", "game changer", "game-changing", "cutting edge", "cutting-edge",
    "state of the art", "state-of-the-art", "next generation", "next-gen", "world class", "world-class",
    "seamless", "synergy", "disruptive", "disrupt", "paradigm shift", "leverage", "holistic",
    "unprecedented", "best in class", "best-in-class", "one stop solution", "one-stop", "robust",
    "scalable solution", "innovative solution", "bleeding edge", "turnkey", "frictionless",
    "ai-powered", "ai powered", "blockchain-powered", "hyper-personalised", "hyper-personalized",
)

VAGUE_CLAIM_PATTERNS = (
    r"\bmarket is (?:huge|massive|growing rapidly)\b",
    r"\bno (?:real )?competitors?\b",
    r"\b(?:everyone|every business|all companies) needs?\b",
    r"\b(?:significantly|dramatically|drastically) (?:better|faster|cheaper|improve\w*)\b",
    r"\bindustry[- ]leading\b",
    r"\b100% (?:accurate|secure|reliable)\b",
    r"\b(?:huge|massive|enormous) (?:potential|opportunity|impact)\b",
    r"\bwe will (?:dominate|capture the market)\b",
    r"\bfirst of its kind\b",
)

TEMPLATE_PHRASES = (
    "problem statement", "our solution", "market opportunity", "business model",
    "go to market", "go-to-market", "competitive landscape", "the ask", "thank you",
    "meet the team", "our vision", "tech stack", "future scope",
)

# Numbers carrying a unit / currency / percentage — evidence of a quantified claim.
QUANTIFIED_PATTERN = re.compile(
    r"(?:[₹$€£]\s?\d[\d,.]*\s?(?:k|m|b|bn|cr|lakh|crore)?)"
    r"|(?:\d[\d,.]*\s?%)"
    r"|(?:\d[\d,.]*\s?(?:x|ms|s|sec|seconds|hrs|hours|days|weeks|months|years|gb|tb|req/s|qps|tokens/sec|users|customers|clients|employees))",
    re.IGNORECASE,
)

WORD_PATTERN = re.compile(r"[A-Za-z][A-Za-z'\-]+")


def score(text: str) -> dict:
    """Return a genericness report for the full deck text."""
    lowered = text.lower()
    words = WORD_PATTERN.findall(lowered)
    word_count = len(words)

    if word_count < 30:
        return {
            "genericness_score": 0.0,
            "confidence": "low",
            "word_count": word_count,
            "buzzword_hits": [],
            "buzzword_density_per_1k": 0.0,
            "vague_claims": [],
            "template_phrases": [],
            "quantified_claims": 0,
            "quantified_per_1k": 0.0,
            "note": "Too little extractable text for a reliable genericness signal.",
        }

    buzzword_hits = _count_phrases(lowered, BUZZWORDS)
    template_hits = _count_phrases(lowered, TEMPLATE_PHRASES)
    vague_claims = _match_patterns(text, VAGUE_CLAIM_PATTERNS)
    quantified = len(QUANTIFIED_PATTERN.findall(text))

    buzzword_total = sum(count for _, count in buzzword_hits)
    buzz_density = round(buzzword_total / word_count * 1000, 2)
    quant_density = round(quantified / word_count * 1000, 2)

    # Deterministic composite: buzzwords and vague claims push the score up,
    # quantified evidence pulls it back down.
    buzz_component = min(buzz_density / 12.0, 1.0) * 45
    vague_component = min(len(vague_claims) / 5.0, 1.0) * 30
    template_component = min(len(template_hits) / 8.0, 1.0) * 10
    evidence_relief = min(quant_density / 10.0, 1.0) * 25

    raw = buzz_component + vague_component + template_component + 15 - evidence_relief
    genericness_score = round(max(0.0, min(100.0, raw)), 1)

    return {
        "genericness_score": genericness_score,
        "confidence": "medium" if word_count < 250 else "high",
        "word_count": word_count,
        "buzzword_hits": [{"phrase": phrase, "count": count} for phrase, count in buzzword_hits],
        "buzzword_density_per_1k": buzz_density,
        "vague_claims": vague_claims[:10],
        "template_phrases": [phrase for phrase, _ in template_hits],
        "quantified_claims": quantified,
        "quantified_per_1k": quant_density,
        "note": "Measures buzzword density and unsupported claims. Not an AI-authorship detector.",
    }


def to_flags(report: dict) -> list[dict]:
    """Convert a genericness report into recruiter-facing flags (deterministic source)."""
    flags: list[dict] = []
    genericness = report.get("genericness_score", 0.0)

    if genericness >= 65:
        flags.append(
            {
                "type": "genericness",
                "severity": "warning",
                "detail": (
                    f"Copy reads as templated — genericness {genericness}/100 with "
                    f"{report.get('buzzword_density_per_1k', 0)} buzzwords per 1k words."
                ),
            }
        )
    elif genericness >= 45:
        flags.append(
            {
                "type": "genericness",
                "severity": "info",
                "detail": f"Moderate genericness ({genericness}/100). Replace buzzwords with concrete metrics.",
            }
        )

    if report.get("vague_claims"):
        flags.append(
            {
                "type": "vague_claim_language",
                "severity": "info",
                "detail": "Vague claim patterns matched: " + "; ".join(report["vague_claims"][:3]),
            }
        )

    if report.get("word_count", 0) >= 120 and report.get("quantified_claims", 0) == 0:
        flags.append(
            {
                "type": "no_quantified_evidence",
                "severity": "warning",
                "detail": "No quantified metrics (%, currency, latency, user counts) found anywhere in the deck.",
            }
        )

    return flags


def _count_phrases(lowered: str, phrases: tuple[str, ...]) -> list[tuple[str, int]]:
    hits: list[tuple[str, int]] = []
    for phrase in phrases:
        pattern = r"\b" + re.escape(phrase).replace(r"\ ", r"[\s\-]+") + r"\b"
        count = len(re.findall(pattern, lowered))
        if count:
            hits.append((phrase, count))
    return sorted(hits, key=lambda item: -item[1])


def _match_patterns(text: str, patterns: tuple[str, ...]) -> list[str]:
    found: list[str] = []
    for pattern in patterns:
        for match in re.finditer(pattern, text, re.IGNORECASE):
            snippet = match.group(0).strip()
            if snippet and snippet not in found:
                found.append(snippet)
    return found
