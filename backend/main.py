"""Stateless FastAPI application for Student Helper AI."""

import logging
import time
import uuid
from collections import defaultdict, deque

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from core.config import (
    MAX_REQUEST_BYTES,
    RATE_LIMIT_PER_MIN,
    get_cors_origin_regex,
    get_cors_origins,
)
from routers import chat, coaching, notes, study

logger = logging.getLogger("student_helper.access")
if not logger.handlers:
    logging.basicConfig(level=logging.INFO, format="%(message)s")

app = FastAPI(title="Student Helper AI API", version="2.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=get_cors_origins(),
    allow_origin_regex=get_cors_origin_regex(),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# In-memory sliding window per IP (stateless across restarts, no user content stored)
_ip_windows: dict[str, deque[float]] = defaultdict(deque)


@app.middleware("http")
async def stateless_guards_and_safe_logging(request: Request, call_next):
    """Enforce body size cap, per-IP rate limit, and safe metadata-only logging."""
    request_id = uuid.uuid4().hex[:12]
    start = time.perf_counter()

    # 1. Body size limit
    content_length = request.headers.get("content-length")
    if content_length and int(content_length) > MAX_REQUEST_BYTES:
        latency_ms = round((time.perf_counter() - start) * 1000, 1)
        logger.info(
            "request_id=%s endpoint=%s latency_ms=%s status=413 error_code=payload_too_large",
            request_id,
            request.url.path,
            latency_ms,
        )
        return JSONResponse(
            status_code=413,
            content={"error": "payload_too_large", "retryable": False},
        )

    # 2. Per-IP rate limit
    client_ip = request.client.host if request.client else "unknown"
    now = time.time()
    window = _ip_windows[client_ip]
    while window and now - window[0] > 60.0:
        window.popleft()
    if len(window) >= RATE_LIMIT_PER_MIN:
        latency_ms = round((time.perf_counter() - start) * 1000, 1)
        logger.info(
            "request_id=%s endpoint=%s latency_ms=%s status=429 error_code=rate_limited",
            request_id,
            request.url.path,
            latency_ms,
        )
        return JSONResponse(
            status_code=429,
            content={"error": "rate_limited", "retryable": True},
        )
    window.append(now)

    response = await call_next(request)
    latency_ms = round((time.perf_counter() - start) * 1000, 1)
    logger.info(
        "request_id=%s endpoint=%s latency_ms=%s status=%s",
        request_id,
        request.url.path,
        latency_ms,
        response.status_code,
    )
    return response


@app.get("/health")
async def health() -> dict[str, str]:
    """Health check endpoint."""
    return {"status": "ok"}


app.include_router(chat.router)
app.include_router(study.router)
app.include_router(notes.router)
app.include_router(coaching.router)
