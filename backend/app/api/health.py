"""Health check endpoint — verifies DB connection."""

from fastapi import APIRouter
from sqlalchemy import text

from app.database import async_session

router = APIRouter(tags=["Health"])


@router.get("/health")
async def health():
    """
    Returns health status including database connectivity.
    """
    db_status = "disconnected"
    db_error = None

    try:
        async with async_session() as session:
            result = await session.execute(text("SELECT 1"))
            if result.scalar() == 1:
                db_status = "connected"
    except Exception as e:
        db_error = str(e)[:200]

    return {
        "status": "ok" if db_status == "connected" else "degraded",
        "database": db_status,
        "database_error": db_error,
        "hint": (
            "Ejecuta 'python setup.py' para configurar la URL de tu base de datos PostgreSQL"
            if db_status != "connected"
            else None
        ),
    }
