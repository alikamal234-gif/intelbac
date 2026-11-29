import logging
from contextlib import asynccontextmanager

import httpx
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware

from .core.config import settings
from .proxy import (
    create_client,
    internal_headers,
    proxy_event_stream,
    proxy_request,
    proxy_upload,
    upstream_url,
)

logging.basicConfig(
    level=getattr(logging, settings.LOG_LEVEL.upper(), logging.INFO),
    format="%(asctime)s - [%(levelname)s] - %(name)s - %(message)s",
)
logger = logging.getLogger("intellbac_gateway")


@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Starting %s v%s", settings.APP_NAME, settings.APP_VERSION)
    yield
    logger.info("Gateway shutdown complete.")


app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description="Lightweight public API gateway for the Intellbac AI service.",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


async def health_check(request: Request):
    base = {
        "status": "degraded",
        "gateway": "healthy",
        "app_name": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "privacy_policy": "Zero Permanent Storage (Strict in-memory ephemeral sessions)",
    }
    try:
        async with create_client(httpx.Timeout(settings.AI_HEALTH_TIMEOUT_SECONDS)) as client:
            upstream = await client.get(
                upstream_url("/health"),
                headers=internal_headers(request),
            )
        if upstream.status_code == 200:
            ai_status = upstream.json()
            return {
                **base,
                "status": "healthy",
                "ai": ai_status,
            }
        return {**base, "ai_status": upstream.status_code}
    except httpx.RequestError as exc:
        logger.warning("AI health check failed: %s", exc)
        return {**base, "ai_error": "unreachable"}


@app.get("/health")
async def health(request: Request):
    return await health_check(request)


@app.post("/api/v1/images/upload")
async def upload_image(request: Request):
    return await proxy_upload(request)


@app.delete("/api/v1/images/sessions/{session_id}")
async def destroy_session(session_id: str, request: Request):
    return await proxy_request(request, "DELETE", f"/api/v1/images/sessions/{session_id}")


@app.get("/api/v1/images/{session_id}/preview")
async def image_preview(session_id: str, request: Request):
    return await proxy_request(request, "GET", f"/api/v1/images/{session_id}/preview")


@app.get("/api/v1/images/{session_id}/thumbnail/{object_id}")
async def object_thumbnail(session_id: str, object_id: str, request: Request):
    return await proxy_request(
        request,
        "GET",
        f"/api/v1/images/{session_id}/thumbnail/{object_id}",
    )


@app.get("/api/v1/images/{session_id}/mask/combined")
async def combined_mask(session_id: str, request: Request):
    return await proxy_request(request, "GET", f"/api/v1/images/{session_id}/mask/combined")


@app.get("/api/v1/images/{session_id}/mask/{object_id}")
async def object_mask(session_id: str, object_id: str, request: Request):
    return await proxy_request(request, "GET", f"/api/v1/images/{session_id}/mask/{object_id}")


@app.get("/api/v1/images/{session_id}/result")
async def result(session_id: str, request: Request):
    return await proxy_request(request, "GET", f"/api/v1/images/{session_id}/result")


@app.get("/api/v1/images/{session_id}/download")
async def download(session_id: str, request: Request):
    return await proxy_request(
        request,
        "GET",
        f"/api/v1/images/{session_id}/download",
        params=request.query_params,
    )


@app.post("/api/v1/detection/{image_id}")
async def detect_objects(image_id: str, request: Request):
    return await proxy_request(
        request,
        "POST",
        f"/api/v1/detection/{image_id}",
        content=await request.body(),
    )


@app.post("/api/v1/segmentation/{image_id}")
async def segment_objects(image_id: str, request: Request):
    return await proxy_request(
        request,
        "POST",
        f"/api/v1/segmentation/{image_id}",
        content=await request.body(),
    )


@app.post("/api/v1/segmentation/{image_id}/prompt")
async def segment_with_prompt(image_id: str, request: Request):
    return await proxy_request(
        request,
        "POST",
        f"/api/v1/segmentation/{image_id}/prompt",
        content=await request.body(),
    )


@app.post("/api/v1/segmentation/{image_id}/merge")
async def merge_regions(image_id: str, request: Request):
    return await proxy_request(
        request,
        "POST",
        f"/api/v1/segmentation/{image_id}/merge",
        content=await request.body(),
    )


@app.post("/api/v1/segmentation/{image_id}/preview")
async def preview_regions(image_id: str, request: Request):
    return await proxy_request(
        request,
        "POST",
        f"/api/v1/segmentation/{image_id}/preview",
        content=await request.body(),
    )


@app.post("/api/v1/background/remove/{image_id}")
async def remove_background(image_id: str, request: Request):
    return await proxy_request(
        request,
        "POST",
        f"/api/v1/background/remove/{image_id}",
        content=await request.body(),
    )


@app.get("/api/v1/processing/{processing_id}/logs")
async def processing_logs(processing_id: str, request: Request):
    return await proxy_request(request, "GET", f"/api/v1/processing/{processing_id}/logs")


@app.delete("/api/v1/processing/{processing_id}/logs")
async def clear_processing_logs(processing_id: str, request: Request):
    return await proxy_request(request, "DELETE", f"/api/v1/processing/{processing_id}/logs")


@app.get("/api/v1/processing/{processing_id}/events")
async def processing_events(processing_id: str, request: Request):
    return await proxy_event_stream(request, f"/api/v1/processing/{processing_id}/events")


@app.get("/api/v1/models/status")
async def model_status(request: Request):
    return await proxy_request(request, "GET", "/api/v1/models/status")
