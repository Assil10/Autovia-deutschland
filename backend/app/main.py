"""AUTOVIA FastAPI application entrypoint."""

from __future__ import annotations

import logging
import threading
import time
from collections import defaultdict, deque

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from starlette.exceptions import HTTPException as StarletteHTTPException

from app.api.v1 import api_router
from app.core.config import settings
from app.core.errors import AppError
from app.db.base import Base
from app.db.session import engine
from app import models  # noqa: F401  (register tables)

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s %(levelname)s %(name)s %(message)s",
)
logger = logging.getLogger("autovia")

app = FastAPI(
    title="AUTOVIA API",
    description=(
        "REST API für den deutschen Automarktplatz AUTOVIA. "
        "Fahrzeuge, Händler, Merkliste, Finanzierung und AUTOVIA AI."
    ),
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
    openapi_url="/openapi.json",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.mount("/uploads", StaticFiles(directory=str(settings.upload_dir)), name="uploads")


# ---------------------------------------------------------------------------
# Lightweight in-process rate limiting (per IP + route)
# ---------------------------------------------------------------------------

_RATE_LIMITS: dict[str, tuple[int, int]] = {
    "/api/v1/ai/chat": (15, 60),
    "/api/v1/auth/login": (20, 60),
    "/api/v1/auth/register": (10, 300),
    "/api/v1/auth/dealer-register": (10, 300),
    "/api/v1/inquiries": (10, 300),
}
_hits: dict[tuple[str, str], deque[float]] = defaultdict(deque)
_hits_lock = threading.Lock()


@app.middleware("http")
async def rate_limit_middleware(request: Request, call_next):
    path = request.url.path.rstrip("/") or "/"
    limit = _RATE_LIMITS.get(path)
    if limit and request.method == "POST":
        max_requests, window = limit
        client = request.headers.get("x-forwarded-for", "").split(",")[0].strip()
        if not client:
            client = request.client.host if request.client else "unknown"
        key = (client, path)
        now = time.monotonic()
        with _hits_lock:
            bucket = _hits[key]
            while bucket and bucket[0] < now - window:
                bucket.popleft()
            if len(bucket) >= max_requests:
                retry = int(window - (now - bucket[0])) + 1
                return JSONResponse(
                    status_code=429,
                    content={
                        "error": {
                            "code": "rate_limited",
                            "message": "Zu viele Anfragen. Bitte versuchen Sie es in einem Moment erneut.",
                        }
                    },
                    headers={"Retry-After": str(retry)},
                )
            bucket.append(now)
    return await call_next(request)


@app.middleware("http")
async def logging_middleware(request: Request, call_next):
    started = time.perf_counter()
    response = await call_next(request)
    duration = (time.perf_counter() - started) * 1000
    logger.info(
        "%s %s -> %s (%.1f ms)",
        request.method,
        request.url.path,
        response.status_code,
        duration,
    )
    return response


# ---------------------------------------------------------------------------
# Error handling
# ---------------------------------------------------------------------------


@app.exception_handler(AppError)
async def app_error_handler(_request: Request, exc: AppError):
    return JSONResponse(
        status_code=exc.status_code,
        content={
            "error": {
                "code": exc.code,
                "message": exc.message,
                "fields": exc.fields,
            }
        },
    )


@app.exception_handler(RequestValidationError)
async def validation_error_handler(_request: Request, exc: RequestValidationError):
    fields: dict[str, str] = {}
    for error in exc.errors():
        location = ".".join(str(part) for part in error.get("loc", []) if part != "body")
        fields[location or "request"] = error.get("msg", "Ungültiger Wert")
    return JSONResponse(
        status_code=422,
        content={
            "error": {
                "code": "validation_error",
                "message": "Bitte überprüfen Sie Ihre Eingaben.",
                "fields": fields,
            }
        },
    )


@app.exception_handler(StarletteHTTPException)
async def http_error_handler(_request: Request, exc: StarletteHTTPException):
    if exc.status_code == 404:
        message = "Die angeforderte Ressource wurde nicht gefunden."
        code = "not_found"
    elif exc.status_code == 405:
        message = "Diese Methode ist nicht erlaubt."
        code = "method_not_allowed"
    else:
        message = str(exc.detail)
        code = "http_error"
    return JSONResponse(
        status_code=exc.status_code,
        content={"error": {"code": code, "message": message, "fields": None}},
    )


@app.exception_handler(Exception)
async def unhandled_error_handler(request: Request, exc: Exception):
    logger.exception("Unhandled error on %s %s", request.method, request.url.path)
    return JSONResponse(
        status_code=500,
        content={
            "error": {
                "code": "internal_error",
                "message": "Es ist ein unerwarteter Fehler aufgetreten.",
                "fields": None,
            }
        },
    )


# ---------------------------------------------------------------------------
# Routes
# ---------------------------------------------------------------------------

app.include_router(api_router, prefix=settings.api_v1_prefix)


@app.get("/api/v1/health", tags=["health"])
def health() -> dict:
    return {"status": "ok", "service": "autovia-api", "version": "1.0.0"}


@app.get("/health", tags=["health"])
def root_health() -> dict:
    return {"status": "ok"}


@app.on_event("startup")
def on_startup() -> None:
    settings.upload_dir.mkdir(parents=True, exist_ok=True)
    if settings.auto_create_db:
        Base.metadata.create_all(engine)
        logger.info("Database schema ensured (AUTO_CREATE_DB=true).")
    logger.info(
        "AUTOVIA API started in %s mode. AI provider: %s",
        settings.environment,
        "openai" if settings.openai_api_key else "local",
    )
