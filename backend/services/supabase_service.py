"""Supabase database service — CRUD operations for profiles, sources, and scores."""
import os
import json
import hashlib
from supabase import create_client, Client
from dotenv import load_dotenv

load_dotenv()

supabase: Client = create_client(
    os.getenv("SUPABASE_URL"),
    os.getenv("SUPABASE_ANON_KEY")
)


def compute_sha256_hash(file_path: str) -> str:
    """Compute SHA-256 hash of a file."""
    sha = hashlib.sha256()
    with open(file_path, "rb") as f:
        for chunk in iter(lambda: f.read(8192), b""):
            sha.update(chunk)
    return sha.hexdigest()


def create_or_update_profile(user_id: str, profile_data: dict, completeness: int, sources_count: int) -> dict:
    """Insert or update the master profile for a user."""
    existing = supabase.table("profiles").select("*").eq("user_id", user_id).execute()
    
    payload = {
        "user_id": user_id,
        "profile_data": profile_data,
        "completeness_pct": completeness,
        "sources_connected": sources_count,
        "updated_at": "now()"
    }
    
    if existing.data:
        supabase.table("profiles").update(payload).eq("user_id", user_id).execute()
        return existing.data[0]
    else:
        result = supabase.table("profiles").insert(payload).execute()
        return result.data[0]


def save_source(profile_id: str, source_type: str, raw_data: dict, skills: list[str] = None, file_hash: str = None) -> dict:
    """Save a raw profile source for a profile."""
    payload = {
        "profile_id": profile_id,
        "source_type": source_type,
        "raw_data": raw_data,
        "extracted_skills": skills or [],
        "file_hash": file_hash
    }
    result = supabase.table("profile_sources").insert(payload).execute()
    return result.data[0]


def get_profile(user_id: str) -> dict | None:
    """Fetch the master profile for a user."""
    result = supabase.table("profiles").select("*").eq("user_id", user_id).execute()
    if result.data:
        return result.data[0]
    return None


def get_profile_by_id(profile_id: str) -> dict | None:
    """Fetch a profile by its UUID."""
    result = supabase.table("profiles").select("*").eq("id", profile_id).execute()
    if result.data:
        return result.data[0]
    return None


def get_sources(profile_id: str) -> list[dict]:
    """Get all raw sources for a profile."""
    result = supabase.table("profile_sources").select("*").eq("profile_id", profile_id).order("uploaded_at", desc=True).execute()
    return result.data


def add_fraud_signal(profile_id: str, signal_type: str, severity: str, description: str, source_module: str = "module-01") -> dict:
    """Log a fraud signal for a profile."""
    payload = {
        "profile_id": profile_id,
        "signal_type": signal_type,
        "severity": severity,
        "description": description,
        "source_module": source_module
    }
    result = supabase.table("fraud_signals").insert(payload).execute()
    return result.data[0]


def save_certificate_verification(profile_id: str, issuer: str, title: str, credential_id: str, sha256_hash: str, verified: bool = False) -> dict:
    """Save a certificate verification record."""
    payload = {
        "profile_id": profile_id,
        "issuer": issuer,
        "title": title,
        "credential_id": credential_id,
        "sha256_hash": sha256_hash,
        "verified": verified
    }
    result = supabase.table("certificate_verifications").insert(payload).execute()
    return result.data[0]
