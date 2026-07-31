"""
Profile Orchestration Service — ties together resume pipeline, fusion, and database.

Flow:
  1. Parse document → per-source structured data
  2. Save raw source to profile_sources table
  3. Collect all sources → fuse via Groq → Master Identity
  4. Save/update profiles table
  5. Return clean, display-ready response
"""
import os
import json
import uuid
from datetime import datetime, timezone
from typing import Optional
from dotenv import load_dotenv

load_dotenv()

from services.resume_pipeline import process_resume, analyze_image
from services.groq_service import fuse_profile
from services.supabase_service import (
    supabase,
    create_or_update_profile,
    save_source,
    get_profile,
    get_sources,
)

# Generate a deterministic user_id when no auth is configured
def _ensure_user() -> str:
    """Return a stable user_id even without Supabase Auth."""
    return os.getenv("SUPABASE_USER_ID", "demo-user-01")


def _source_type_from_file(filename: str, explicit_type: str = "") -> str:
    """Infer source type from filename."""
    if explicit_type:
        return explicit_type
    name = filename.lower()
    if "linkedin" in name:
        return "linkedin"
    if any(x in name for x in ["cert", "certificate", "aws", "azure", "google"]):
        return "certificate"
    if any(x in name for x in ["github", "contribution"]):
        return "github"
    return "resume"


def _enrich_parsed_for_display(parsed: dict, source_type: str, filename: str) -> dict:
    """Add display metadata to parsed data so the frontend can render per-source cards."""
    now = datetime.now(timezone.utc).isoformat()

    # Pull the display-friendly fields
    display = {
        "source_type": source_type,
        "file_name": filename,
        "uploaded_at": now,
    }

    if source_type == "resume":
        display["headline"] = parsed.get("current_role") or parsed.get("name") or "Resume"
        display["skills_found"] = len(parsed.get("skills") or [])
        display["experience_years"] = parsed.get("years_of_experience", 0)
        display["education_count"] = len(parsed.get("education") or [])
        display["projects_found"] = len(parsed.get("projects") or [])
        display["parse_method"] = parsed.get("_parse_method", "ai")
        display["provider"] = parsed.get("provider", "")
        display["ai_used"] = parsed.get("ai_used", False)

    elif source_type == "linkedin":
        display["headline"] = parsed.get("current_role") or parsed.get("name") or "LinkedIn Export"
        display["skills_found"] = len(parsed.get("skills") or [])
        display["parse_method"] = parsed.get("_parse_method", "ai")

    elif source_type == "github":
        display["headline"] = f"@{parsed.get('login', parsed.get('github_username', 'unknown'))}"
        display["repos"] = parsed.get("public_repos", 0)
        display["followers"] = parsed.get("followers", 0)
        display["avatar_url"] = parsed.get("avatar_url", "")
        display["bio"] = parsed.get("bio", "")

    elif source_type == "certificate":
        display["headline"] = parsed.get("professional_assessment") or parsed.get("image_type") or "Certificate"
        display["image_type"] = parsed.get("image_type", "certificate")
        display["parse_method"] = parsed.get("_method", "gemini-vision")

    merged = {**parsed, "_display": display}
    # Remove internal pipeline keys from display
    for key in list(merged.keys()):
        if key.startswith("_"):
            # Keep _display, remove others
            if key != "_display":
                merged.pop(key)
    return merged


