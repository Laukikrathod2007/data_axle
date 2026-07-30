"""Anchored-rubric prompt + response schema for Module 9 (pitch deck evaluation).

The same anchored-rubric technique used by Module 2's Talent Score: every axis has
explicit tiered anchors so scores stay comparable across submissions instead of
drifting with free-form LLM judgment.
"""

from __future__ import annotations

SCORING_AXES = (
    "problem_understanding",
    "solution_clarity",
    "business_impact",
    "innovation",
    "technical_depth",
    "feasibility",
    "presentation_quality",
)

# Deterministic weights applied in Python — the LLM never computes the total.
AXIS_WEIGHTS: dict[str, float] = {
    "problem_understanding": 0.15,
    "solution_clarity": 0.15,
    "business_impact": 0.15,
    "innovation": 0.15,
    "technical_depth": 0.15,
    "feasibility": 0.15,
    "presentation_quality": 0.10,
}

RUBRIC = """
Score every axis on a 0-3 anchor level, then convert to a 0-100 score.
Level anchors (use them literally — do not invent intermediate meanings):

problem_understanding
  0 = no problem stated, or a restated buzzword. 1 = generic problem, no affected user named.
  2 = specific problem with a named user segment. 3 = specific problem with evidence (data, citation, field research).
solution_clarity
  0 = solution unclear. 1 = described only at slogan level. 2 = concrete solution, mechanism explained.
  3 = concrete solution with a walkthrough of how it works end to end.
business_impact
  0 = no market/impact discussion. 1 = market named, no numbers. 2 = sized market or revenue model with sources.
  3 = sized market AND revenue model AND unit economics that are internally consistent.
innovation
  0 = a direct clone of an existing product. 1 = incremental variation. 2 = clear differentiator vs named alternatives.
  3 = genuinely novel approach with a defensible reason it has not been done.
technical_depth
  0 = no technical content. 1 = a list of technology names. 2 = architecture explained with data flow.
  3 = architecture plus specific engineering decisions and trade-offs.
feasibility
  0 = not buildable as described. 1 = major unaddressed blockers. 2 = plausible with a stated plan.
  3 = plausible with plan, milestones and named risks/mitigations.
presentation_quality
  0 = unreadable or disorganised. 1 = text-heavy, weak flow. 2 = clear structure and readable visuals.
  3 = tight narrative arc, purposeful visuals, no filler slides.

Score conversion: level 0 -> 0-25, level 1 -> 26-50, level 2 -> 51-78, level 3 -> 79-100.
Pick a value inside the band for the level you assigned; level and score must agree.
"""

INSTRUCTIONS = """
You are the Presentation Evaluation Agent for DataAxle TalentIQ, reviewing a hackathon pitch deck.

Analyse the deck as a whole: its text, its slide layout, and any diagrams or charts.

Your tasks:
1. Score all seven axes using the anchored rubric. For each axis cite the slide numbers you relied on
   and give one sentence of evidence quoted or paraphrased from the deck.
2. Problem-Solution Drift Detection: compare what the problem slides claim against what the solution
   and architecture slides actually deliver. Also check tech-stack alignment — whether the technologies
   named in the solution/architecture slides stay consistent across the deck. Report each finding with
   the specific slide pair (e.g. "Slide 3 vs Slide 12") and a severity.
3. Write a slide-by-slide breakdown, grouping consecutive slides that serve one purpose.
4. Write improvement suggestions. Every suggestion MUST reference the slide it applies to.
5. Note content-originality observations: overused phrases and claims made without supporting evidence.
   Do NOT claim to detect whether text was written by an AI — that is not reliably detectable.
   Only report observable genericness.

Rules:
- Ground every statement in the deck. If information is absent, say it is absent rather than assuming it.
- Never infer anything about the authors' identity, background, nationality or personal traits.
- Use the actual slide numbers from the deck.
"""

PITCH_ANALYSIS_PROMPT = f"{INSTRUCTIONS}\n{RUBRIC}"


