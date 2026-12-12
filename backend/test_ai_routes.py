"""
EDU-63: tests for POST /api/ai/suggestions.

Uses a temporary in-memory SQLite database instead of PostgreSQL,
so the tests run without the Render database.
Run from the backend/ folder:  pytest test_ai_routes.py
"""
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from database import get_db
from main import app

engine = create_engine(
    "sqlite://",
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestingSession = sessionmaker(bind=engine)


def override_get_db():
    db = TestingSession()
    try:
        yield db
    finally:
        db.close()


@pytest.fixture()
def client():
    with engine.begin() as conn:
        conn.execute(text("DROP TABLE IF EXISTS courses"))
        conn.execute(text("DROP TABLE IF EXISTS universities"))
        conn.execute(text(
            "CREATE TABLE universities (id INTEGER PRIMARY KEY, name TEXT, country TEXT, is_home BOOLEAN)"
        ))
        conn.execute(text(
            "CREATE TABLE courses (id INTEGER PRIMARY KEY, university_id INTEGER, code TEXT, name TEXT, "
            "department TEXT, ects REAL, description TEXT, learning_outcomes TEXT)"
        ))
        conn.execute(text(
            "INSERT INTO universities VALUES (1, 'OSTIM Technical University', 'Turkey', 1), "
            "(2, 'Partner University', 'Poland', 0)"
        ))
        conn.execute(text(
            "INSERT INTO courses VALUES "
            "(1, 1, 'SENG 301', 'Software Testing', 'SENG', 5, "
            "'Unit testing, test automation, test case design and software quality assurance', NULL), "
            "(2, 1, 'SENG 202', 'Database Management Systems', 'SENG', 6, "
            "'Relational databases, SQL queries, normalization and transaction management', NULL), "
            "(3, 1, 'MATH 101', 'Calculus I', 'MATH', 6, "
            "'Limits, derivatives, integrals and their applications in engineering', NULL), "
            "(4, 2, 'P-100', 'Partner Testing Course', 'CS', 5, "
            "'Unit testing, test automation, test case design and software quality assurance', NULL)"
        ))
    app.dependency_overrides[get_db] = override_get_db
    yield TestClient(app)
    app.dependency_overrides.clear()


def test_returns_top_ostim_courses(client):
    response = client.post("/api/ai/suggestions", json={
        "hostCourseName": "Software Quality Assurance",
        "description": "Test automation, unit testing and test case design for software quality",
    })
    assert response.status_code == 200
    body = response.json()
    assert body["enoughInfo"] is True
    assert 1 <= len(body["suggestions"]) <= 3
    first = body["suggestions"][0]
    assert first["ostimCourse"]["code"] == "SENG 301"
    assert set(first["ostimCourse"]) == {"id", "code", "name", "ects", "description"}
    assert first["ostimCourse"]["description"]
    # Partner-university courses must never be suggested
    codes = [s["ostimCourse"]["code"] for s in body["suggestions"]]
    assert "P-100" not in codes


def test_short_description_returns_not_enough_info(client):
    response = client.post("/api/ai/suggestions", json={
        "hostCourseName": "Databases",
        "description": "SQL",
    })
    assert response.status_code == 200
    body = response.json()
    assert body["enoughInfo"] is False
    assert body["suggestions"] == []


def test_missing_name_returns_422(client):
    response = client.post("/api/ai/suggestions", json={"description": "Some text"})
    assert response.status_code == 422
