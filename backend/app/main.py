"""DataAxle TalentIQ backend entrypoint."""

import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.core.database import init_db
from app.core.errors import register_exception_handlers
from app.routers import analytics, hackathon, pitch, trust

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s — %(message)s")


@asynccontextmanager
async def lifespan(_: FastAPI):
    init_db()
    yield


app = FastAPI(
    title=settings.APP_NAME,
    version="0.1.0",
    description=(
        "AI talent intelligence API. Implemented: Module 9 (Pitch Deck Intelligence), "
        "Module 10 (Trust & Git-Forensics Fraud Guard), Module 11 (Hackathon-to-Hiring), "
        "Module 12 (Hiring Analytics)."
    ),
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

register_exception_handlers(app)
app.include_router(pitch.router, prefix=settings.API_PREFIX)
app.include_router(trust.router, prefix=settings.API_PREFIX)
app.include_router(hackathon.router, prefix=settings.API_PREFIX)
app.include_router(analytics.router, prefix=settings.API_PREFIX)


@app.get("/health", tags=["system"])
def health():
    return {
        "status": "ok",
        "app": settings.APP_NAME,
        "database": "postgres" if not settings.sqlalchemy_url.startswith("sqlite") else "sqlite",
        "gemini_configured": bool(settings.GEMINI_API_KEY),
        "gemini_models": settings.gemini_models,
    }
