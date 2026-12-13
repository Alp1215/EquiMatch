"""
EDU-27 / EDU-71 / EDU-73: coordinator side of the request flow.

GET  /api/requests?status=submitted   pending requests, oldest first
GET  /api/requests/{id}               one request with its course pairs
POST /api/requests/{id}/decision      approve / reject every pair

Follows the contract Hüseyin proposed on EDU-27 (frontend/src/api/requests.js).
The student side (create / save / submit, EDU-67/68) is done separately.

Acceptance criteria (EDU-27):
- Pending requests are listed oldest first.
- Each pair gets Approved or Rejected and an optional note.
- The request becomes Approved, Partially approved or Rejected; decided pairs are
  added to the archive automatically (PO decision EDU-73: approved AND rejected).
"""
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel
from sqlalchemy.orm import Session

from auth import require_coordinator
from database import get_db
from models import Course, EquivalenceDecision, EquivalenceRequest, RequestPair, University

router = APIRouter(prefix="/api/requests", tags=["Requests (coordinator)"])

FINAL_STATUSES = {"approved", "partially_approved", "rejected"}


# ---------- helpers ----------

def split_requested_by(value: str | None) -> tuple[str | None, str | None]:
    """requested_by holds the student as "Name|StudentNo" (to agree with EDU-68).
    A value without "|" is treated as the name only."""
    if not value:
        return None, None
    name, sep, number = value.partition("|")
    return name.strip() or None, (number.strip() or None) if sep else None


def frontend_status(db_status: str) -> str:
    """DB keeps the detailed result; the frontend expects draft | submitted | decided."""
    return "decided" if db_status in FINAL_STATUSES else db_status


def archive_decision_for(db: Session, source_id: int, target_id: int) -> str | None:
    latest = (
        db.query(EquivalenceDecision)
        .filter(
            EquivalenceDecision.source_course_id == source_id,
            EquivalenceDecision.target_course_id == target_id,
        )
        .order_by(EquivalenceDecision.academic_year.desc(), EquivalenceDecision.id.desc())
        .first()
    )
    return latest.status if latest else None


def build_item(pair: RequestPair, db: Session) -> dict:
    host = db.get(Course, pair.source_course_id)
    ostim = db.get(Course, pair.target_course_id)
    archive = archive_decision_for(db, pair.source_course_id, pair.target_course_id)
    return {
        "id": pair.id,
        "universityId": host.university_id,
        "university": db.get(University, host.university_id).name,
        "hostCourseCode": host.code,
        "hostCourseName": host.name,
        "hostEcts": host.ects,
        "ostimCourseId": ostim.id,
        "ostimCourse": {"id": ostim.id, "code": ostim.code, "name": ostim.name, "ects": ostim.ects},
        "source": "archive" if archive else "manual",
        "archiveDecision": archive,
        "aiSimilarity": pair.ai_similarity,
        "decision": None if pair.status == "pending" else pair.status,
        "note": pair.note,
    }


def build_request(req: EquivalenceRequest, db: Session, with_items: bool = True) -> dict:
    name, number = split_requested_by(req.requested_by)
    pairs = (
        db.query(RequestPair).filter(RequestPair.request_id == req.id).order_by(RequestPair.id).all()
    )
    body = {
        "id": req.id,
        "status": frontend_status(req.status),
        "result": req.status if req.status in FINAL_STATUSES else None,
        "studentName": name,
        "studentNo": number,
        "academicYear": req.academic_year,
        "submittedAt": req.created_at.isoformat() if req.created_at else None,
        "decidedAt": None,  # no column for it in the EDU-54 schema
        "coordinatorComment": req.note if req.status in FINAL_STATUSES else None,
        "pairCount": len(pairs),
    }
    if with_items:
        body["items"] = [build_item(p, db) for p in pairs]
    return body


# ---------- endpoints ----------

@router.get("")
def list_requests(
    status_filter: Literal["submitted", "decided"] = Query(default="submitted", alias="status"),
    db: Session = Depends(get_db),
    _role: str = Depends(require_coordinator),
):
    query = db.query(EquivalenceRequest)
    if status_filter == "submitted":
        query = query.filter(EquivalenceRequest.status == "submitted")
    else:
        query = query.filter(EquivalenceRequest.status.in_(FINAL_STATUSES))
    requests = query.order_by(EquivalenceRequest.created_at.asc(), EquivalenceRequest.id.asc()).all()
    # items are included: the list page shows the partner universities and the pair count
    return [build_request(r, db) for r in requests]


@router.get("/{request_id}")
def get_request(
    request_id: int,
    db: Session = Depends(get_db),
    _role: str = Depends(require_coordinator),
):
    req = db.get(EquivalenceRequest, request_id)
    if req is None:
        raise HTTPException(status_code=404, detail="Request not found")
    return build_request(req, db)


class PairDecision(BaseModel):
    id: int
    decision: Literal["approved", "rejected"]
    note: str | None = None


class DecisionBody(BaseModel):
    items: list[PairDecision]
    comment: str | None = None


@router.post("/{request_id}/decision")
def decide_request(
    request_id: int,
    body: DecisionBody,
    db: Session = Depends(get_db),
    _role: str = Depends(require_coordinator),
):
    req = db.get(EquivalenceRequest, request_id)
    if req is None:
        raise HTTPException(status_code=404, detail="Request not found")
    if req.status != "submitted":
        raise HTTPException(status_code=409, detail="Only submitted requests can be decided")

    pairs = {p.id: p for p in db.query(RequestPair).filter(RequestPair.request_id == req.id).all()}
    if not pairs:
        raise HTTPException(status_code=422, detail="This request has no course pairs")
    decided_ids = [item.id for item in body.items]

    if len(decided_ids) != len(set(decided_ids)):
        raise HTTPException(status_code=422, detail="Each pair can be decided only once")
    unknown = set(decided_ids) - set(pairs)
    if unknown:
        raise HTTPException(status_code=422, detail=f"Pairs not in this request: {sorted(unknown)}")
    missing = set(pairs) - set(decided_ids)
    if missing:
        raise HTTPException(status_code=422, detail="Every pair must be decided before saving")

    for item in body.items:
        pair = pairs[item.id]
        pair.status = item.decision
        pair.note = item.note.strip() if item.note and item.note.strip() else None
        # The review screen asks for one comment when something is rejected;
        # use it as the archive note of rejected pairs that have no own note.
        if pair.note is None and item.decision == "rejected" and body.comment and body.comment.strip():
            pair.note = body.comment.strip()
        # EDU-73: approved and rejected pairs both go to the archive
        db.add(
            EquivalenceDecision(
                source_course_id=pair.source_course_id,
                target_course_id=pair.target_course_id,
                status=item.decision,
                note=pair.note,
                academic_year=req.academic_year,
                requested_by=req.requested_by,
            )
        )

    results = {item.decision for item in body.items}
    if results == {"approved"}:
        req.status = "approved"
    elif results == {"rejected"}:
        req.status = "rejected"
    else:
        req.status = "partially_approved"
    req.note = body.comment.strip() if body.comment and body.comment.strip() else None

    db.commit()
    db.refresh(req)
    return build_request(req, db)