def ingest_document(file_path: str, filename: str, user_id: str = None, source_type: str = "") -> dict:
    """
    Step 1: Parse a document, save to DB, return display-ready result.
    Works even when Supabase is not configured (falls back to in-memory).
    """
    uid = user_id or _ensure_user()
    stype = _source_type_from_file(filename, source_type)

    # Parse based on type
    if stype in ("certificate",):
        parsed = analyze_image(file_path)
        # Flatten parsed_data if present
        if parsed.get("parsed_data"):
            parsed = {**parsed, **parsed["parsed_data"]}
    else:
        result = process_resume(file_path, filename)
        if not result.get("success"):
            return {"success": False, "error": result.get("error", "Parse failed")}
        parsed = result.get("profile", result)

    # Enrich with display metadata
    enriched = _enrich_parsed_for_display(parsed, stype, filename)

    # Try saving to Supabase
    source_id = None
    profile_id = None
    try:
        # Get or create profile
        profile = get_profile(uid)
        if not profile or not profile.get("id"):
            # Supabase might not have auth.users — use our own user_id
            # Try direct insert without auth.users FK
            try:
                profile_result = supabase.table("profiles").upsert({
                    "user_id": uid,
                    "profile_data": {},
                    "completeness_pct": 0,
                    "sources_connected": 0,
                    "updated_at": "now()"
                }, on_conflict="user_id").execute()
                profile = profile_result.data[0] if profile_result.data else None
            except Exception:
                profile = {"id": str(uuid.uuid4())}
        else:
            profile = profile

        pid = profile.get("id", str(uuid.uuid4()))
        profile_id = pid

        # Extract skills as list
        skills_list = enriched.get("skills") or []
        if isinstance(skills_list, list):
            skill_names = [s if isinstance(s, str) else s.get("name", str(s)) for s in skills_list]
        else:
            skill_names = []

        saved = save_source(
            profile_id=pid,
            source_type=stype,
            raw_data=enriched,
            skills=skill_names[:30],  # Cap at 30
        )
        source_id = saved.get("id") if saved else None
        enriched["_saved"] = True
        enriched["_source_id"] = source_id
        enriched["_profile_id"] = profile_id
    except Exception as e:
        print(f"[Profile] DB save skipped: {e}")
        enriched["_saved"] = False

    return {
        "success": True,
        "source_type": stype,
        "source_id": source_id,
        "profile_id": profile_id,
        "data": enriched,
    }


def resolve_and_save(user_id: str = None) -> dict:
    """
    Step 2: Collect all sources from DB, fuse them, save master profile, return display-ready result.
    """
    uid = user_id or _ensure_user()

    # Collect all sources from DB
    sources_from_db = []
    profile_id = None
    try:
        profile = get_profile(uid)
        if profile and profile.get("id"):
            profile_id = profile["id"]
            db_sources = get_sources(profile_id)
            for src in db_sources:
                sources_from_db.append({
                    "type": src.get("source_type", "unknown"),
                    "name": src.get("raw_data", {}).get("_display", {}).get("file_name", ""),
                    "status": "ready",
                    "data": src.get("raw_data", {}),
                })
            # Update sources_connected
            supabase.table("profiles").update({"sources_connected": len(sources_from_db)}).eq("id", profile_id).execute()
    except Exception as e:
        print(f"[Profile] DB load failed: {e}")

    if not sources_from_db:
        return {
            "success": False,
            "error": "No sources found. Upload a document first.",
        }

    # Fuse
    result = fuse_profile(sources_from_db)

    # Save master profile
    profile_data = result.get("profile", {})
    completeness = result.get("profile_completeness", 0)
    try:
        create_or_update_profile(uid, profile_data, completeness, len(sources_from_db))
    except Exception as e:
        print(f"[Profile] Master save failed: {e}")

    return {
        "success": True,
        "fused_profile": result,
        "sources_count": len(sources_from_db),
        "profile_id": profile_id,
    }


def load_full_profile(user_id: str = None) -> dict:
    """
    Load everything: master profile + all raw sources + source list.
    Returns display-ready, no extra calls needed.
    """
    uid = user_id or _ensure_user()

    try:
        db_profile = get_profile(uid)
    except Exception as e:
        print(f"[Profile] Load failed: {e}")
        return {"success": False, "error": str(e), "has_db": False}

    if not db_profile:
        return {
            "success": False,
            "error": "No profile found. Upload your first document.",
            "has_db": False,
        }

    profile_id = db_profile.get("id")
    sources = []
    try:
        raw_sources = get_sources(profile_id)
        for src in raw_sources:
            rd = src.get("raw_data", {})
            sources.append({
                "id": src.get("id"),
                "type": src.get("source_type", "unknown"),
                "name": rd.get("_display", {}).get("file_name", ""),
                "display": rd.get("_display", {}),
                "uploaded_at": src.get("uploaded_at", ""),
            })
    except Exception:
        sources = []

    return {
        "success": True,
        "has_db": True,
        "profile_id": profile_id,
        "master_profile": db_profile.get("profile_data", {}),
        "completeness": db_profile.get("completeness_pct", 0),
        "sources_connected": db_profile.get("sources_connected", len(sources)),
        "updated_at": str(db_profile.get("updated_at", "")),
        "sources": sources,
    }
