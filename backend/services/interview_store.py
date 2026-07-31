"""Interview persistence — Supabase when configured, in-memory fallback otherwise."""
import os
from datetime import datetime, timezone

from dotenv import load_dotenv

load_dotenv()

_memory: dict[str, dict] = {}
_supabase = None


def _get_supabase():
    global _supabase
    if _supabase is not None:
        return _supabase
    url = os.getenv("SUPABASE_URL", "")
    key = os.getenv("SUPABASE_ANON_KEY") or os.getenv("SUPABASE_SERVICE_KEY", "")
    if not url or not key:
        return None
    try:
        from supabase import create_client
        _supabase = create_client(url, key)
        print("[TruGen] Supabase connected for interviews")
        return _supabase
    except Exception as e:
        print(f"[TruGen] Supabase unavailable: {e}")
        return None


def save_interview(
    interview_id: str,
    candidate_id: str,
    job_id: str | None,
    transcript: list,
    behavioral_signals: dict,
    report: dict,
    job_role: str,
) -> dict:
    row = {
        "id": interview_id,
        "candidate_id": candidate_id or "demo-user",
        "job_id": job_id,
        "job_role": job_role,
        "transcript_json": transcript,
        "behavioral_signals_json": behavioral_signals,
        "report_json": report,
        "conducted_at": datetime.now(timezone.utc).isoformat(),
    }

    sb = _get_supabase()
    if sb:
        try:
            sb.table("interviews").upsert({
                "id": interview_id,
                "candidate_id": row["candidate_id"],
                "job_id": job_id,
                "transcript_json": transcript,
                "behavioral_signals_json": behavioral_signals,
                "report_json": report,
                "conducted_at": row["conducted_at"],
            }).execute()
            row["storage"] = "supabase"
            return row
        except Exception as e:
            print(f"[TruGen] Supabase save failed: {e}")

    _memory[interview_id] = row
    row["storage"] = "memory"
    return row


def get_interview(interview_id: str) -> dict | None:
    sb = _get_supabase()
    if sb:
        try:
            r = sb.table("interviews").select("*").eq("id", interview_id).execute()
            if r.data:
                return r.data[0]
        except Exception:
            pass
    return _memory.get(interview_id)
