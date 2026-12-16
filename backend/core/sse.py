"""SSE event formatting helpers."""

import json
from typing import Any


def sse_event(event: str, data: dict[str, Any]) -> dict[str, str]:
    """Build an sse-starlette compatible event dictionary."""
    return {
        "event": event,
        "data": json.dumps(data, ensure_ascii=False),
    }


def sanitize_error(exc: Exception) -> str:
    """Return a safe, generic error message without leaking secrets or user content."""
    name = exc.__class__.__name__
    msg = str(exc)
    if "401" in msg or "api_key" in msg.lower() or "authentication" in msg.lower():
        return "Model provider authentication failed. Check backend API key configuration."
    if "429" in msg or "rate_limit" in msg.lower():
        return "Model provider rate limit reached. Please try again shortly."
    if "400" in msg:
        return f"Provider rejected request ({name})."
    return f"Upstream processing error ({name})."
