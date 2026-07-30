"""Module 9 — AI PPT Analyzer & Presentation Intelligence endpoints."""

from __future__ import annotations

from fastapi import APIRouter, Depends, File, Form, Query, UploadFile
from sqlalchemy import func, select
from sqlalchemy.orm import Session
from starlette.concurrency import run_in_threadpool

from app.core.database import get_db
from app.core.errors import ApiError
from app.models.fraud import FraudSignal
from app.models.pitch import PitchAnalysis, PitchDeck
from app.schemas.pitch import (
    AnalyzeDeckRequest,
    DeckInfo,
    PitchAnalysisDetail,
    PitchAnalysisListItem,
)
from app.services import deck_extractor, pitch_analyzer, template_plagiarism

router = APIRouter(prefix="/pitch", tags=["Module 9 — Pitch Intelligence"])


@router.post("/analyze", response_model=PitchAnalysisDetail, status_code=201)
async def analyze_deck(
    file: UploadFile = File(..., description="Pitch deck as .pdf, .pptx or .ppt"),
    submission_id: str | None = Form(default=None),
    candidate_id: str | None = Form(default=None),
    event_id: str | None = Form(default=None),
    context_notes: str | None = Form(default=None),
    db: Session = Depends(get_db),
):
    """Upload a deck and run the full multimodal analysis."""
    content = await file.read()
    request = AnalyzeDeckRequest(
        submission_id=submission_id,
        candidate_id=candidate_id,
        event_id=event_id,
        context_notes=context_notes,
    )

    analysis = await run_in_threadpool(
        pitch_analyzer.analyze_upload,
        db,
        filename=file.filename or "deck.pdf",
        content=content,
        request=request,
    )
    return _detail(analysis)


@router.get("/analyses", response_model=list[PitchAnalysisListItem])
def list_analyses(
    submission_id: str | None = Query(default=None),
    candidate_id: str | None = Query(default=None),
    event_id: str | None = Query(default=None),
    limit: int = Query(default=50, ge=1, le=200),
    db: Session = Depends(get_db),
):
    """List analyses, newest first, optionally scoped to a submission/candidate/event."""
    stmt = select(PitchAnalysis).join(PitchDeck, PitchAnalysis.deck_id == PitchDeck.id)

    if submission_id:
        stmt = stmt.where(PitchAnalysis.submission_id == submission_id)
    if candidate_id:
        stmt = stmt.where(PitchDeck.candidate_id == candidate_id)
    if event_id:
        stmt = stmt.where(PitchDeck.event_id == event_id)

    analyses = db.scalars(stmt.order_by(PitchAnalysis.analyzed_at.desc()).limit(limit)).all()
    return [
        PitchAnalysisListItem(
            id=a.id,
            deck_id=a.deck_id,
            submission_id=a.submission_id,
            overall_score=a.overall_score,
            summary=a.summary,
            flag_count=len(a.flags_json or []),
            analyzed_at=a.analyzed_at,
        )
        for a in analyses
    ]


@router.get("/analyses/{analysis_id}", response_model=PitchAnalysisDetail)
def get_analysis(analysis_id: str, db: Session = Depends(get_db)):
    return _detail(_require_analysis(db, analysis_id))


@router.get("/submissions/{submission_id}/latest", response_model=PitchAnalysisDetail)
def get_latest_for_submission(submission_id: str, db: Session = Depends(get_db)):
    """Latest analysis for a submission — the entry point Module 11 reads for Pitch Score."""
    analysis = db.scalar(
        select(PitchAnalysis)
        .where(PitchAnalysis.submission_id == submission_id)
        .order_by(PitchAnalysis.analyzed_at.desc())
        .limit(1)
    )
    if not analysis:
        raise ApiError(f"No pitch analysis found for submission '{submission_id}'.", code="not_found", status_code=404)
    return _detail(analysis)


@router.post("/decks/{deck_id}/reanalyze", response_model=PitchAnalysisDetail, status_code=201)
async def reanalyze_deck(
    deck_id: str,
    context_notes: str | None = Form(default=None),
    db: Session = Depends(get_db),
):
    """Re-run scoring on an already-ingested deck using its stored extraction."""
    deck = _require_deck(db, deck_id)
    analysis = await run_in_threadpool(pitch_analyzer.reanalyze, db, deck, context_notes=context_notes)
    return _detail(analysis)


@router.get("/decks", response_model=list[DeckInfo])
def list_decks(
    event_id: str | None = Query(default=None),
    submission_id: str | None = Query(default=None),
    limit: int = Query(default=50, ge=1, le=200),
    db: Session = Depends(get_db),
):
    stmt = select(PitchDeck)
    if event_id:
        stmt = stmt.where(PitchDeck.event_id == event_id)
    if submission_id:
        stmt = stmt.where(PitchDeck.submission_id == submission_id)
    decks = db.scalars(stmt.order_by(PitchDeck.created_at.desc()).limit(limit)).all()
    return [DeckInfo.model_validate(d) for d in decks]


