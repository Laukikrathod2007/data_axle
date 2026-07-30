"""Deterministic deck ingestion: hashing, PPTX->PDF conversion, text & layout extraction.

No AI is used here. Everything in this module is reproducible, which keeps the
Gemini call in `pitch_analyzer` focused purely on semantic judgment.
"""

from __future__ import annotations

import hashlib
import io
import logging
import shutil
import subprocess
import tempfile
from dataclasses import dataclass, field
from pathlib import Path

from pptx import Presentation
from pptx.util import Emu
from pypdf import PdfReader

from app.core.config import settings
from app.core.errors import ApiError

logger = logging.getLogger(__name__)

SUPPORTED_EXTENSIONS = {".pdf", ".pptx", ".ppt"}

# Layout fingerprints are only comparable between decks built by the same scheme.
PDF_PAGE_SCHEME = "pdf_pages"
PPTX_SHAPE_SCHEME = "pptx_shapes"

_SOFFICE_CANDIDATES = (
    r"C:\Program Files\LibreOffice\program\soffice.exe",
    r"C:\Program Files (x86)\LibreOffice\program\soffice.exe",
    "/usr/bin/soffice",
    "/usr/bin/libreoffice",
    "/Applications/LibreOffice.app/Contents/MacOS/soffice",
)


@dataclass
class ExtractedDeck:
    """Everything we know about a deck before any AI reasoning happens."""

    source_kind: str  # 'pdf' | 'pptx'
    sha256: str
    size_bytes: int
    slide_count: int
    slide_texts: list[str] = field(default_factory=list)
    layout_fingerprints: list[str] = field(default_factory=list)
    pdf_bytes: bytes | None = None
    meta: dict = field(default_factory=dict)

    @property
    def full_text(self) -> str:
        return "\n\n".join(
            f"--- Slide {i + 1} ---\n{text}".strip() for i, text in enumerate(self.slide_texts)
        ).strip()


