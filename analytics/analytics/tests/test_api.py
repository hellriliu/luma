"""Тесты HTTP-слоя: авторизация, роли, валидация. Firebase подменяется заглушками."""
import pytest
from fastapi.testclient import TestClient

from app.auth import CurrentUser, get_current_user
from app.firebase import get_db
from app.main import app

client = TestClient(app)

PROTECTED = [
    ("POST", "/api/profile/rebuild"),
    ("GET", "/api/recommendations"),
    ("POST", "/api/cluster/run"),
    ("GET", "/api/stats/genres"),
    ("GET", "/api/stats/artists"),
    ("GET", "/api/stats/activity"),
    ("GET", "/api/admin/monitoring"),
    ("DELETE", "/api/account"),
]


@pytest.fixture(autouse=True)
def clean_overrides():
    yield
    app.dependency_overrides.clear()


def test_healthz_is_public():
    assert client.get("/healthz").json() == {"status": "ok"}


def test_security_headers():
    response = client.get("/healthz")
    assert "max-age" in response.headers["strict-transport-security"]
    assert response.headers["x-content-type-options"] == "nosniff"


@pytest.mark.parametrize(("method", "path"), PROTECTED)
def test_protected_endpoints_require_token(method, path):
    assert client.request(method, path).status_code == 401


def test_invalid_token_is_401(monkeypatch):
    def boom(_token):
        raise ValueError("bad token")

    monkeypatch.setattr("app.auth.init_firebase", lambda: None)
    monkeypatch.setattr("app.auth.firebase_auth.verify_id_token", boom)
    response = client.get("/api/recommendations", headers={"Authorization": "Bearer abc"})
    assert response.status_code == 401


def _login_as(monkeypatch, profile):
    monkeypatch.setattr("app.auth.init_firebase", lambda: None)
    monkeypatch.setattr("app.auth.firebase_auth.verify_id_token", lambda _t: {"uid": "u1"})
    monkeypatch.setattr("app.auth.get_db", lambda: object())
    monkeypatch.setattr("app.auth.repo.load_user", lambda _db, _uid: profile)


def test_blocked_user_is_403(monkeypatch):
    _login_as(monkeypatch, {"role": "user", "isBlocked": True})
    app.dependency_overrides[get_db] = lambda: object()
    response = client.get("/api/recommendations", headers={"Authorization": "Bearer abc"})
    assert response.status_code == 403


def test_regular_user_cannot_run_clustering(monkeypatch):
    _login_as(monkeypatch, {"role": "user", "isBlocked": False})
    app.dependency_overrides[get_db] = lambda: object()
    response = client.post("/api/cluster/run", headers={"Authorization": "Bearer abc"})
    assert response.status_code == 403


def test_regular_user_cannot_see_monitoring(monkeypatch):
    _login_as(monkeypatch, {"role": "user", "isBlocked": False})
    app.dependency_overrides[get_db] = lambda: object()
    assert client.get("/api/admin/monitoring", headers={"Authorization": "Bearer abc"}).status_code == 403


def test_reversed_period_is_422():
    app.dependency_overrides[get_current_user] = lambda: CurrentUser(uid="u1", role="user")
    app.dependency_overrides[get_db] = lambda: object()
    response = client.get("/api/stats/genres?from=2026-02-01&to=2026-01-01")
    assert response.status_code == 422


def test_unknown_timezone_is_422():
    app.dependency_overrides[get_current_user] = lambda: CurrentUser(uid="u1", role="user")
    app.dependency_overrides[get_db] = lambda: object()
    assert client.get("/api/stats/activity?tz=Mars/Olympus").status_code == 422
