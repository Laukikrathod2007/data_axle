"""Generate sample pitch decks for testing Module 9.

Produces a deliberately strong deck and a deliberately weak one so the scoring
spread is visible, plus a PDF version to exercise the native-PDF path.

Run from the repo root with the backend venv:
    backend\\.venv\\Scripts\\python.exe samples\\generate_samples.py
"""

from pathlib import Path

from pptx import Presentation
from pptx.chart.data import CategoryChartData
from pptx.enum.chart import XL_CHART_TYPE
from pptx.util import Inches, Pt

OUT_DIR = Path(__file__).parent

# Specific problem, named users, quantified claims, real architecture, stated risks.
STRONG_DECK = [
    ("MediTriage AI", "Offline-first ML triage for rural primary health centres"),
    (
        "Problem Statement",
        "Primary health centres in rural Maharashtra see 180 patients per doctor per day. Triage is "
        "manual and paper-based, and an internal audit of 4 centres found 34% of critical cases were "
        "escalated more than 2 hours late.",
    ),
    (
        "Our Solution",
        "An offline-first Android app that scores patient severity in under 2 seconds from six vitals "
        "plus a 12-question intake, using a quantised gradient-boosted model that runs entirely "
        "on-device. Staff get a red/amber/green queue ordering, not a diagnosis.",
    ),
    (
        "Architecture",
        "TensorFlow Lite model (4.1MB) on-device, SQLite write-ahead queue, syncing to FastAPI and "
        "Postgres when connectivity returns. Patient data is encrypted at rest with per-device keys; "
        "no identifiable data leaves the handset unencrypted.",
    ),
    (
        "Market Opportunity",
        "25,000 primary health centres in India. SAM of $68M in clinical decision tooling, growing "
        "19% CAGR per the 2025 NHSRC digital health report.",
    ),
    (
        "Business Model",
        "Per-centre licence at $240 per year, billed to the district health authority. 6 pilot centres "
        "signed, $1,400 MRR today, 92% weekly active usage across pilots.",
    ),
    (
        "Roadmap and Risks",
        "Q1: ICMR ethics approval. Q2: 40 centres across 3 districts. Key risk: model drift on regional "
        "disease patterns, mitigated by quarterly retraining against validated discharge outcomes. "
        "Secondary risk: Android fragmentation on sub-2GB devices, mitigated by the quantised model.",
    ),
    ("Team", "Two ML engineers (ex-Practo, ex-Qure.ai), one clinician advisor from KEM Hospital, Mumbai."),
]

# Buzzwords, no numbers, unsupported claims, solution that ignores the problem.
WEAK_DECK = [
    ("SynergyFlow", "A revolutionary AI-powered platform"),
    (
        "Problem Statement",
        "The market is huge and growing rapidly. Every business needs a better way to work. "
        "Legacy tools are not scalable and cause friction.",
    ),
    (
        "Our Solution",
        "A seamless, cutting-edge, AI-powered platform that leverages next-generation technology to "
        "deliver a holistic, best-in-class experience for everyone.",
    ),
    (
        "Market Opportunity",
        "The market is massive with unprecedented potential. We have no real competitors and "
        "significantly better technology.",
    ),
    (
        "Business Model",
        "Industry-leading SaaS pricing. Our solution is 100% secure and 100% reliable. "
        "We will dominate the market.",
    ),
    ("Thank You", "SynergyFlow - disrupting the paradigm."),
]


def build_deck(slides, *, with_chart=False) -> Presentation:
    prs = Presentation()
    blank = prs.slide_layouts[6]

    for index, (title, body) in enumerate(slides):
        slide = prs.slides.add_slide(blank)
        # Alternate the margin so the deck has more than one layout fingerprint.
        left = Inches(0.6) if index % 2 == 0 else Inches(1.4)

        title_box = slide.shapes.add_textbox(left, Inches(0.4), Inches(8.2), Inches(1.0))
        title_box.text_frame.text = title
        title_box.text_frame.paragraphs[0].font.size = Pt(32)

        body_box = slide.shapes.add_textbox(left, Inches(1.7), Inches(8.2), Inches(2.6))
        body_box.text_frame.word_wrap = True
        body_box.text_frame.text = body
        for paragraph in body_box.text_frame.paragraphs:
            paragraph.font.size = Pt(14)

        # A real chart proves diagrams survive the LibreOffice conversion.
        if with_chart and title == "Market Opportunity":
            chart_data = CategoryChartData()
            chart_data.categories = ["2024", "2025", "2026", "2027"]
            chart_data.add_series("Clinical tooling spend ($M)", (40, 48, 57, 68))
            slide.shapes.add_chart(
                XL_CHART_TYPE.COLUMN_CLUSTERED, Inches(1.2), Inches(4.3), Inches(7.0), Inches(2.4), chart_data
            )

    return prs


def main() -> None:
    strong = OUT_DIR / "strong-deck-meditriage.pptx"
    weak = OUT_DIR / "weak-deck-synergyflow.pptx"

    build_deck(STRONG_DECK, with_chart=True).save(strong)
    build_deck(WEAK_DECK).save(weak)
    print(f"wrote {strong.name} ({strong.stat().st_size // 1024} KB)")
    print(f"wrote {weak.name} ({weak.stat().st_size // 1024} KB)")

    # PDF version, so the native-PDF path can be tested without PowerPoint.
    try:
        import sys

        sys.path.insert(0, str(OUT_DIR.parent / "backend"))
        from app.services import deck_extractor

        pdf_bytes = deck_extractor.convert_pptx_to_pdf(strong.read_bytes(), strong.name)
        if pdf_bytes:
            pdf_path = OUT_DIR / "strong-deck-meditriage.pdf"
            pdf_path.write_bytes(pdf_bytes)
            print(f"wrote {pdf_path.name} ({pdf_path.stat().st_size // 1024} KB)")
        else:
            print("skipped PDF: LibreOffice not available")
    except ImportError:
        print("skipped PDF: run this from the repo root with the backend venv")


if __name__ == "__main__":
    main()
