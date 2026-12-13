from datetime import datetime, timezone

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    String,
    Text,
)
from sqlalchemy.orm import Mapped, mapped_column

from database import Base


class University(Base):
    __tablename__ = "universities"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    name: Mapped[str] = mapped_column(String(255))
    country: Mapped[str] = mapped_column(String(100))
    is_home: Mapped[bool] = mapped_column(Boolean, default=False)


class Course(Base):
    __tablename__ = "courses"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    university_id: Mapped[int] = mapped_column(
        ForeignKey("universities.id")
    )

    code: Mapped[str] = mapped_column(String(50))
    name: Mapped[str] = mapped_column(String(255))
    department: Mapped[str] = mapped_column(String(255))
    ects: Mapped[float] = mapped_column(Float)

    description: Mapped[str | None] = mapped_column(Text)
    learning_outcomes: Mapped[str | None] = mapped_column(Text)


class EquivalenceDecision(Base):
    __tablename__ = "equivalence_decisions"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)

    source_course_id: Mapped[int] = mapped_column(
        ForeignKey("courses.id")
    )

    target_course_id: Mapped[int] = mapped_column(
        ForeignKey("courses.id")
    )

    status: Mapped[str] = mapped_column(String(20))
    note: Mapped[str | None] = mapped_column(Text)
    academic_year: Mapped[str] = mapped_column(String(9))

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
    )

    requested_by: Mapped[str | None] = mapped_column(String(255))

    __table_args__ = (
        CheckConstraint(
            "status IN ('approved', 'rejected')",
            name="ck_decision_status",
        ),
    )


class EquivalenceRequest(Base):
    __tablename__ = "equivalence_request"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    requested_by: Mapped[str] = mapped_column(String(255))
    status: Mapped[str] = mapped_column(String(30), default="draft")
    academic_year: Mapped[str] = mapped_column(String(9))
    student_no: Mapped[str | None] = mapped_column(String(12))
    submitted_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    decided_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
    )

    note: Mapped[str | None] = mapped_column(Text)

    __table_args__ = (
        CheckConstraint(
            "status IN ('draft', 'submitted', 'approved', "
            "'partially_approved', 'rejected')",
            name="ck_request_status",
        ),
    )


class RequestPair(Base):
    __tablename__ = "request_pair"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    source: Mapped[str] = mapped_column(String(20), default="manual")
    archive_decision: Mapped[str | None] = mapped_column(String(20))


    request_id: Mapped[int] = mapped_column(
        ForeignKey("equivalence_request.id")
    )

    source_course_id: Mapped[int] = mapped_column(
        ForeignKey("courses.id")
    )

    target_course_id: Mapped[int] = mapped_column(
        ForeignKey("courses.id")
    )

    status: Mapped[str] = mapped_column(String(20), default="pending")
    note: Mapped[str | None] = mapped_column(Text)
    ai_similarity: Mapped[float | None] = mapped_column(Float)

    __table_args__ = (
        CheckConstraint(
            "status IN ('pending', 'approved', 'rejected')",
            name="ck_pair_status",
        ),
    )
class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    email: Mapped[str] = mapped_column(String(255), unique=True, nullable=False)
    full_name: Mapped[str] = mapped_column(String(255), nullable=False)
    role: Mapped[str] = mapped_column(String(20), nullable=False)
    department: Mapped[str | None] = mapped_column(String(255))
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
    )

    __table_args__ = (
        CheckConstraint(
            "role IN ('student', 'coordinator')",
            name="ck_user_role",
        ),
    )    