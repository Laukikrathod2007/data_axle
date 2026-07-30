"""Module 9 orchestration: extract -> evaluate -> merge deterministic signals -> persist."""

from __future__ import annotations

import logging

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.agents.presentation_evaluation_agent import DeckEvaluationInput, agent
from app.core.config import settings
from app.core.errors import ApiError
from app.models.pitch import PitchAnalysis, PitchDeck
from app.prompts.pitch_prompts import AXIS_WEIGHTS
from app.schemas.pitch import AnalyzeDeckRequest, PitchAIAnalysis
from app.services import deck_extractor, fraud_signals, genericness, template_plagiarism

logger = logging.getLogger(__name__)

FRAUD_MODULE = "module_9_pitch"

MAX_TEXT_CHARS = 60_000  # keeps the extracted-text fallback prompt within budget

CONTENT_TYPES = {
    "pdf": "application/pdf",
    "pptx": "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    "ppt": "application/vnd.ms-powerpoint",
}


def analyze_upload(db: Session, *, filename: str, content: bytes, request: AnalyzeDeckRequest) -> PitchAnalysis:
    """Ingest an uploaded deck and produce a full analysis."""
    extracted = deck_extractor.extract(filename, content)
    deck = _upsert_deck(db, filename=filename, extracted=extracted, request=request)
    return _run_analysis(db, deck, extracted_pdf=extracted.pdf_bytes, context_notes=request.context_notes)


def reanalyze(db: Session, deck: PitchDeck, *, context_notes: str | None = None) -> PitchAnalysis:
    """Re-run the analysis from stored extraction output (no re-upload needed).

    The rendered PDF is not persisted, so a re-run always uses the stored
    per-slide text. That is why the response reports `analysis_mode`.
    """
    return _run_analysis(db, deck, extracted_pdf=None, context_notes=context_notes)


# --------------------------------------------------------------------------- internals


def _upsert_deck(
    db: Session,
    *,
    filename: str,
    extracted: deck_extractor.ExtractedDeck,
    request: AnalyzeDeckRequest,
) -> PitchDeck:
    """Reuse an existing row when the same file is re-uploaded for the same submission."""
    existing = db.scalar(
        select(PitchDeck).where(
            PitchDeck.file_sha256 == extracted.sha256,
            PitchDeck.submission_id == request.submission_id,
        )
    )

    full_text = extracted.full_text

    if existing:
        deck = existing
        deck.filename = filename
        deck.candidate_id = request.candidate_id or deck.candidate_id
        deck.event_id = request.event_id or deck.event_id
    else:
        deck = PitchDeck(
            submission_id=request.submission_id,
            candidate_id=request.candidate_id,
            event_id=request.event_id,
        )
        db.add(deck)

    deck.filename = filename
    deck.content_type = CONTENT_TYPES.get(extracted.source_kind, "application/octet-stream")
    deck.source_kind = extracted.source_kind
    deck.file_size_bytes = extracted.size_bytes
    deck.file_sha256 = extracted.sha256
    deck.slide_count = extracted.slide_count
    deck.extracted_text = full_text[:MAX_TEXT_CHARS]
    deck.slide_texts = extracted.slide_texts
    deck.layout_fingerprints = extracted.layout_fingerprints
    deck.extraction_meta = extracted.meta

    # Commit before the AI call. Holding a write transaction open across a 20-40s
    # network round trip blocks every other upload (on SQLite it raises
    # "database is locked"). The deck is a useful record on its own, and a failed
    # analysis can be retried via /decks/{id}/reanalyze.
    db.commit()
    return deck


def _run_analysis(
    db: Session,
    deck: PitchDeck,
    *,
    extracted_pdf: bytes | None,
    context_notes: str | None,
) -> PitchAnalysis:
    if not (deck.extracted_text or "").strip() and extracted_pdf is None:
        raise ApiError(
            "No readable content found in this deck. It may be an image-only export without a text layer.",
            code="no_extractable_content",
            status_code=422,
        )

    pdf_for_model = _pdf_within_inline_limit(extracted_pdf)

    evaluation = agent.run(
        DeckEvaluationInput(
            pdf_bytes=pdf_for_model,
            deck_text=_deck_text(deck),
            slide_count=deck.slide_count,
            context_notes=context_notes,
        )
    )
    ai = evaluation.analysis

    genericness_report = genericness.score(deck.extracted_text or "")
    plagiarism_report = template_plagiarism.audit(db, deck)

    overall = compute_overall_score(ai)
    flags = _build_flags(ai, genericness_report, plagiarism_report)

    analysis = PitchAnalysis(
        deck_id=deck.id,
        submission_id=deck.submission_id,
        overall_score=overall,
        scores_json=_scores_payload(ai, overall),
        drift_json=ai.drift.model_dump(),
        genericness_json=genericness_report,
        plagiarism_json=plagiarism_report,
        slide_summaries_json=[s.model_dump() for s in ai.slide_summaries],
        suggestions_json=[s.model_dump() for s in ai.suggestions],
        flags_json=flags,
        summary=ai.summary,
        model_used=evaluation.model_used,
        analysis_mode=evaluation.mode,
    )
    db.add(analysis)
    db.flush()

    _publish_fraud_signals(db, deck, analysis, flags)

    db.commit()
    db.refresh(analysis)
    return analysis


