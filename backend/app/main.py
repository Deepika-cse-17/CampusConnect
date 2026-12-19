import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.exc import SQLAlchemyError

from app.core.config import get_settings
from app.core.database import check_db_connection, init_db
from app.core.exceptions import register_exception_handlers
from app.routers import (
    auth_router,
    company_router,
    common_router,
    dashboard_router,
    officer_router,
    student_router,
)

logger = logging.getLogger(__name__)
settings = get_settings()


@asynccontextmanager
async def lifespan(_app: FastAPI):
    """Initialize database tables on startup when MySQL is reachable."""
    try:
        init_db()
        logger.info("Database schema verified successfully.")
    except SQLAlchemyError as exc:
        logger.warning("Could not initialize MySQL tables on startup: %s", exc)
    yield


app = FastAPI(
    title=settings.APP_NAME,
    version="0.1.0",
    description="CampusConnect — Student & Campus Placement Management Platform API",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

register_exception_handlers(app)

app.include_router(auth_router.router, prefix="/api/v1")
app.include_router(dashboard_router.router, prefix="/api/v1")
app.include_router(student_router.router, prefix="/api/v1")
app.include_router(company_router.router, prefix="/api/v1")
app.include_router(officer_router.router, prefix="/api/v1")
app.include_router(common_router.router, prefix="/api/v1")


@app.get("/api/v1/health", tags=["Health"])
def health_check() -> dict:
    """Report API and MySQL connection readiness."""
    db_status = "connected"
    try:
        check_db_connection()
    except SQLAlchemyError:
        db_status = "disconnected"
    return {
        "status": "ok",
        "service": settings.APP_NAME,
        "database": db_status,
    }
