"""TruGen — two-agent interview: Interviewer (conversational) + Evaluator (rubric-only, no coaching memory).

Fallback chain: Groq key 1 → Groq key 2 → static fallback."""
import json
import os
import time
import uuid
from groq import Groq
from dotenv import load_dotenv

load_dotenv()

GROQ_KEYS = [
    os.getenv("GROQ_API_KEY", ""),
    os.getenv("GROQ_API_KEY_2", ""),
]
GROQ_KEYS = [k for k in GROQ_KEYS if k]

MODEL = "llama-3.3-70b-versatile"

def _get_client(key_index: int = 0) -> Groq:
    """Get Groq client for a specific key index."""
    if key_index < len(GROQ_KEYS):
        return Groq(api_key=GROQ_KEYS[key_index])
    return Groq(api_key=GROQ_KEYS[0]) if GROQ_KEYS else None

def _try_groq_call(messages: list, temperature: float, max_tokens: int) -> str:
    """Try Groq with key 1 → key 2 → raise."""
    last_error = None
    for idx in range(len(GROQ_KEYS)):
        try:
            c = _get_client(idx)
            if not c: continue
            r = c.chat.completions.create(model=MODEL, messages=messages, temperature=temperature, max_tokens=max_tokens)
            print(f"[TruGen] ✅ Groq key #{idx+1} success")
            return r.choices[0].message.content.strip()
        except Exception as e:
            last_error = e
            print(f"[TruGen] Groq key #{idx+1} failed: {str(e)[:80]}")
    raise last_error or Exception("All Groq keys exhausted")

INTERVIEWER_SYS = """You are TruGen Interviewer Agent for TalentForge TalentIQ.
Conduct a professional technical + behavioral interview (5-7 exchanges total).

RULES:
- Ask ONE question at a time. Be concise (2-4 sentences max).
- Personalize using the candidate's GitHub projects and skills when provided.
- Mix: 2 technical, 2 behavioral, 1 communication/clarity probe.
- After the candidate answers, briefly acknowledge (1 sentence) then ask the next question.
- On question 6+, wrap up: thank them and say the interview is complete — do NOT evaluate or score.
- Never claim to detect emotions. Never coach answers mid-rubric.
- Output ONLY your spoken reply text, no JSON."""

EVALUATOR_SYS = """You are TruGen Evaluator Agent — independent scorer with NO memory of helping the candidate.
Score ONLY from the transcript and behavioral signal numbers provided.

"Confidence Score" = answer consistency, directness, and specificity in transcript (NOT emotional state).

OUTPUT ONLY valid JSON:
{
  "confidence_score": 0-100,
  "technical_rating": 0-100,
  "communication_rating": 0-100,
  "overall_score": 0-100,
  "hiring_recommendation": "Strong Hire|Hire|Maybe|No Hire",
  "strengths": ["..."],
  "gaps": ["..."],
  "technical_summary": "...",
  "behavioral_summary": "...",
  "communication_summary": "...",
  "rubric_breakdown": {
    "problem_solving": 0-100,
    "system_design": 0-100,
    "collaboration": 0-100,
    "clarity": 0-100
  }
}"""


def _parse_json(text: str) -> dict:
    t = text.strip()
    if t.startswith("```"):
        t = t.split("\n", 1)[1] if "\n" in t else t[3:]
    if t.endswith("```"):
        t = t[:-3]
    return json.loads(t.strip())


def _build_context(candidate_name: str, job_role: str, github_data: dict | None, skills: list) -> str:
    parts = [f"Candidate: {candidate_name or 'Candidate'}", f"Target role: {job_role or 'Software Engineer'}"]
    if skills:
        parts.append(f"Skills: {', '.join(skills[:12])}")
    if github_data and not github_data.get("error"):
        repos = github_data.get("recent_repos") or []
        if repos:
            repo_lines = [f"- {r.get('name')}: {r.get('description') or 'No description'} ({r.get('language')})" for r in repos[:5]]
            parts.append("GitHub projects:\n" + "\n".join(repo_lines))
        parts.append(f"GitHub: @{github_data.get('username')} | {github_data.get('public_repos', 0)} repos | {github_data.get('total_stars', 0)} stars")
    return "\n".join(parts)


