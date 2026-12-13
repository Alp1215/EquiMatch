import json
from pathlib import Path
from datetime import datetime
from sqlalchemy import text
from database import SessionLocal, Base, engine
from models import (
    University,
    Course,
    EquivalenceDecision,
    EquivalenceRequest,
    RequestPair,
    User,
)


DATA_DIR = Path(__file__).resolve().parent / "data"


def load_json(filename):
    with open(DATA_DIR / filename, "r", encoding="utf-8") as file:
        return json.load(file)


def seed():
    Base.metadata.create_all(bind=engine)
    universities = load_json("universities.json")
    courses = load_json("courses.json")
    decisions = load_json("equivalence_decisions.json")
    users = load_json("users.json")

    # Validate archive records
    for decision in decisions:
        if decision["status"] not in ("approved", "rejected"):
            raise ValueError("Invalid archive decision status.")

        if decision.get("created_at"):
            decision["created_at"] = datetime.fromisoformat(
                decision["created_at"]
            )

    # Validate user records
    for user in users:
        if user["role"] not in ("student", "coordinator"):
            raise ValueError("Invalid user role.")

    db = SessionLocal()

    try:
        # Clear existing data in dependency order
        db.query(RequestPair).delete()
        db.query(EquivalenceRequest).delete()
        db.query(EquivalenceDecision).delete()
        db.query(Course).delete()
        db.query(University).delete()
        db.query(User).delete()

        # Insert universities
        for university in universities:
            db.add(University(**university))

        db.flush()

        # Insert courses
        for course in courses:
            db.add(Course(**course))

        db.flush()

        # Insert historical equivalence decisions
        for decision in decisions:
            db.add(EquivalenceDecision(**decision))

        db.flush()

        # Insert demo users (EDU-46: coordinator demo account)
        for user in users:
            db.add(User(**user))

        db.flush()

        # Synchronize PostgreSQL ID sequences
        for table in (
            "universities",
            "courses",
            "equivalence_decisions",
            "users",
        ):
            db.execute(text(f"""
                SELECT setval(
                    pg_get_serial_sequence('{table}', 'id'),
                    (SELECT MAX(id) FROM {table})
                )
            """))

        db.commit()

        print("Database seeded successfully.")
        print(f"Universities: {len(universities)}")
        print(f"Courses: {len(courses)}")
        print(f"Equivalence decisions: {len(decisions)}")
        print(f"Users: {len(users)}")

    except Exception:
        db.rollback()
        raise

    finally:
        db.close()


if __name__ == "__main__":
    seed()