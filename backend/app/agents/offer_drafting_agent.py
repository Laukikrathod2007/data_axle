"""Offer Drafting Agent (Module 11, PRD bonus 21.1).

Drafts a personalised conditional outreach message grounded in the candidate's actual
hackathon result. The draft is always held for recruiter approval — nothing is sent from
here, and the agent is never allowed to state terms (salary, equity, start date) that a
recruiter did not supply.

Uses Gemini rather than Groq: no Groq key is configured, and the Gemini client is already
shared infrastructure. Swap the client if a Groq key is added.
"""

from __future__ import annotations

from dataclasses import dataclass, field

from pydantic import BaseModel, Field, ValidationError

from app.agents.base import Agent
from app.core.errors import ApiError
from app.services import gemini_client


@dataclass
class OfferResult:
    draft: "OfferDraftOutput"
    model_used: str


@dataclass
class OfferInput:
    candidate_name: str
    role_title: str
    company: str
    event_name: str
    team_name: str
    project_title: str
    problem_statement: str = ""
    solution_summary: str = ""
    tech_stack: str = ""
    rank: int | None = None
    project_score: float | None = None
    pitch_highlights: list[str] = field(default_factory=list)
    recruiter_notes: str = ""


class OfferDraftOutput(BaseModel):
    subject: str = Field(min_length=3, max_length=200)
    body: str = Field(min_length=40)
    referenced_facts: list[str] = Field(default_factory=list)


OFFER_SCHEMA = {
    "type": "OBJECT",
    "properties": {
        "subject": {"type": "STRING", "description": "Email subject line, under 80 characters"},
        "body": {"type": "STRING", "description": "The message body, 120-200 words"},
        "referenced_facts": {
            "type": "ARRAY",
            "items": {"type": "STRING"},
            "description": "The specific project facts cited in the body",
        },
    },
    "required": ["subject", "body", "referenced_facts"],
}


class OfferDraftingAgent(Agent[OfferInput, OfferResult]):
    name = "offer_drafting_agent"

    def run(self, payload: OfferInput) -> OfferResult:
        result = gemini_client.generate_json(
            prompt=_build_prompt(payload),
            response_schema=OFFER_SCHEMA,
            temperature=0.4,  # a little warmth; this is outreach copy, not scoring
            # Generous budget on purpose: reasoning tokens on a thinking model count
            # toward this limit, and a tight budget truncates the JSON mid-string.
            # If a model still truncates, the client falls through to the next one.
            max_output_tokens=16384,
        )
        try:
            draft = OfferDraftOutput.model_validate(result.data)
        except ValidationError as exc:
            raise ApiError(
                "The offer draft failed validation.",
                code="offer_draft_invalid",
                status_code=502,
                details={"errors": exc.errors()[:3]},
            ) from exc

        return OfferResult(draft=draft, model_used=result.model)


def _build_prompt(payload: OfferInput) -> str:
    facts = [
        f"Hackathon: {payload.event_name}",
        f"Team: {payload.team_name}",
        f"Project: {payload.project_title}",
    ]
    if payload.rank:
        facts.append(f"Placed #{payload.rank} in the event")
    if payload.project_score is not None:
        facts.append(f"ProjectScore {payload.project_score}/100")
    if payload.problem_statement:
        facts.append(f"Problem they tackled: {payload.problem_statement[:400]}")
    if payload.solution_summary:
        facts.append(f"What they built: {payload.solution_summary[:400]}")
    if payload.tech_stack:
        facts.append(f"Tech stack: {payload.tech_stack}")
    for highlight in payload.pitch_highlights[:3]:
        facts.append(f"Pitch strength: {highlight}")

    fact_block = "\n".join(f"- {fact}" for fact in facts)
    notes = f"\nRecruiter notes to incorporate:\n{payload.recruiter_notes.strip()}\n" if payload.recruiter_notes else ""

    return (
        "You are drafting a short, warm recruiting outreach message for a human recruiter to "
        "review before sending. Write as the recruiter.\n\n"
        f"Candidate: {payload.candidate_name}\n"
        f"Role being offered: {payload.role_title}\n"
        f"Company: {payload.company}\n\n"
        f"Verified facts about their hackathon work:\n{fact_block}\n{notes}\n"
        "Rules — follow all of them:\n"
        "1. Reference at least two SPECIFIC facts from the list. Generic praise is a failure.\n"
        "2. Invent nothing. No facts beyond the list above.\n"
        "3. Do NOT state salary, equity, start date, or any contractual term.\n"
        "4. Frame it as an invitation to a conversation about a conditional opportunity, "
        "not a formal offer of employment.\n"
        "5. 120-200 words. No buzzwords, no exclamation marks, no 'I hope this email finds you well'.\n"
        "6. Close with a clear, low-pressure next step.\n"
        "7. List in referenced_facts exactly which facts you cited.\n"
    )


agent = OfferDraftingAgent()
