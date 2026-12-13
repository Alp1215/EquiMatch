from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from database import get_db
from models import University, Course, EquivalenceDecision

from equivalence_schemas import (
    EquivalenceCreate,
    EquivalenceUpdate,
    EquivalenceResponse,
    OstimCourseResponse,
)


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
        department=host_course.department,
        hostCourseCode=host_course.code,
        hostCourseName=host_course.name,
        hostEcts=host_course.ects,
        ostimCourse=OstimCourseResponse(
            code=ostim_course.code,
            name=ostim_course.name,
            ects=ostim_course.ects,
            id=ostim_course.id,
        ),
        decision=record.status,
        academicYear=record.academic_year,
        note=record.note,
    )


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