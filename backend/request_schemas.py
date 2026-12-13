from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field


class RequestItemCreate(BaseModel):
    universityId: int = Field(gt=0)
    hostCourseCode: str = Field(min_length=1)
    hostCourseName: str = Field(min_length=1)
    hostEcts: float = Field(gt=0, le=30)
    ostimCourseId: int = Field(gt=0)
    source: Literal["archive", "manual"] = "manual"
    archiveDecision: Literal["approved", "rejected"] | None = None


class RequestDraft(BaseModel):
    id: int | None = None
    studentName: str = ""
    studentNo: str = ""
    items: list[RequestItemCreate] = Field(default_factory=list)


class OstimCourseInfo(BaseModel):
    code: str
    name: str
    ects: float


class RequestItemResponse(RequestItemCreate):
    id: int
    university: str
    ostimCourse: OstimCourseInfo
    decision: Literal["approved", "rejected"] | None = None


class RequestResponse(BaseModel):
    id: int | None = None
    studentName: str = ""
    studentNo: str = ""
    status: Literal["draft", "submitted", "decided"] = "draft"
    submittedAt: datetime | None = None
    decidedAt: datetime | None = None
    coordinatorComment: str | None = None
    items: list[RequestItemResponse] = Field(default_factory=list)