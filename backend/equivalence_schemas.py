import re
from typing import Literal

from pydantic import BaseModel, Field, field_validator


class EquivalenceCreate(BaseModel):
    universityId: int = Field(gt=0)
    department: str = Field(min_length=1)
    hostCourseCode: str = Field(min_length=1)
    hostCourseName: str = Field(min_length=1)
    hostEcts: float = Field(gt=0, le=30)
    ostimCourseId: int = Field(gt=0)
    decision: Literal["approved", "rejected"]
    academicYear: str
    note: str | None = None

    @field_validator("department", "hostCourseName", "hostCourseCode")
    @classmethod
    def validate_text(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("This field is required")
        return value

    @field_validator("hostCourseCode")
    @classmethod
    def uppercase_code(cls, value: str) -> str:
        return value.upper()

    @field_validator("academicYear")
    @classmethod
    def validate_academic_year(cls, value: str) -> str:
        match = re.fullmatch(r"(\d{4})\s*[-/]\s*(\d{4})", value.strip())

        if not match or int(match[2]) != int(match[1]) + 1:
            raise ValueError("Use the format 2025-2026")

        return f"{match[1]}-{match[2]}"


class EquivalenceUpdate(EquivalenceCreate):
    pass


class OstimCourseResponse(BaseModel):
    id: int
    code: str
    name: str
    ects: float


class EquivalenceResponse(BaseModel):
    id: int
    universityId: int
    university: str
    department: str
    hostCourseCode: str
    hostCourseName: str
    hostEcts: float
    ostimCourseId: int
    ostimCourse: OstimCourseResponse
    decision: Literal["approved", "rejected"]
    academicYear: str
    note: str | None = None