@router.get("/decks/{deck_id}", response_model=DeckInfo)
def get_deck(deck_id: str, db: Session = Depends(get_db)):
    return DeckInfo.model_validate(_require_deck(db, deck_id))


@router.get("/decks/{deck_id}/slides")
def get_deck_slides(deck_id: str, db: Session = Depends(get_db)):
    """Raw per-slide extracted text — useful for debugging and evidence display."""
    deck = _require_deck(db, deck_id)
    return {
        "deck_id": deck.id,
        "slide_count": deck.slide_count,
        "extraction_meta": deck.extraction_meta or {},
        "slides": [
            {"slide_number": index + 1, "text": text, "layout_fingerprint": _fingerprint_at(deck, index)}
            for index, text in enumerate(deck.slide_texts or [])
        ],
    }


@router.get("/decks/{deck_id}/plagiarism")
def get_plagiarism_audit(deck_id: str, db: Session = Depends(get_db)):
    """Deterministic template-plagiarism audit against other stored decks, computed live."""
    deck = _require_deck(db, deck_id)
    return template_plagiarism.audit(db, deck)


@router.get("/signals")
def list_pitch_signals(
    submission_id: str | None = Query(default=None),
    candidate_id: str | None = Query(default=None),
    event_id: str | None = Query(default=None),
    limit: int = Query(default=100, ge=1, le=500),
    db: Session = Depends(get_db),
):
    """Trust signals this module published to the shared `fraud_signals` table.

    Module 10 aggregates the table directly; this endpoint exists so the deck UI
    and demos can show what Module 9 contributed.
    """
    stmt = select(FraudSignal).where(FraudSignal.module == pitch_analyzer.FRAUD_MODULE)
    if submission_id:
        stmt = stmt.where(FraudSignal.submission_id == submission_id)
    if candidate_id:
        stmt = stmt.where(FraudSignal.candidate_id == candidate_id)
    if event_id:
        stmt = stmt.where(FraudSignal.event_id == event_id)

    signals = db.scalars(stmt.order_by(FraudSignal.created_at.desc()).limit(limit)).all()
    return {
        "module": pitch_analyzer.FRAUD_MODULE,
        "count": len(signals),
        "signals": [
            {
                "id": s.id,
                "signal_type": s.signal_type,
                "severity": s.severity,
                "source": s.source,
                "detail": s.detail,
                "candidate_id": s.candidate_id,
                "submission_id": s.submission_id,
                "event_id": s.event_id,
                "reference_id": s.reference_id,
                "evidence": s.evidence_json or {},
                "created_at": s.created_at.isoformat(),
            }
            for s in signals
        ],
    }


@router.get("/capabilities")
def get_capabilities(db: Session = Depends(get_db)):
    """What this deployment can actually do — surfaced so the UI never over-promises."""
    soffice = deck_extractor.find_soffice()
    deck_count = db.scalar(select(func.count()).select_from(PitchDeck)) or 0

    notes = ["PDF decks are analysed natively by Gemini, including layout and diagrams."]
    if soffice:
        notes.append("PowerPoint decks are converted to PDF by LibreOffice, so visuals and diagrams are analysed too.")
    else:
        notes.append("LibreOffice is unavailable: .pptx decks fall back to extracted slide text and layout metadata.")
    notes.append("Genericness and template-plagiarism signals are deterministic; no AI-authorship claim is made.")

    return {
        "supported_extensions": sorted(deck_extractor.SUPPORTED_EXTENSIONS),
        "pptx_to_pdf_conversion": bool(soffice),
        "libreoffice_path": soffice,
        "pptx_fallback": "python-pptx structural extraction",
        "ppt_legacy_supported": bool(soffice),
        "visual_analysis": "all formats" if soffice else "pdf only",
        "decks_indexed": deck_count,
        "notes": notes,
    }


# --------------------------------------------------------------------------- helpers


def _require_analysis(db: Session, analysis_id: str) -> PitchAnalysis:
    analysis = db.get(PitchAnalysis, analysis_id)
    if not analysis:
        raise ApiError(f"Pitch analysis '{analysis_id}' not found.", code="not_found", status_code=404)
    return analysis


def _require_deck(db: Session, deck_id: str) -> PitchDeck:
    deck = db.get(PitchDeck, deck_id)
    if not deck:
        raise ApiError(f"Pitch deck '{deck_id}' not found.", code="not_found", status_code=404)
    return deck


def _fingerprint_at(deck: PitchDeck, index: int) -> str | None:
    fingerprints = deck.layout_fingerprints or []
    return fingerprints[index] if index < len(fingerprints) else None


def _detail(analysis: PitchAnalysis) -> PitchAnalysisDetail:
    # `deck` is the ORM relationship, so the whole payload validates straight from the model.
    return PitchAnalysisDetail.model_validate(analysis)
