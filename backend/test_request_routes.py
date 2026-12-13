"""EDU-27 / EDU-71 / EDU-73 tests – temporary in-memory SQLite, no Render DB needed.
Run from backend/:  pytest test_request_routes.py
"""
from datetime import datetime, timedelta, timezone

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from database import Base, get_db
from models import Course, EquivalenceDecision, EquivalenceRequest, RequestPair, University
from request_routes import router

engine = create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)
TestingSession = sessionmaker(bind=engine)

app = FastAPI()
app.include_router(router)

COORD = {"X-User-Role": "coordinator"}
T0 = datetime(2026, 12, 10, 9, 0, tzinfo=timezone.utc)


def override_get_db():
    db = TestingSession()
    try:
        yield db
    finally:
        db.close()


@pytest.fixture()
def client():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    db = TestingSession()
    db.add_all([
        University(id=1, name="OSTIM Technical University", country="Turkey", is_home=True),
        University(id=2, name="Lublin University of Technology", country="Poland", is_home=False),
        Course(id=1, university_id=1, code="SENG 202", name="Introduction to Database Systems",
               department="Software Engineering", ects=6, description="SQL"),
        Course(id=2, university_id=1, code="SENG 320", name="Software Project Management",
               department="Software Engineering", ects=7, description="Scrum"),
        Course(id=30, university_id=2, code="DB-1", name="Databases fundamentals",
               department="Computer Science", ects=5, description="SQL"),
        Course(id=31, university_id=2, code="PM-1", name="Project Management",
               department="Computer Science", ects=5, description="Scrum"),
        EquivalenceDecision(id=1, source_course_id=30, target_course_id=1, status="approved",
                            academic_year="2025-2026"),
        # newer request first in id order, but older by date -> must be listed second
        EquivalenceRequest(id=1, requested_by="Mehmet Demir|220204032", status="submitted",
                           academic_year="2026-2027", created_at=T0 + timedelta(days=1)),
        EquivalenceRequest(id=2, requested_by="Ayşe Yılmaz|230201011", status="submitted",
                           academic_year="2026-2027", created_at=T0),
        EquivalenceRequest(id=3, requested_by="Draft Student|1", status="draft",
                           academic_year="2026-2027", created_at=T0),
        RequestPair(id=10, request_id=2, source_course_id=30, target_course_id=1, ai_similarity=0.34,
                    source="archive", archive_decision="approved"),  # set by the student side (EDU-68)
        RequestPair(id=11, request_id=2, source_course_id=31, target_course_id=2),
        RequestPair(id=12, request_id=1, source_course_id=30, target_course_id=1),
    ])
    db.commit()
    db.close()
    app.dependency_overrides[get_db] = override_get_db
    yield TestClient(app)
    app.dependency_overrides.clear()


def test_pending_list_oldest_first_and_only_submitted(client):
    res = client.get("/api/requests?status=submitted", headers=COORD)
    assert res.status_code == 200
    body = res.json()
    assert [r["id"] for r in body] == [2, 1]          # oldest first, draft excluded
    assert body[0]["studentName"] == "Ayşe Yılmaz"
    assert body[0]["studentNo"] == "230201011"
    assert body[0]["pairCount"] == 2
    assert {i["university"] for i in body[0]["items"]} == {"Lublin University of Technology"}


def test_request_detail_items(client):
    body = client.get("/api/requests/2", headers=COORD).json()
    first = body["items"][0]
    assert first["hostCourseName"] == "Databases fundamentals"
    assert first["ostimCourseId"] == 1
    assert first["source"] == "archive" and first["archiveDecision"] == "approved"
    assert first["aiSimilarity"] == 0.34
    assert first["decision"] is None
    assert body["items"][1]["source"] == "manual"


def test_student_cannot_use_coordinator_endpoints(client):
    assert client.get("/api/requests", headers={"X-User-Role": "student"}).status_code == 403
    assert client.get("/api/requests").status_code == 401


def test_partial_decision_and_archive(client):
    res = client.post("/api/requests/2/decision", headers=COORD, json={
        "items": [
            {"id": 10, "decision": "approved"},
            {"id": 11, "decision": "rejected"},
        ],
        "comment": "ECTS gap is too large for PM-1.",
    })
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "decided"
    assert body["result"] == "partially_approved"
    assert body["coordinatorComment"] == "ECTS gap is too large for PM-1."
    assert [i["decision"] for i in body["items"]] == ["approved", "rejected"]

    db = TestingSession()
    archived = db.query(EquivalenceDecision).filter(EquivalenceDecision.requested_by == "Ayşe Yılmaz|230201011").all()
    assert {(a.source_course_id, a.target_course_id, a.status) for a in archived} == {
        (30, 1, "approved"), (31, 2, "rejected")}
    assert all(a.academic_year == "2026-2027" for a in archived)
    notes = {a.status: a.note for a in archived}
    assert notes == {"approved": None, "rejected": "ECTS gap is too large for PM-1."}
    db.close()

    # decided request leaves the pending list and cannot be decided twice
    assert [r["id"] for r in client.get("/api/requests", headers=COORD).json()] == [1]
    again = client.post("/api/requests/2/decision", headers=COORD,
                        json={"items": [{"id": 10, "decision": "approved"}, {"id": 11, "decision": "approved"}]})
    assert again.status_code == 409


def test_all_approved_and_all_rejected(client):
    ok = client.post("/api/requests/1/decision", headers=COORD,
                     json={"items": [{"id": 12, "decision": "approved"}]})
    assert ok.json()["result"] == "approved"
    no = client.post("/api/requests/2/decision", headers=COORD, json={"items": [
        {"id": 10, "decision": "rejected"}, {"id": 11, "decision": "rejected"}]})
    assert no.json()["result"] == "rejected"


def test_every_pair_must_be_decided(client):
    res = client.post("/api/requests/2/decision", headers=COORD,
                      json={"items": [{"id": 10, "decision": "approved"}]})
    assert res.status_code == 422


def test_pair_from_another_request_is_rejected(client):
    res = client.post("/api/requests/2/decision", headers=COORD, json={"items": [
        {"id": 10, "decision": "approved"}, {"id": 11, "decision": "approved"}, {"id": 12, "decision": "approved"}]})
    assert res.status_code == 422


def test_draft_cannot_be_decided_and_unknown_is_404(client):
    assert client.post("/api/requests/3/decision", headers=COORD, json={"items": []}).status_code == 409
    assert client.get("/api/requests/999", headers=COORD).status_code == 404