def _publish_fraud_signals(db: Session, deck: PitchDeck, analysis: PitchAnalysis, flags: list[dict]) -> None:
    """Side-effect write to the shared signal table Module 10 aggregates.

    Keyed on the deck so a re-analysis replaces its own earlier signals instead
    of stacking duplicates.
    """
    written = fraud_signals.record(
        db,
        module=FRAUD_MODULE,
        flags=flags,
        reference_id=deck.id,
        candidate_id=deck.candidate_id,
        submission_id=deck.submission_id,
        event_id=deck.event_id,
        evidence={
            "analysis_id": analysis.id,
            "deck_filename": deck.filename,
            "file_sha256": deck.file_sha256,
            "overall_score": analysis.overall_score,
            "genericness_score": (analysis.genericness_json or {}).get("genericness_score"),
            "plagiarism_risk_pct": (analysis.plagiarism_json or {}).get("risk_pct"),
        },
    )
    logger.info("Module 9 published %d fraud signals for deck %s", written, deck.id)


def _pdf_within_inline_limit(pdf_bytes: bytes | None) -> bytes | None:
    if pdf_bytes is None:
        return None
    if len(pdf_bytes) > settings.MAX_INLINE_PDF_MB * 1024 * 1024:
        logger.info("Deck PDF exceeds inline limit; falling back to extracted text.")
        return None
    return pdf_bytes


def _deck_text(deck: PitchDeck) -> str:
    slides = deck.slide_texts or []
    if slides:
        rendered = "\n\n".join(f"--- Slide {i + 1} ---\n{text}".strip() for i, text in enumerate(slides))
        return rendered[:MAX_TEXT_CHARS]
    return (deck.extracted_text or "")[:MAX_TEXT_CHARS]


def compute_overall_score(ai: PitchAIAnalysis) -> float:
    """Weighted axis average — computed in Python, never by the LLM.

    Reused by Module 11 as the `Pitch Score` term of ProjectScore.
    """
    scores = ai.scores.model_dump()
    total_weight = 0.0
    weighted = 0.0
    for axis, weight in AXIS_WEIGHTS.items():
        axis_score = scores.get(axis, {}).get("score")
        if axis_score is None:
            continue
        weighted += float(axis_score) * weight
        total_weight += weight
    if not total_weight:
        return 0.0
    return round(weighted / total_weight, 1)


def _scores_payload(ai: PitchAIAnalysis, overall: float) -> dict:
    return {
        "overall": overall,
        "weights": AXIS_WEIGHTS,
        "axes": ai.scores.model_dump(),
        "strengths": ai.strengths,
        "risks": ai.risks,
        "content_originality": ai.content_originality.model_dump(),
        "deck_title": ai.deck_title,
    }


def _build_flags(ai: PitchAIAnalysis, genericness_report: dict, plagiarism_report: dict) -> list[dict]:
    """Merge AI drift findings with deterministic signals into one flag list.

    Every flag carries its `source` so Module 10 can weight semantic judgment
    differently from reproducible signals. These are advisory risk signals for a
    human reviewer, never verdicts.
    """
    flags: list[dict] = [
        {
            "type": "problem_solution_drift",
            "severity": finding.severity,
            "detail": f"{finding.slides}: {finding.issue}",
            "source": "ai",
        }
        for finding in ai.drift.findings
    ]

    if ai.drift.tech_stack_alignment == "inconsistent":
        flags.append(
            {
                "type": "tech_stack_drift",
                "severity": "warning",
                "detail": "Technologies named in the solution/architecture slides are inconsistent across the deck.",
                "source": "ai",
            }
        )

    for claim in ai.content_originality.unsupported_claims[:3]:
        flags.append({"type": "unsupported_claim", "severity": "info", "detail": claim, "source": "ai"})

    for flag in genericness.to_flags(genericness_report) + template_plagiarism.to_flags(plagiarism_report):
        flags.append({**flag, "source": "deterministic"})

    severity_rank = {"critical": 0, "warning": 1, "info": 2, "ok": 3}
    flags.sort(key=lambda f: severity_rank.get(f.get("severity", "info"), 2))
    return flags
