import json
from datetime import datetime, timezone
from typing import Any, Optional

import httpx
from fastapi import Request, Response
from fastapi.responses import JSONResponse, StreamingResponse

from .core.config import settings

_HOP_BY_HOP_HEADERS = {
    "connection",
    "content-length",
    "content-encoding",
    "content-type",
    "keep-alive",
    "proxy-authenticate",
    "proxy-authorization",
    "te",
    "trailer",
    "transfer-encoding",
    "upgrade",
}
_DROP_REQUEST_HEADERS = {
    "authorization",
    "cookie",
    "connection",
    "content-length",
    "host",
    "accept-encoding",
}


def create_client(timeout: httpx.Timeout) -> httpx.AsyncClient:
    return httpx.AsyncClient(timeout=timeout)


def request_timeout() -> httpx.Timeout:
    return httpx.Timeout(settings.AI_REQUEST_TIMEOUT_SECONDS, connect=10.0)


def stream_timeout() -> httpx.Timeout:
    return httpx.Timeout(connect=10.0, read=None, write=30.0, pool=10.0)


def upstream_url(path: str) -> str:
    return f"{settings.AI_SERVICE_URL.rstrip('/')}{path}"


def encode_json(payload: Any) -> bytes:
    return json.dumps(payload, separators=(",", ":")).encode("utf-8")


def internal_headers(request: Optional[Request], extra: Optional[dict[str, str]] = None) -> dict[str, str]:
    headers: dict[str, str] = {}
    if request is not None:
        for key, value in request.headers.items():
            if key.lower() not in _DROP_REQUEST_HEADERS:
                headers[key] = value
    headers["Authorization"] = f"Bearer {settings.AI_SERVICE_TOKEN}"
    if extra:
        headers.update(extra)
    return headers


def to_response(upstream: httpx.Response) -> Response:
    headers = {
        key: value
        for key, value in upstream.headers.items()
        if key.lower() not in _HOP_BY_HOP_HEADERS
    }
    return Response(
        content=upstream.content,
        status_code=upstream.status_code,
        media_type=upstream.headers.get("content-type"),
        headers=headers,
    )


def error_response(status_code: int, detail: str) -> JSONResponse:
    return JSONResponse(status_code=status_code, content={"detail": detail})


async def proxy_request(
    request: Request,
    method: str,
    path: str,
    *,
    params: Any = None,
    content: Optional[bytes] = None,
    files: Optional[dict[str, Any]] = None,
    extra_headers: Optional[dict[str, str]] = None,
) -> Response:
    headers = internal_headers(request, extra_headers)
    try:
        async with create_client(request_timeout()) as client:
            upstream = await client.request(
                method,
                upstream_url(path),
                params=params,
                content=content,
                files=files,
                headers=headers,
            )
    except httpx.TimeoutException:
        return error_response(504, "The AI service timed out.")
    except httpx.RequestError:
        return error_response(502, "The AI service is unreachable.")
    return to_response(upstream)


async def proxy_upload(request: Request) -> Response:
    try:
        form = await request.form()
    except Exception:
        return error_response(400, "Malformed upload request.")

    upload = form.get("file")
    if upload is None or not hasattr(upload, "read") or not hasattr(upload, "filename"):
        return error_response(400, "Missing image file under the 'file' field.")

    filename = upload.filename or "image"
    extension = filename.rsplit(".", 1)[-1].lower() if "." in filename else ""
    if extension not in settings.allowed_extensions:
        return error_response(
            400,
            f"Unsupported file format '{extension}'. Allowed: {', '.join(settings.allowed_extensions)}",
        )

    content = await upload.read()
    max_bytes = settings.MAX_IMAGE_SIZE_MB * 1024 * 1024
    if len(content) > max_bytes:
        return error_response(
            400,
            f"File exceeds maximum allowed size of {settings.MAX_IMAGE_SIZE_MB}MB.",
        )

    files = {
        "file": (
            filename,
            content,
            getattr(upload, "content_type", None) or "application/octet-stream",
        )
    }
    return await proxy_request(request, "POST", "/api/v1/images/upload", files=files)


def log_event(message: str) -> bytes:
    event = {
        "processing_id": "gateway",
        "timestamp": datetime.now(timezone.utc).isoformat(timespec="milliseconds"),
        "stage": "gateway",
        "model": "System",
        "status": "ERROR",
        "message": message,
        "duration_ms": None,
        "detail": None,
    }
    return f"event: log\ndata: {json.dumps(event, separators=(',', ':'))}\n\n".encode("utf-8")


async def proxy_event_stream(request: Request, path: str) -> StreamingResponse:
    client = create_client(stream_timeout())
    headers = internal_headers(request, {"Accept": "text/event-stream"})

    async def event_stream():
        try:
            async with client:
                async with client.stream(
                    "GET",
                    upstream_url(path),
                    params=request.query_params,
                    headers=headers,
                ) as upstream:
                    if upstream.status_code != 200:
                        yield log_event("The AI service rejected the log stream.")
                        return
                    async for chunk in upstream.aiter_raw():
                        yield chunk
        except httpx.TimeoutException:
            yield log_event("The AI service timed out while streaming logs.")
        except httpx.RequestError:
            yield log_event("The AI service is unreachable.")

    return StreamingResponse(
        event_stream(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache, no-transform",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )
