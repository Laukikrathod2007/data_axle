"""Presentation Evaluation Agent (Module 9).

Owns the Gemini call for pitch-deck reasoning and validates the model's output
before anything else in the system is allowed to consume it.
"""

from __future__ import annotations

from dataclasses import dataclass

from pydantic import ValidationError

from app.agents.base import Agent
from app.core.errors import ApiError
from app.prompts import pitch_prompts
from app.schemas.pitch import PitchAIAnalysis
from app.services import gemini_client


@dataclass
class DeckEvaluationInput:
    pdf_bytes: bytes | None
    deck_text: str | None
    slide_count: int
    context_notes: str | None = None


@dataclass
class DeckEvaluationOutput:
    analysis: PitchAIAnalysis
    model_used: str
    mode: str  # 'native_pdf' | 'extracted_text'


class PresentationEvaluationAgent(Agent[DeckEvaluationInput, DeckEvaluationOutput]):
    name = "presentation_evaluation_agent"

    def run(self, payload: DeckEvaluationInput) -> DeckEvaluationOutput:
        use_pdf = payload.pdf_bytes is not None
        prompt = pitch_prompts.build_prompt(
            deck_text=None if use_pdf else payload.deck_text,
            context_notes=payload.context_notes,
            slide_count=payload.slide_count,
        )

        result = gemini_client.generate_json(
            prompt=prompt,
            response_schema=pitch_prompts.PITCH_ANALYSIS_SCHEMA,
            pdf_bytes=payload.pdf_bytes,
            temperature=0.2,
        )

        try:
            analysis = PitchAIAnalysis.model_validate(result.data)
        except ValidationError as exc:
            raise ApiError(
                "Gemini returned an analysis that failed schema validation.",
                code="ai_response_invalid",
                status_code=502,
                details={"errors": exc.errors()[:5]},
            ) from exc

        return DeckEvaluationOutput(
            analysis=analysis,
            model_used=result.model,
            mode="native_pdf" if use_pdf else "extracted_text",
        )


agent = PresentationEvaluationAgent()
