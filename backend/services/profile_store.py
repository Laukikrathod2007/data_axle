"""
Profile store — Supabase postgres persistence for Data Axle Master Talent Identity.
Provides fallback to in-memory dictionary if Supabase is unavailable.
"""
import os
import uuid
from datetime import datetime, timezone
from dotenv import load_dotenv

load_dotenv()

_memory_profiles: dict[str, dict] = {}
_supabase_client = None

def _get_supabase():
    global _supabase_client
    if _supabase_client is not None:
        return _supabase_client
    url = os.getenv("SUPABASE_URL", "")
    key = os.getenv("SUPABASE_ANON_KEY") or os.getenv("SUPABASE_SERVICE_KEY", "")
    if not url or not key:
        return None
    try:
        from supabase import create_client
        _supabase_client = create_client(url, key)
        print("[ProfileStore] Connected to Supabase Postgres")
        return _supabase_client
    except Exception as e:
        print(f"[ProfileStore] Supabase connection failed: {e}")
        return None

def save_master_profile(profile_id: str | None, fused_profile: dict, user_id: str | None = None) -> dict:
    """Save or update master talent profile in Supabase / memory."""
    pid = profile_id or str(uuid.uuid4())
    completeness = fused_profile.get("profile_completeness", 0)
    sources_count = fused_profile.get("sources_fused", 0)
    
    # Calculate basic authenticity score from verified fields
    skills = fused_profile.get("skills", [])
    verified_skills = sum(1 for s in skills if isinstance(s, dict) and s.get("confidence") == "verified")
    total_skills = len(skills) or 1
    authenticity_score = round((verified_skills / total_skills) * 100, 1)

    record = {
        "id": pid,
        "profile_data": fused_profile,
        "authenticity_score": authenticity_score,
        "completeness_pct": completeness,
        "sources_connected": sources_count,
        "updated_at": datetime.now(timezone.utc).isoformat(),
    }

    sb = _get_supabase()
    if sb:
        try:
            sb.table("profiles").upsert(record).execute()
            record["storage"] = "supabase"
            print(f"[ProfileStore] Saved profile {pid} to Supabase")
            return record
        except Exception as e:
            print(f"[ProfileStore] Supabase upsert error: {e}")

    _memory_profiles[pid] = record
    record["storage"] = "memory"
    print(f"[ProfileStore] Saved profile {pid} to memory")
    return record

def save_profile_source(profile_id: str, source_type: str, raw_data: dict, extracted_skills: list[str], file_hash: str | None = None) -> dict:
    """Save raw profile source for attribution & debugging."""
    source_id = str(uuid.uuid4())
    record = {
        "id": source_id,
        "profile_id": profile_id,
        "source_type": source_type,
        "raw_data": raw_data,
        "extracted_skills": extracted_skills,
        "file_hash": file_hash,
        "uploaded_at": datetime.now(timezone.utc).isoformat()
    }
    
    sb = _get_supabase()
    if sb:
        try:
            sb.table("profile_sources").insert(record).execute()
            record["storage"] = "supabase"
            return record
        except Exception as e:
            print(f"[ProfileStore] Supabase source insert error: {e}")
            
    return record

def get_master_profile(profile_id: str) -> dict | None:
    """Fetch profile from Supabase or memory."""
    sb = _get_supabase()
    if sb:
        try:
            r = sb.table("profiles").select("*").eq("id", profile_id).execute()
            if r.data:
                return r.data[0]
        except Exception as e:
            print(f"[ProfileStore] Supabase fetch error: {e}")
            
    return _memory_profiles.get(profile_id)
