"""Application configuration, loaded from the project-root .env file."""

from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

# backend/app/core/config.py -> project root is three levels up from `app`
PROJECT_ROOT = Path(__file__).resolve().parents[3]
BACKEND_ROOT = Path(__file__).resolve().parents[2]


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=(PROJECT_ROOT / ".env", BACKEND_ROOT / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    APP_NAME: str = "DataAxle TalentIQ API"
    API_PREFIX: str = "/api/v1"

    # Empty -> local SQLite file, so the backend runs without Supabase credentials.
    DATABASE_URL: str = ""

    # Gemini (multimodal: PDF / presentation understanding)
    GEMINI_API_KEY: str = ""
    # `gemini-flash-latest` is a stable alias that tracks the current Flash model.
    GEMINI_MODEL: str = "gemini-flash-latest"
    # Tried in order when the primary model is unavailable or out of quota. The free
    # tier meters 20 requests/day *per model*, so a longer list = more daily headroom.
    GEMINI_FALLBACK_MODELS: str = (
        "gemini-3.6-flash,gemini-3-flash-preview,gemini-flash-lite-latest,"
        "gemini-3.5-flash-lite,gemini-3.1-flash-lite,gemini-2.0-flash"
    )
    GEMINI_TIMEOUT_SECONDS: float = 180.0

    # Deck ingestion limits
    MAX_UPLOAD_MB: int = 25
    MAX_INLINE_PDF_MB: int = 18

    # GitHub (Module 10 Git-Forensics). Optional, but raises the rate limit from
    # 60 to 5000 requests/hour, which matters because commit stats need one call each.
    GITHUB_TOKEN: str = ""
    GITHUB_API_BASE: str = "https://api.github.com"
    FORENSICS_MAX_COMMITS: int = 40

    # Code-dump thresholds: a commit landing this much code this fast is implausible.
    DUMP_CRITICAL_SECONDS: int = 60
    DUMP_CRITICAL_LINES: int = 5000
    DUMP_WARNING_SECONDS: int = 300
    DUMP_WARNING_LINES: int = 2000

    # Optional explicit path to LibreOffice (pptx -> pdf conversion)
    SOFFICE_PATH: str = ""

    # Outbound TLS. On networks with an inspecting proxy the corporate root CA
    # lives in the OS trust store, which `truststore` picks up automatically.
    # CA_BUNDLE overrides it with an explicit PEM file.
    CA_BUNDLE: str = ""
    SSL_VERIFY: bool = True

    CORS_ORIGINS: str = "http://localhost:5173,http://127.0.0.1:5173"

    @property
    def sqlalchemy_url(self) -> str:
        url = self.DATABASE_URL.strip()
        if not url:
            return f"sqlite:///{(BACKEND_ROOT / 'talentiq.db').as_posix()}"
        # Supabase hands out `postgresql://...`; bind it to the psycopg 3 driver.
        if url.startswith("postgres://"):
            url = url.replace("postgres://", "postgresql://", 1)
        if url.startswith("postgresql://"):
            url = url.replace("postgresql://", "postgresql+psycopg://", 1)
        return url

    @property
    def cors_origins(self) -> list[str]:
        return [o.strip() for o in self.CORS_ORIGINS.split(",") if o.strip()]

    @property
    def gemini_models(self) -> list[str]:
        models = [self.GEMINI_MODEL.strip()]
        models += [m.strip() for m in self.GEMINI_FALLBACK_MODELS.split(",")]
        # de-duplicate while preserving order
        return list(dict.fromkeys(m for m in models if m))


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
