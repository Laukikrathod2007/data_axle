import sys
from pathlib import Path
from fastapi.testclient import TestClient

BACKEND_DIR = Path(__file__).resolve().parent.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

import main  # noqa: E402
from services import auth_service  # noqa: E402

client = TestClient(main.app)

AUTHED_USER = {"id": "11111111-1111-1111-1111-111111111111", "email": "authed@example.com"}


def _impersonate_authenticated(monkeypatch):
    monkeypatch.setattr(main, "verify_supabase_token", lambda token: AUTHED_USER if token else None)
    monkeypatch.setattr(auth_service, "supabase_auth_configured", lambda: True)


def test_auth_me_is_anonymous_without_token():
    response = client.get("/api/auth/me")
    assert response.status_code == 200
    data = response.json()
    assert data["authenticated"] is False
    assert data["user"] is None


def test_auth_me_returns_session_identity(monkeypatch):
    _impersonate_authenticated(monkeypatch)
    response = client.get("/api/auth/me", headers={"Authorization": "Bearer valid-token"})
    assert response.status_code == 200
    data = response.json()
    assert data["authenticated"] is True
    assert data["user"]["id"] == AUTHED_USER["id"]
    assert data["user"]["email"] == "authed@example.com"


def test_authenticated_uid_overrides_client_supplied_user_id(tmp_path, monkeypatch):
    from services import local_profile_store as store
    monkeypatch.setattr(store, "DB_PATH", tmp_path / "auth.sqlite3")
    _impersonate_authenticated(monkeypatch)
    headers = {"Authorization": "Bearer valid-token"}

    # Client asks for demo-user-01's applications while presenting a verified session.
    applications = client.get("/api/applications?user_id=demo-user-01", headers=headers).json()["applications"]
    assert applications == []

    store.add_application(AUTHED_USER["id"], "job-9", {"role": "Engineer"})
    applications = client.get("/api/applications?user_id=demo-user-01", headers=headers).json()["applications"]
    assert [app["job_id"] for app in applications] == ["job-9"]

    # Unauthenticated demo requests still see their own scoped data (nothing breaks).
    demo_apps = client.get("/api/applications?user_id=demo-user-01").json()["applications"]
    assert demo_apps == []


def test_verification_results_are_bound_to_session_user(tmp_path, monkeypatch):
    from services import local_profile_store as store
    monkeypatch.setattr(store, "DB_PATH", tmp_path / "verify.sqlite3")
    _impersonate_authenticated(monkeypatch)
    headers = {"Authorization": "Bearer valid-token"}

    store.upsert_verification(
        AUTHED_USER["id"],
        {"kind": "mcq", "skill": "python", "score": 90, "passed": True, "recorded_at": "2026-01-01T00:00:00Z"},
    )
    results = client.get(f"/api/verification/results/demo-user-01", headers=headers).json()["records"]
    assert [record["skill"] for record in results] == ["python"]


def test_require_auth_rejects_anonymous_requests(monkeypatch, tmp_path):
    from services import local_profile_store as store
    monkeypatch.setattr(store, "DB_PATH", tmp_path / "require.sqlite3")
    monkeypatch.setattr(auth_service, "require_auth_enabled", lambda: True)
    monkeypatch.setattr(main, "require_auth_enabled", lambda: True)
    _impersonate_authenticated(monkeypatch)

    blocked = client.get("/api/applications?user_id=demo-user-01")
    assert blocked.status_code == 401

    allowed = client.get("/api/applications?user_id=demo-user-01", headers={"Authorization": "Bearer valid-token"})
    assert allowed.status_code == 200


def test_invalid_token_is_treated_as_anonymous(monkeypatch):
    monkeypatch.setattr(main, "verify_supabase_token", lambda token: None)
    response = client.get("/api/auth/me", headers={"Authorization": "Bearer not-a-real-token"})
    assert response.status_code == 200
    assert response.json()["authenticated"] is False
