"""Unit tests for EDU-45 role-based access control."""

from fastapi import Depends, FastAPI
from fastapi.testclient import TestClient

from auth import get_current_role, require_coordinator, require_role, require_student


def _create_test_app() -> FastAPI:
    app = FastAPI()

    @app.get("/any-role")
    def any_role(role: str = Depends(get_current_role)):
        return {"role": role}

    @app.get("/coordinator-only")
    def coordinator_only(role: str = Depends(require_coordinator)):
        return {"role": role}

    @app.get("/student-only")
    def student_only(role: str = Depends(require_student)):
        return {"role": role}

    @app.get("/both-roles")
    def both_roles(role: str = Depends(require_role("student", "coordinator"))):
        return {"role": role}

    return app


client = TestClient(_create_test_app())


def test_missing_role_header_returns_401():
    res = client.get("/coordinator-only")
    assert res.status_code == 401


def test_empty_role_header_returns_401():
    res = client.get("/coordinator-only", headers={"X-User-Role": "   "})
    assert res.status_code == 401


def test_invalid_role_returns_403():
    res = client.get("/any-role", headers={"X-User-Role": "admin"})
    assert res.status_code == 403


def test_coordinator_can_access_coordinator_route():
    res = client.get("/coordinator-only", headers={"X-User-Role": "coordinator"})
    assert res.status_code == 200
    assert res.json() == {"role": "coordinator"}


def test_student_blocked_from_coordinator_route():
    res = client.get("/coordinator-only", headers={"X-User-Role": "student"})
    assert res.status_code == 403


def test_student_can_access_student_route():
    res = client.get("/student-only", headers={"X-User-Role": "student"})
    assert res.status_code == 200
    assert res.json() == {"role": "student"}


def test_coordinator_blocked_from_student_route():
    res = client.get("/student-only", headers={"X-User-Role": "coordinator"})
    assert res.status_code == 403


def test_role_header_is_case_insensitive_and_trimmed():
    res = client.get("/coordinator-only", headers={"X-User-Role": "  Coordinator  "})
    assert res.status_code == 200
    assert res.json() == {"role": "coordinator"}


def test_both_roles_route_allows_student_and_coordinator():
    assert client.get("/both-roles", headers={"X-User-Role": "student"}).status_code == 200
    assert client.get("/both-roles", headers={"X-User-Role": "coordinator"}).status_code == 200