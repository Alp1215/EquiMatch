"""
EDU-63: AI suggestions API (EquiMatch)

POST /api/ai/suggestions
Body (same camelCase style as the frontend API module):
    {"hostCourseName": "Software Quality Assurance",
     "description": "Test automation, unit tests ...",
     "learningOutcomes": "..."}            # optional

Response:
    {"enoughInfo": true,
     "suggestions": [
        {"ostimCourse": {"id": 1, "code": "SENG 2xx", "name": "...", "ects": 5, "description": "..."},
         "similarity": 0.27}, ...]}       # at most 3
or, when the description is missing / too short:
    {"enoughInfo": false, "message": "Not enough information", "suggestions": []}

Suggestions are advisory only; the coordinator makes the final decision.
"""

import sys
from pathlib import Path

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from database import get_db

# The ai/ package lives next to backend/ in the repo root.
REPO_ROOT = Path(__file__).resolve().parent.parent
if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))

from ai.similarity import suggest_similar_courses  # noqa: E402

router = APIRouter(prefix="/api/ai", tags=["AI suggestions"])

# OSTİM courses = courses of the university marked is_home (EDU-54 schema).
OSTIM_COURSES_SQL = text(
    """
    SELECT c.id, c.code, c.name, c.ects, c.description, c.learning_outcomes
    FROM courses AS c
    JOIN universities AS u ON u.id = c.university_id
    WHERE u.is_home = TRUE
    """
)


class SuggestionRequest(BaseModel):
    hostCourseName: str
    description: str | None = None
    learningOutcomes: str | None = None


@router.post("/suggestions")
def get_suggestions(body: SuggestionRequest, db: Session = Depends(get_db)) -> dict:
    try:
        rows = db.execute(OSTIM_COURSES_SQL).mappings().all()
    except SQLAlchemyError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Could not read OSTİM courses from the database.",
        ) from exc

    ostim_courses = [dict(row) for row in rows]
    partner_course = {
        "name": body.hostCourseName,
        "description": body.description,
        "learning_outcomes": body.learningOutcomes,
    }

    result = suggest_similar_courses(partner_course, ostim_courses)

    return {
        "enoughInfo": result["enough_info"],
        **({"message": result["message"]} if "message" in result else {}),
        "suggestions": [
            {
                "ostimCourse": {
                    "id": s["course"]["id"],
                    "code": s["course"]["code"],
                    "name": s["course"]["name"],
                    "ects": float(s["course"]["ects"]) if s["course"]["ects"] is not None else None,
                    "description": s["course"]["description"],  # for the side-by-side comparison (EDU-64)
                },
                "similarity": s["similarity"],
            }
            for s in result["suggestions"]
        ],
    }
