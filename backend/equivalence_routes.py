from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import case, func, or_
from sqlalchemy.orm import Session, aliased

from database import get_db
from models import University, Course, EquivalenceDecision

from equivalence_schemas import (
    EquivalenceCreate,
    EquivalenceUpdate,
    EquivalenceResponse,
    OstimCourseResponse,
)


UNKNOWN_DEPARTMENT = "Unknown"


def effective_department(host_department: str | None, ostim_department: str | None) -> str:
    """EDU-14: department shown and filtered in the archive.

    Partner-university courses often have no real department ("Unknown"), so we
    fall back to the OSTIM course's department, which is what students pick in
    the Department filter.
    """
    if host_department and host_department.strip() and host_department != UNKNOWN_DEPARTMENT:
        return host_department
    return ostim_department or UNKNOWN_DEPARTMENT


router = APIRouter(
    prefix="/api/equivalences",
    tags=["Equivalences"],
)


def build_response(
    record: EquivalenceDecision,
    db: Session,
) -> EquivalenceResponse:

    host_course = db.get(Course, record.source_course_id)
    ostim_course = db.get(Course, record.target_course_id)
    university = db.get(University, host_course.university_id)

    return EquivalenceResponse(
    id=record.id,
    universityId=university.id,
    university=university.name,
    department=effective_department(host_course.department, ostim_course.department),
    hostCourseCode=host_course.code,
    hostCourseName=host_course.name,
    hostEcts=host_course.ects,
    ostimCourseId=ostim_course.id,
    ostimCourse=OstimCourseResponse(
        id=ostim_course.id,
        code=ostim_course.code,
        name=ostim_course.name,
        ects=ostim_course.ects,
    ),
    decision=record.status,
    academicYear=record.academic_year,
    note=record.note, 
   )

@router.get(
    "",
    response_model=list[EquivalenceResponse],
)
def search_equivalences(
    q: str | None = Query(default=None),
    university_id: int | None = Query(default=None),
    department: str | None = Query(default=None),
    decision: str | None = Query(default=None),
    db: Session = Depends(get_db),
):
    host_course = aliased(Course)
    ostim_course = aliased(Course)

    query = (
        db.query(EquivalenceDecision)
        .join(host_course, EquivalenceDecision.source_course_id == host_course.id)
        .join(ostim_course, EquivalenceDecision.target_course_id == ostim_course.id)
    )

    if q and q.strip():
        pattern = f"%{q.strip()}%"
        query = query.filter(
            or_(
                host_course.code.ilike(pattern),
                host_course.name.ilike(pattern),
                ostim_course.code.ilike(pattern),
                ostim_course.name.ilike(pattern),
            )
        )

    if university_id is not None:
        query = query.filter(host_course.university_id == university_id)

    if department and department.strip():
        dept = department.strip()
        # Match the same department the API returns (see effective_department),
        # instead of "host OR OSTIM", which matched every record in the demo data.
        dept_expr = case(
            (
                (host_course.department.is_(None))
                | (func.trim(host_course.department) == "")
                | (host_course.department == UNKNOWN_DEPARTMENT),
                ostim_course.department,
            ),
            else_=host_course.department,
        )
        query = query.filter(func.lower(dept_expr) == dept.lower())

    if decision and decision.strip():
        query = query.filter(
            EquivalenceDecision.status == decision.strip().lower()
        )

    records = query.order_by(
        EquivalenceDecision.academic_year.desc(),
        EquivalenceDecision.id.desc(),
    ).all()

    return [build_response(record, db) for record in records]

@router.post(
    "",
    response_model=EquivalenceResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_equivalence(
    payload: EquivalenceCreate,
    db: Session = Depends(get_db),
):
    university = db.get(University, payload.universityId)

    if university is None or university.is_home:
        raise HTTPException(
            status_code=404,
            detail="Partner university not found",
        )

    ostim_course = db.get(Course, payload.ostimCourseId)

    if ostim_course is None:
        raise HTTPException(
            status_code=404,
            detail="OSTIM course not found",
        )

    ostim_university = db.get(
        University, ostim_course.university_id
    )

    if ostim_university is None or not ostim_university.is_home:
        raise HTTPException(
            status_code=400,
            detail="Target course must belong to OSTIM",
        )

    host_course = db.query(Course).filter(
        Course.university_id == payload.universityId,
        Course.code == payload.hostCourseCode,
    ).first()

    if host_course is None:
        host_course = Course(
            university_id=payload.universityId,
            code=payload.hostCourseCode,
            name=payload.hostCourseName,
            department=payload.department,
            ects=payload.hostEcts,
        )

        db.add(host_course)
        db.flush()

    record = EquivalenceDecision(
        source_course_id=host_course.id,
        target_course_id=ostim_course.id,
        status=payload.decision,
        academic_year=payload.academicYear,
        note=payload.note,
    )

    db.add(record)
    db.commit()
    db.refresh(record)

    return build_response(record, db)

@router.get(
    "/{record_id}",
    response_model=EquivalenceResponse,
)
def get_equivalence(
    record_id: int,
    db: Session = Depends(get_db),
):
    record = db.get(EquivalenceDecision, record_id)

    if record is None:
        raise HTTPException(
            status_code=404,
            detail="Equivalence record not found",
        )

    return build_response(record, db)


@router.put(
    "/{record_id}",
    response_model=EquivalenceResponse,
)
def update_equivalence(
    record_id: int,
    payload: EquivalenceUpdate,
    db: Session = Depends(get_db),
):
    record = db.get(EquivalenceDecision, record_id)

    if record is None:
        raise HTTPException(
            status_code=404,
            detail="Equivalence record not found",
        )

    university = db.get(University, payload.universityId)

    if university is None or university.is_home:
        raise HTTPException(
            status_code=404,
            detail="Partner university not found",
        )

    ostim_course = db.get(Course, payload.ostimCourseId)

    if ostim_course is None:
        raise HTTPException(
            status_code=404,
            detail="OSTIM course not found",
        )

    ostim_university = db.get(
        University, ostim_course.university_id
    )

    if ostim_university is None or not ostim_university.is_home:
        raise HTTPException(
            status_code=400,
            detail="Target course must belong to OSTIM",
        )

    host_course = db.query(Course).filter(
        Course.university_id == payload.universityId,
        Course.code == payload.hostCourseCode,
    ).first()

    if host_course is None:
        host_course = Course(
            university_id=payload.universityId,
            code=payload.hostCourseCode,
            name=payload.hostCourseName,
            department=payload.department,
            ects=payload.hostEcts,
        )

        db.add(host_course)
        db.flush()

    record.source_course_id = host_course.id
    record.target_course_id = ostim_course.id
    record.status = payload.decision
    record.academic_year = payload.academicYear
    record.note = payload.note

    db.commit()
    db.refresh(record)

    return build_response(record, db)


@router.delete(
    "/{record_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
def delete_equivalence(
    record_id: int,
    db: Session = Depends(get_db),
):
    record = db.get(EquivalenceDecision, record_id)

    if record is None:
        raise HTTPException(
            status_code=404,
            detail="Equivalence record not found",
        )

    db.delete(record)
    db.commit()