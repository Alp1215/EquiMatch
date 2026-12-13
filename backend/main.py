import os

from fastapi import Depends, FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from ai_routes import router as ai_router
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session
from equivalence_routes import router as equivalence_router
from database import get_db
from lookup_routes import router as lookup_router
from request_routes import router as request_router

app = FastAPI(
    title="EquiMatch API",
    version="0.1.0",
)

app.include_router(equivalence_router)

allowed_origins = [
    origin.strip()
    for origin in os.getenv("CORS_ORIGINS", "http://localhost:5173").split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(ai_router)

app.include_router(lookup_router)

app.include_router(request_router)


@app.get("/")
def read_root() -> dict[str, str]:
    return {"service": "EquiMatch API", "status": "running"}


@app.get("/health")
def health_check(db: Session = Depends(get_db)) -> dict[str, str]:
    try:
        db.execute(text("SELECT 1"))
    except SQLAlchemyError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database connection failed.",
        ) from exc
    return {"status": "ok", "database": "connected"}