def sha256_hex(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def find_soffice() -> str | None:
    """Locate LibreOffice for headless PPTX->PDF conversion, if installed."""
    if settings.SOFFICE_PATH and Path(settings.SOFFICE_PATH).exists():
        return settings.SOFFICE_PATH
    for name in ("soffice", "libreoffice"):
        found = shutil.which(name)
        if found:
            return found
    for candidate in _SOFFICE_CANDIDATES:
        if Path(candidate).exists():
            return candidate
    return None


def convert_pptx_to_pdf(data: bytes, filename: str) -> bytes | None:
    """Convert a PPTX to PDF with headless LibreOffice. Returns None if unavailable."""
    soffice = find_soffice()
    if not soffice:
        return None

    suffix = Path(filename).suffix or ".pptx"
    with tempfile.TemporaryDirectory() as tmp:
        tmp_path = Path(tmp)
        source = tmp_path / f"deck{suffix}"
        source.write_bytes(data)

        # A private user profile per conversion. Without this, a second concurrent
        # soffice call silently reuses/blocks on the shared profile and produces no PDF.
        profile_dir = tmp_path / "lo_profile"
        profile_dir.mkdir()

        command = [
            soffice,
            f"-env:UserInstallation={profile_dir.as_uri()}",
            "--headless",
            "--norestore",
            "--invisible",
            "--nolockcheck",
            "--nodefault",
            "--nofirststartwizard",
            "--convert-to",
            "pdf",
            "--outdir",
            str(tmp_path),
            str(source),
        ]
        try:
            subprocess.run(command, check=True, capture_output=True, timeout=180)
        except (subprocess.SubprocessError, OSError) as exc:
            logger.warning("LibreOffice conversion failed for %s: %s", filename, exc)
            return None

        produced = source.with_suffix(".pdf")
        if not produced.exists():
            logger.warning("LibreOffice reported success but produced no PDF for %s", filename)
            return None
        return produced.read_bytes()


def extract(filename: str, data: bytes) -> ExtractedDeck:
    """Validate the upload and extract text + layout signals from it."""
    extension = Path(filename).suffix.lower()
    if extension not in SUPPORTED_EXTENSIONS:
        raise ApiError(
            f"Unsupported file type '{extension or 'unknown'}'. Upload a .pdf, .ppt or .pptx deck.",
            code="unsupported_file_type",
            status_code=415,
        )

    max_bytes = settings.MAX_UPLOAD_MB * 1024 * 1024
    if len(data) > max_bytes:
        raise ApiError(
            f"Deck is larger than the {settings.MAX_UPLOAD_MB}MB limit.",
            code="file_too_large",
            status_code=413,
        )
    if not data:
        raise ApiError("Uploaded file is empty.", code="empty_file", status_code=400)

    if extension == ".pdf":
        return _extract_from_pdf(data)
    return _extract_from_powerpoint(filename, data, kind=extension.lstrip("."))


# --------------------------------------------------------------------------- PDF


def _extract_from_pdf(data: bytes, *, converted_from: str | None = None) -> ExtractedDeck:
    try:
        reader = PdfReader(io.BytesIO(data))
    except Exception as exc:  # pypdf raises a range of parse errors
        raise ApiError("Could not read the PDF — the file may be corrupt or encrypted.", code="unreadable_pdf") from exc

    if reader.is_encrypted:
        try:
            reader.decrypt("")
        except Exception as exc:
            raise ApiError("The PDF is password protected.", code="encrypted_pdf") from exc

    slide_texts: list[str] = []
    fingerprints: list[str] = []
    for page in reader.pages:
        try:
            text = (page.extract_text() or "").strip()
        except Exception:
            text = ""
        slide_texts.append(text)
        fingerprints.append(_pdf_page_fingerprint(page, text))

    return ExtractedDeck(
        source_kind="pdf",
        sha256=sha256_hex(data),
        size_bytes=len(data),
        slide_count=len(reader.pages),
        slide_texts=slide_texts,
        layout_fingerprints=fingerprints,
        pdf_bytes=data,
        meta={
            "extractor": "pypdf",
            "converted_from": converted_from,
            "text_layer_pages": sum(1 for t in slide_texts if t),
            "fingerprint_scheme": PDF_PAGE_SCHEME,
        },
    )


def _pdf_page_fingerprint(page, text: str) -> str:
    """Coarse layout signature for a PDF page: text volume, line count, image presence."""
    try:
        image_count = len(page.images)
    except Exception:
        image_count = 0
    lines = len([line for line in text.splitlines() if line.strip()])
    box = page.mediabox
    aspect = round(float(box.width) / float(box.height), 2) if float(box.height) else 0.0
    signature = f"pdf|chars={len(text) // 200}|lines={lines // 3}|imgs={min(image_count, 6)}|aspect={aspect}"
    return hashlib.sha1(signature.encode()).hexdigest()[:16]


# ---------------------------------------------------------------------- PowerPoint


def _extract_from_powerpoint(filename: str, data: bytes, *, kind: str) -> ExtractedDeck:
    """Prefer LibreOffice->PDF (keeps visuals for Gemini); fall back to python-pptx."""
    pdf_bytes = convert_pptx_to_pdf(data, filename)
    if pdf_bytes:
        extracted = _extract_from_pdf(pdf_bytes, converted_from=kind)
        extracted.sha256 = sha256_hex(data)
        extracted.size_bytes = len(data)
        extracted.source_kind = kind
        # Layout fidelity is better from the original shape tree than from the render.
        structural = _extract_pptx_structure(data)
        if structural:
            extracted.layout_fingerprints = structural["fingerprints"]
            extracted.meta["notes_slides"] = structural["notes_count"]
            extracted.meta["fingerprint_scheme"] = PPTX_SHAPE_SCHEME
        extracted.meta["extractor"] = "libreoffice+pypdf"
        return extracted

    structural = _extract_pptx_structure(data)
    if structural is None:
        raise ApiError(
            "Legacy .ppt files need LibreOffice installed for conversion. Please upload a .pptx or .pdf instead.",
            code="conversion_unavailable",
            status_code=415,
        )

    return ExtractedDeck(
        source_kind=kind,
        sha256=sha256_hex(data),
        size_bytes=len(data),
        slide_count=len(structural["slide_texts"]),
        slide_texts=structural["slide_texts"],
        layout_fingerprints=structural["fingerprints"],
        pdf_bytes=None,
        meta={
            "extractor": "python-pptx",
            "libreoffice_available": False,
            "notes_slides": structural["notes_count"],
            "fingerprint_scheme": PPTX_SHAPE_SCHEME,
        },
    )


def _extract_pptx_structure(data: bytes) -> dict | None:
    """Per-slide text (incl. tables, notes) and a layout fingerprint from the shape tree."""
    try:
        presentation = Presentation(io.BytesIO(data))
    except Exception:
        return None  # .ppt (binary) or corrupt archive

    slide_width = int(presentation.slide_width or Emu(9144000))
    slide_height = int(presentation.slide_height or Emu(6858000))

    slide_texts: list[str] = []
    fingerprints: list[str] = []
    notes_count = 0

    for slide in presentation.slides:
        blocks: list[str] = []
        shape_signatures: list[str] = []

        for shape in slide.shapes:
            shape_signatures.append(_shape_signature(shape, slide_width, slide_height))
            if shape.has_text_frame:
                text = shape.text_frame.text.strip()
                if text:
                    blocks.append(text)
            if getattr(shape, "has_table", False):
                blocks.append(_table_to_text(shape.table))
            if getattr(shape, "has_chart", False):
                blocks.append(f"[chart: {shape.chart.chart_type}]")

        if slide.has_notes_slide:
            notes = (slide.notes_slide.notes_text_frame.text or "").strip()
            if notes:
                notes_count += 1
                blocks.append(f"[speaker notes] {notes}")

        slide_texts.append("\n".join(blocks).strip())
        fingerprints.append(hashlib.sha1("|".join(sorted(shape_signatures)).encode()).hexdigest()[:16])

    return {"slide_texts": slide_texts, "fingerprints": fingerprints, "notes_count": notes_count}


def _shape_signature(shape, slide_width: int, slide_height: int) -> str:
    """Quantise shape type/position/size into a grid cell so near-identical layouts collide."""
    try:
        left = int(shape.left or 0)
        top = int(shape.top or 0)
        width = int(shape.width or 0)
        height = int(shape.height or 0)
    except Exception:
        left = top = width = height = 0

    col = int((left / slide_width) * 6) if slide_width else 0
    row = int((top / slide_height) * 6) if slide_height else 0
    w_bucket = int((width / slide_width) * 6) if slide_width else 0
    h_bucket = int((height / slide_height) * 6) if slide_height else 0
    shape_type = getattr(shape, "shape_type", None)
    return f"{shape_type}:{col},{row},{w_bucket},{h_bucket}"


def _table_to_text(table) -> str:
    rows = []
    for row in table.rows:
        cells = [cell.text.strip().replace("\n", " ") for cell in row.cells]
        rows.append(" | ".join(cells))
    return "[table] " + " ; ".join(r for r in rows if r.strip(" |"))