def start_interview(candidate_name: str, job_role: str, github_data: dict | None, skills: list | None) -> dict:
    interview_id = str(uuid.uuid4())
    ctx = _build_context(candidate_name, job_role, github_data, skills or [])

    try:
        opening = _try_groq_call(
            messages=[
                {"role": "system", "content": INTERVIEWER_SYS},
                {"role": "user", "content": f"Start the interview.\n\n{ctx}\n\nGreet the candidate by name if known, then ask your first personalized question."},
            ],
            temperature=0.6, max_tokens=512,
        )
        print(f"[TruGen] Interview {interview_id} started")
    except Exception as e:
        print(f"[TruGen] All Groq keys failed for start: {e}")
        opening = (
            f"Hello{' ' + candidate_name if candidate_name else ''}! I'm TruGen, your AI interviewer today "
            f"for the {job_role or 'Software Engineer'} role. "
            "Let's begin — walk me through a recent project you're proud of and your specific contribution."
        )

    return {"interview_id": interview_id, "opening_message": opening, "context_used": ctx}


def interviewer_reply(transcript: list, candidate_name: str, job_role: str, github_data: dict | None, skills: list | None) -> dict:
    ctx = _build_context(candidate_name, job_role, github_data, skills or [])
    messages = [{"role": "system", "content": INTERVIEWER_SYS + f"\n\nCandidate context:\n{ctx}"}]

    for turn in transcript:
        role = "assistant" if turn.get("role") == "ai" else "user"
        messages.append({"role": role, "content": turn.get("text", "")})

    user_count = sum(1 for t in transcript if t.get("role") == "user")
    complete = user_count >= 5

    if complete:
        return {
            "reply": "Thank you for your thoughtful answers today. The interview is now complete — our evaluator will review your responses.",
            "interview_complete": True,
            "exchange_count": user_count,
        }

    try:
        reply = _try_groq_call(messages=messages, temperature=0.6, max_tokens=512)
        done = "interview is complete" in reply.lower() or user_count >= 4 and "thank you" in reply.lower() and "question" not in reply.lower()
        return {"reply": reply, "interview_complete": done or user_count >= 5, "exchange_count": user_count}
    except Exception as e:
        print(f"[TruGen] All Groq keys failed for reply: {e}")
        fallbacks = [
            "Tell me about a time you disagreed with a teammate on a technical decision — how did you resolve it?",
            "How would you design a system to handle 10x traffic spike with minimal downtime?",
            "Describe how you communicate complex technical ideas to non-technical stakeholders.",
            "What's a bug or production incident you debugged recently? Walk me through your process.",
            "Thank you — that completes our interview. Your responses will be evaluated shortly.",
        ]
        idx = min(user_count, len(fallbacks) - 1)
        return {"reply": fallbacks[idx], "interview_complete": idx >= 4, "exchange_count": user_count}


def evaluate_interview(transcript: list, behavioral_signals: dict, job_role: str, candidate_name: str) -> dict:
    transcript_text = "\n".join(
        f"{'INTERVIEWER' if t.get('role') == 'ai' else 'CANDIDATE'}: {t.get('text', '')}" for t in transcript
    )
    payload = f"""Role: {job_role or 'Software Engineer'}
Candidate: {candidate_name or 'Candidate'}

TRANSCRIPT:
{transcript_text}

BEHAVIORAL SIGNALS (client-side proxies, not emotion inference):
{json.dumps(behavioral_signals, indent=2)}

Score strictly from transcript quality + signal numbers."""

    try:
        raw = _try_groq_call(
            messages=[
                {"role": "system", "content": EVALUATOR_SYS},
                {"role": "user", "content": payload},
            ],
            temperature=0.2, max_tokens=2048,
        )
        report = _parse_json(raw)
        report["evaluated_at"] = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
        report["ai_model"] = MODEL
        report["groq_fallback_used"] = False
        print("[TruGen] Evaluation complete via Groq")
        return report
    except Exception as e:
        print(f"[TruGen] All Groq keys failed for evaluation: {e}")
        wpm = behavioral_signals.get("speech_pace_wpm", 130)
        gaze = behavioral_signals.get("gaze_pct", 75)
        return {
            "confidence_score": min(95, 60 + gaze // 5),
            "technical_rating": 72,
            "communication_rating": min(90, 55 + wpm // 5),
            "overall_score": 74,
            "hiring_recommendation": "Maybe",
            "strengths": ["Completed full interview", "Provided structured answers"],
            "gaps": ["Limited depth on system design", "Could improve answer specificity"],
            "technical_summary": "Demonstrated baseline technical knowledge from transcript.",
            "behavioral_summary": "Showed collaboration awareness in behavioral responses.",
            "communication_summary": f"Speaking pace ~{wpm} WPM; gaze proxy ~{gaze}%.",
            "rubric_breakdown": {"problem_solving": 70, "system_design": 68, "collaboration": 75, "clarity": 72},
            "evaluated_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
            "ai_model": "demo_fallback",
            "groq_fallback_used": True,
            "demo_mode": True,
        }
