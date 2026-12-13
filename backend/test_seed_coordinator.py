"""
EDU-46: Tests for seeding the coordinator demo account.
"""

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from database import Base
from models import User
from seed import load_json


def test_users_json_contains_coordinator_demo_account():
    users = load_json("users.json")
    coordinators = [u for u in users if u.get("role") == "coordinator"]

    assert len(coordinators) >= 1
    demo = coordinators[0]
    assert demo["email"] == "coordinator@ostimteknik.edu.tr"
    assert demo["full_name"]
    assert demo["role"] == "coordinator"


def test_user_model_persists_coordinator_demo_account():
    engine = create_engine("sqlite:///:memory:")
    Base.metadata.create_all(bind=engine)
    Session = sessionmaker(bind=engine)

    users = load_json("users.json")
    with Session() as db:
        for u in users:
            db.add(User(**u))
        db.commit()

        saved = (
            db.query(User)
            .filter(User.email == "coordinator@ostimteknik.edu.tr")
            .first()
        )
        assert saved is not None
        assert saved.role == "coordinator"
        assert saved.department == "Software Engineering"