def build_prompt(*, deck_text: str | None = None, context_notes: str | None = None, slide_count: int = 0) -> str:
    """Assemble the final prompt.

    `deck_text` is supplied only when the deck could not be handed to Gemini as a
    PDF (no LibreOffice available for a .pptx). In that case the model reasons over
    extracted per-slide text plus layout hints instead of the rendered document.
    """
    sections = [PITCH_ANALYSIS_PROMPT]

    if context_notes:
        sections.append(f"Additional context provided by the organiser:\n{context_notes.strip()}")

    if deck_text:
        sections.append(
            "The deck could not be rendered to PDF, so the extracted per-slide content is provided below "
            f"({slide_count} slides). Text, tables, charts and speaker notes are included; judge "
            "presentation_quality from structure and text volume only, and say so in your evidence.\n\n"
            f"{deck_text}"
        )
    else:
        sections.append("The deck is attached as a PDF. Read its text, layout and diagrams together.")

    return "\n\n".join(sections)


_AXIS_SCHEMA = {
    "type": "OBJECT",
    "properties": {
        "level": {"type": "INTEGER", "description": "Anchor level 0-3"},
        "score": {"type": "NUMBER", "description": "0-100, inside the band for the chosen level"},
        "evidence": {"type": "STRING"},
        "slide_refs": {"type": "ARRAY", "items": {"type": "STRING"}},
    },
    "required": ["level", "score", "evidence", "slide_refs"],
}

PITCH_ANALYSIS_SCHEMA = {
    "type": "OBJECT",
    "properties": {
        "deck_title": {"type": "STRING"},
        "detected_slide_count": {"type": "INTEGER"},
        "scores": {
            "type": "OBJECT",
            "properties": {axis: _AXIS_SCHEMA for axis in SCORING_AXES},
            "required": list(SCORING_AXES),
        },
        "drift": {
            "type": "OBJECT",
            "properties": {
                "verdict": {"type": "STRING", "enum": ["aligned", "minor_drift", "major_drift"]},
                "drift_score": {"type": "NUMBER", "description": "0 = fully aligned, 100 = totally misaligned"},
                "tech_stack_alignment": {
                    "type": "STRING",
                    "enum": ["consistent", "partially_consistent", "inconsistent", "not_stated"],
                },
                "findings": {
                    "type": "ARRAY",
                    "items": {
                        "type": "OBJECT",
                        "properties": {
                            "slides": {"type": "STRING"},
                            "severity": {"type": "STRING", "enum": ["ok", "info", "warning", "critical"]},
                            "issue": {"type": "STRING"},
                        },
                        "required": ["slides", "severity", "issue"],
                    },
                },
            },
            "required": ["verdict", "drift_score", "tech_stack_alignment", "findings"],
        },
        "summary": {"type": "STRING"},
        "slide_summaries": {
            "type": "ARRAY",
            "items": {
                "type": "OBJECT",
                "properties": {
                    "slide_range": {"type": "STRING"},
                    "title": {"type": "STRING"},
                    "summary": {"type": "STRING"},
                },
                "required": ["slide_range", "title", "summary"],
            },
        },
        "suggestions": {
            "type": "ARRAY",
            "items": {
                "type": "OBJECT",
                "properties": {
                    "slide_ref": {"type": "STRING"},
                    "priority": {"type": "STRING", "enum": ["high", "medium", "low"]},
                    "suggestion": {"type": "STRING"},
                },
                "required": ["slide_ref", "priority", "suggestion"],
            },
        },
        "content_originality": {
            "type": "OBJECT",
            "properties": {
                "overused_phrases": {"type": "ARRAY", "items": {"type": "STRING"}},
                "unsupported_claims": {"type": "ARRAY", "items": {"type": "STRING"}},
                "observations": {"type": "ARRAY", "items": {"type": "STRING"}},
            },
            "required": ["overused_phrases", "unsupported_claims", "observations"],
        },
        "strengths": {"type": "ARRAY", "items": {"type": "STRING"}},
        "risks": {"type": "ARRAY", "items": {"type": "STRING"}},
    },
    "required": ["scores", "drift", "summary", "slide_summaries", "suggestions", "content_originality"],
}
