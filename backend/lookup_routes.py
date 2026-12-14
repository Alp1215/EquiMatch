"""Lookup endpoints for dropdowns (universities, departments, OSTIM courses)."""

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from database import get_db
from models import Course, University

router = APIRouter(prefix="/api", tags=["Lookups"])


@router.get("/universities")
def list_partner_universities(db: Session = Depends(get_db)):
    universities = (
        db.query(University)
        .filter(University.is_home.is_(False))
        .order_by(University.name.asc())
        .all()
    )
    return [{"id": u.id, "name": u.name} for u in universities]


@router.get("/departments")
def list_departments(db: Session = Depends(get_db)):
    rows = (
        db.query(Course.department)
        .filter(
            Course.department.isnot(None),
            Course.department != "",
            Course.department != "Unknown",
        )
        .distinct()
        .order_by(Course.department.asc())
        .all()
    )
    return [row[0] for row in rows]


@router.get("/courses/ostim")
def list_ostim_courses(db: Session = Depends(get_db)):
    courses = (
        db.query(Course)
        .join(University, Course.university_id == University.id)
        .filter(University.is_home.is_(True))
        .order_by(Course.code.asc())
        .all()
    )
    return [
        {
            "id": c.id,
            "code": c.code,
            "name": c.name,
            "ects": c.ects,
        }
        for c in courses
    ]