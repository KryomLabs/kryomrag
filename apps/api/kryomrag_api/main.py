import logging
import time
from uuid import uuid4

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

from apps.api.kryomrag_api.api.routes.auth import router as auth_router
from apps.api.kryomrag_api.api.routes.health import router as health_router
from apps.api.kryomrag_api.core.config import settings
from apps.api.kryomrag_api.core.logging import configure_logging

configure_logging(settings.log_level)

logger = logging.getLogger("kryomrag.api")


app = FastAPI(
    title="KryomRAG API",
    description=("Enterprise AI Retrieval and Knowledge Intelligence Infrastructure."),
    version=settings.app_version,
    docs_url="/docs" if not settings.is_production else None,
    redoc_url="/redoc" if not settings.is_production else None,
    openapi_url="/openapi.json" if not settings.is_production else None,
)


@app.middleware("http")
async def request_context_middleware(
    request: Request,
    call_next,
):
    request_id = str(uuid4())
    request.state.request_id = request_id

    started_at = time.perf_counter()

    try:
        response = await call_next(request)

        response.headers["X-Request-ID"] = request_id

        duration_ms = round(
            (time.perf_counter() - started_at) * 1000,
            2,
        )

        logger.info(
            "HTTP request completed",
            extra={"request_id": request_id},
        )

        logger.debug(
            "HTTP request metrics: method=%s path=%s status=%s duration_ms=%s",
            request.method,
            request.url.path,
            response.status_code,
            duration_ms,
        )

        return response

    except Exception:
        logger.exception(
            "Unhandled request middleware error",
            extra={"request_id": request_id},
        )
        raise


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(
    request: Request,
    exc: RequestValidationError,
):
    request_id = getattr(request.state, "request_id", None)

    return JSONResponse(
        status_code=422,
        content={
            "error": {
                "code": "validation_error",
                "message": "The request contains invalid data.",
                "request_id": request_id,
            }
        },
    )


@app.exception_handler(Exception)
async def internal_exception_handler(
    request: Request,
    exc: Exception,
):
    request_id = getattr(request.state, "request_id", None)

    logger.exception(
        "Unhandled application exception",
        extra={"request_id": request_id},
    )

    return JSONResponse(
        status_code=500,
        content={
            "error": {
                "code": "internal_server_error",
                "message": "An unexpected error occurred.",
                "request_id": request_id,
            }
        },
    )


app.include_router(
    auth_router,
    prefix=settings.api_prefix,
)

app.include_router(
    health_router,
    prefix=settings.api_prefix,
)


@app.get("/", tags=["System"])
def root():
    return {
        "service": "KryomRAG",
        "version": settings.app_version,
        "status": "running",
        "documentation": "/docs",
    }
