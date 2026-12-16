"""Stateless backend configuration from environment variables."""

import os
from dotenv import load_dotenv

load_dotenv()

DEFAULT_MODEL = "openai:gpt-5.5"


def _normalize_model(raw: str) -> str:
    val = raw.strip()
    if ":" in val:
        return val
    provider = os.getenv("MODEL_PROVIDER", "").strip()
    if provider:
        return f"{provider}:{val}"
    if "/" in val:
        if os.getenv("GROQ_API_KEY"):
            return f"groq:{val}"
        if os.getenv("OPENROUTER_API_KEY"):
            return f"openrouter:{val}"
        return val.replace("/", ":", 1)
    return val


def get_model_name(override: str | None = None) -> str:
    """Return the configured provider:model string for chat and general tasks."""
    if override and override.strip():
        return _normalize_model(override)
    return _normalize_model(os.getenv("MODEL", DEFAULT_MODEL))


def get_structured_model_name(override: str | None = None) -> str:
    """Return the configured provider:model string for structured JSON calls."""
    if override and override.strip():
        return _normalize_model(override)
    structured = os.getenv("MODEL_STRUCTURED", "").strip()
    if structured:
        return _normalize_model(structured)
    return get_model_name()


def get_cors_origins() -> list[str]:
    raw = os.getenv("CORS_ORIGINS", "http://localhost:3000")
    return [o.strip() for o in raw.split(",") if o.strip()]


def get_cors_origin_regex() -> str | None:
    val = os.getenv("CORS_ORIGIN_REGEX", r"https://.*\.vercel\.app").strip()
    return val or None


MAX_REQUEST_BYTES = int(os.getenv("MAX_REQUEST_BYTES", str(1024 * 1024)))
RATE_LIMIT_PER_MIN = int(os.getenv("RATE_LIMIT_PER_MIN", "60"))
