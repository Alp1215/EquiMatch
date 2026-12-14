"""Unit tests for EDU-48 search API and EDU-25 lookup endpoints."""

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from database import Base, get_db
from main import app
from models import Course, EquivalenceDecision, University


@pytest.fixture()
def client():
    engine = create_engine(
        "sqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    TestingSessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False)
    Base.metadata.create_all(bind=engine)

    db = TestingSessionLocal()
    ostim = University(name="OSTIM Technical University", country="Turkey", is_home=True)
    lublin = University(name="Lublin University of Technology", country="Poland", is_home=False)
    braganca = University(name="Polytechnic Institute of Bragança", country="Portugal", is_home=False)
    db.add_all([ostim, lublin, braganca])
    db.flush()

    ostim_db = Course(
        university_id=ostim.id,
        code="SENG 204",
        name="Database Systems",
        department="Software Engineering",
        ects=6.0,
    )
    ostim_ai = Course(
        university_id=ostim.id,
        code="CENG 303",
        name="Artificial Intelligence",
        department="Computer Engineering",
        ects=5.0,
    )
    host_db = Course(
        university_id=lublin.id,
        code="INF-201",
        name="Relational Databases",
        department="Software Engineering",
        ects=6.0,
    )
    host_ml = Course(
        university_id=braganca.id,
        code="ENG-410",
        name="Machine Learning Basics",
        department="Computer Engineering",
        ects=4.0,
    )
    db.add_all([ostim_db, ostim_ai, host_db, host_ml])
    db.flush()

    db.add_all(
        [
            EquivalenceDecision(
                source_course_id=host_db.id,
                target_course_id=ostim_db.id,
                status="approved",
                academic_year="2024-2025",
                note="Good syllabus overlap",
            ),
            EquivalenceDecision(
                source_course_id=host_ml.id,
                target_course_id=ostim_ai.id,
                status="rejected",
                academic_year="2025-2026",
                note="Insufficient ECTS",
            ),
        ]
    )
    db.commit()
    db.close()

    def _override_get_db():
        session = TestingSessionLocal()
        try:
            yield session
        finally:
            session.close()

    app.dependency_overrides[get_db] = _override_get_db
    try:
        yield TestClient(app)
    finally:
        app.dependency_overrides.pop(get_db, None)


def test_search_returns_all_newest_academic_year_first(client):
    res = client.get("/api/equivalences")
    assert res.status_code == 200
    data = res.json()
    assert len(data) == 2
    assert data[0]["academicYear"] == "2025-2026"
    assert data[1]["academicYear"] == "2024-2025"


def test_search_by_q_matches_host_or_ostim_code_and_name(client):
    res = client.get("/api/equivalences", params={"q": "database"})
    assert res.status_code == 200
    data = res.json()
    assert len(data) == 1
    assert data[0]["hostCourseCode"] == "INF-201"

    res_code = client.get("/api/equivalences", params={"q": "CENG 303"})
    assert res_code.status_code == 200
    assert len(res_code.json()) == 1
    assert res_code.json()[0]["hostCourseCode"] == "ENG-410"


def test_search_filters_by_university_department_and_decision(client):
    res = client.get(
        "/api/equivalences",
        params={"department": "Software Engineering", "decision": "approved"},
    )
    assert res.status_code == 200
    data = res.json()
    assert len(data) == 1
    assert data[0]["decision"] == "approved"

    res_empty = client.get("/api/equivalences", params={"decision": "approved", "q": "Machine"})
    assert res_empty.status_code == 200
    assert res_empty.json() == []


def test_lookup_universities_excludes_home(client):
    res = client.get("/api/universities")
    assert res.status_code == 200
    names = [u["name"] for u in res.json()]
    assert "OSTIM Technical University" not in names
    assert "Lublin University of Technology" in names
    assert "Polytechnic Institute of Bragança" in names


def test_lookup_departments_returns_sorted_distinct_list(client):
    res = client.get("/api/departments")
    assert res.status_code == 200
    assert res.json() == ["Computer Engineering", "Software Engineering"]


def test_lookup_ostim_courses_returns_only_home_courses(client):
    res = client.get("/api/courses/ostim")
    assert res.status_code == 200
    codes = [c["code"] for c in res.json()]
    assert codes == ["CENG 303", "SENG 204"]
    assert all({"id", "code", "name", "ects"} <= set(c.keys()) for c in res.json())
def test_search_includes_university_and_ostim_course_ids(client):
    res = client.get("/api/equivalences")
    assert res.status_code == 200
    data = res.json()
    assert len(data) == 2
    for item in data:
        assert isinstance(item["universityId"], int)
        assert isinstance(item["ostimCourseId"], int)
        assert isinstance(item["ostimCourse"]["id"], int)
        assert item["ostimCourseId"] == item["ostimCourse"]["id"]

@pytest.fixture()
def client_with_unknown_host(client):
    """Adds a partner course with department "Unknown" (as in the demo data)."""
    db = next(app.dependency_overrides[get_db]())
    lublin = db.query(University).filter_by(name="Lublin University of Technology").one()
    ostim_db = db.query(Course).filter_by(code="SENG 204").one()
    host_unknown = Course(
        university_id=lublin.id,
        code="INF-999",
        name="Data Mining",
        department="Unknown",
        ects=5.0,
    )
    db.add(host_unknown)
    db.flush()
    db.add(
        EquivalenceDecision(
            source_course_id=host_unknown.id,
            target_course_id=ostim_db.id,
            status="approved",
            academic_year="2023-2024",
        )
    )
    db.commit()
    db.close()
    return client


def test_department_filter_does_not_match_every_record(client):
    # EDU-14 UAT: "Software Engineering" used to return all records.
    res = client.get("/api/equivalences", params={"department": "Software Engineering"})
    assert res.status_code == 200
    assert [r["hostCourseCode"] for r in res.json()] == ["INF-201"]

    res_ce = client.get("/api/equivalences", params={"department": "Computer Engineering"})
    assert [r["hostCourseCode"] for r in res_ce.json()] == ["ENG-410"]


def test_unknown_host_department_falls_back_to_ostim_department(client_with_unknown_host):
    client = client_with_unknown_host
    all_rows = client.get("/api/equivalences").json()
    row = next(r for r in all_rows if r["hostCourseCode"] == "INF-999")
    assert row["department"] == "Software Engineering"

    se = client.get("/api/equivalences", params={"department": "Software Engineering"}).json()
    assert sorted(r["hostCourseCode"] for r in se) == ["INF-201", "INF-999"]

    ce = client.get("/api/equivalences", params={"department": "Computer Engineering"}).json()
    assert [r["hostCourseCode"] for r in ce] == ["ENG-410"]


def test_lookup_departments_hides_unknown(client_with_unknown_host):
    res = client_with_unknown_host.get("/api/departments")
    assert res.json() == ["Computer Engineering", "Software Engineering"]
