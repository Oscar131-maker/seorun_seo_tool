"""
FastAPI Application — Semrush Clone Backend
"""

import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.database import init_db
from app.api.auth import router as auth_router
from app.api.health import router as health_router
from app.api.keywords import router as keywords_router
from app.api.domains import router as domains_router

# ─── Logging ───────────────────────────────────────────────────────────────
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)-7s | %(name)s | %(message)s",
    datefmt="%H:%M:%S",
)
logger = logging.getLogger(__name__)


# ─── Lifespan ──────────────────────────────────────────────────────────────
@asynccontextmanager
async def lifespan(app: FastAPI):
    """Startup: create DB tables. Shutdown: cleanup."""
    logger.info("🚀 Starting Semrush Clone Backend...")
    logger.info("─" * 55)
    logger.info("📦 DATABASE_URL = %s", _mask_url(settings.database_url))
    logger.info("🌐 CORS origins  = %s", settings.cors_origins)
    logger.info("─" * 55)

    try:
        await init_db()
        logger.info("✅ Database tables initialized successfully!")
    except Exception as e:
        logger.error("❌ Database connection failed: %s", str(e)[:200])
        logger.error("")
        logger.error("╔══════════════════════════════════════════════════════╗")
        logger.error("║  Para configurar tu base de datos, ejecuta:         ║")
        logger.error("║                                                     ║")
        logger.error("║    python setup.py                                  ║")
        logger.error("║                                                     ║")
        logger.error("║  O edita el archivo .env directamente:              ║")
        logger.error("║    DATABASE_URL=postgresql+asyncpg://user:pass@...  ║")
        logger.error("╚══════════════════════════════════════════════════════╝")
        logger.error("")
        # Don't crash — the API will still start, but DB endpoints won't work

    yield
    logger.info("👋 Shutting down...")


def _mask_url(url: str) -> str:
    """Mask password in database URL for safe logging."""
    import re
    return re.sub(r"://([^:]+):([^@]+)@", r"://\1:****@", url)


# ─── App ───────────────────────────────────────────────────────────────────
app = FastAPI(
    title="Semrush Clone API",
    description="Backend API for keyword research using DataForSEO",
    version="1.0.0",
    lifespan=lifespan,
)

# ─── CORS ──────────────────────────────────────────────────────────────────
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ─── Routers ───────────────────────────────────────────────────────────────
app.include_router(auth_router, prefix="/api")
app.include_router(health_router, prefix="/api")
app.include_router(keywords_router, prefix="/api")
app.include_router(domains_router, prefix="/api")


@app.get("/")
async def root():
    return {
        "app": "Semrush Clone API",
        "version": "1.0.0",
        "docs": "/docs",
        "setup": "Ejecuta 'python setup.py' para configurar la base de datos",
    }
