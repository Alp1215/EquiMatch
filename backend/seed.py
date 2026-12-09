
import json
from pathlib import Path

from database import SessionLocal
from models import University, Course, EquivalenceDecision


DATA_DIR = Path(__file__).resolve().parent / "data"


def load_json(filename):
    with open(DATA_DIR / filename, "r", encoding="utf-8") as file:
        return json.load(file)


def seed():
    universities = load_json("universities.json")
    courses = load_json("courses.json")
    decisions = load_json("equivalence_decisions.json")

    db = SessionLocal()

    try:
        # Clear existing data
        db.query(EquivalenceDecision).delete()
        db.query(Course).delete()
        db.query(University).delete()

        # Insert universities
        for university in universities:
            db.add(University(**university))

        db.flush()

        # Insert courses
        for course in courses:
            db.add(Course(**course))

        db.flush()

        # Insert equivalence decisions
        for decision in decisions:
            db.add(EquivalenceDecision(**decision))

        db.commit()
        print("Database seeded successfully.")

    except Exception as error:
        db.rollback()
        raise error

    finally:
        db.close()


if __name__ == "__main__":
    seed()
