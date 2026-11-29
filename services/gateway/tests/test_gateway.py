import httpx
import pytest
from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse, Response, StreamingResponse
from fastapi.testclient import TestClient

import app.main as gateway_main
import app.proxy as proxy
from app.core.config import settings


def _authorized(request: Request, token: str = "test-token") -> bool:
    return request.headers.get("authorization") == f"Bearer {token}"


def build_upstream() -> FastAPI:
    upstream = FastAPI()

    @upstream.get("/health")
    async def health(request: Request):
        if not _authorized(request):
            return JSONResponse(status_code=401, content={"detail": "Unauthorized"})
        return {"status": "healthy", "models": {"yolo_loaded": True}}

    @upstream.post("/api/v1/images/upload")
    async def upload(request: Request):
        if not _authorized(request):
            return JSONResponse(status_code=401, content={"detail": "Unauthorized"})
        form = await request.form()
        file = form.get("file")
        content = await file.read()
        return {
            "image_id": "image-1",
            "processing_id": "image-1",
            "filename": file.filename,
            "size": len(content),
        }

    @upstream.get("/api/v1/images/image-1/preview")
    async def preview(request: Request):
        if not _authorized(request):
            return JSONResponse(status_code=401, content={"detail": "Unauthorized"})
        return Response(
            content=b"png-bytes",
            media_type="image/png",
            headers={"Cache-Control": "no-store"},
        )

    @upstream.post("/api/v1/detection/image-1")
    async def detect(request: Request):
        if not _authorized(request):
            return JSONResponse(status_code=401, content={"detail": "Unauthorized"})
        return JSONResponse(
            status_code=201,
            content={"echo": (await request.body()).decode("utf-8")},
        )

    @upstream.get("/api/v1/models/status")
    async def models_status(request: Request):
        if not _authorized(request):
            return JSONResponse(status_code=401, content={"detail": "Unauthorized"})
        return {"models": {"yolo_loaded": True}}

    @upstream.get("/api/v1/processing/p1/events")
    async def events(request: Request):
        if not _authorized(request):
            return JSONResponse(status_code=401, content={"detail": "Unauthorized"})

        async def stream():
            yield b"event: log\ndata: {\"processing_id\":\"p1\"}\n\n"
            yield b": keep-alive\n\n"

        return StreamingResponse(stream(), media_type="text/event-stream")

    return upstream


@pytest.fixture()
def gateway_client(monkeypatch):
    upstream = build_upstream()

    def create_client(timeout):
        return httpx.AsyncClient(
            transport=httpx.ASGITransport(app=upstream),
            base_url="http://upstream",
            timeout=timeout,
        )

    monkeypatch.setattr(settings, "AI_SERVICE_URL", "http://upstream")
    monkeypatch.setattr(settings, "AI_SERVICE_TOKEN", "test-token")
    monkeypatch.setattr(proxy, "create_client", create_client)
    monkeypatch.setattr(gateway_main, "create_client", create_client)

    with TestClient(gateway_main.app) as client:
        yield client


def test_health_proxies_ai_status(gateway_client):
    response = gateway_client.get("/health")
    assert response.status_code == 200
    assert response.json()["status"] == "healthy"
    assert response.json()["ai"]["models"]["yolo_loaded"] is True


def test_upload_streams_file_to_ai(gateway_client):
    response = gateway_client.post(
        "/api/v1/images/upload",
        files={"file": ("sample.png", b"image-bytes", "image/png")},
    )
    assert response.status_code == 200
    assert response.json() == {
        "image_id": "image-1",
        "processing_id": "image-1",
        "filename": "sample.png",
        "size": len(b"image-bytes"),
    }


def test_upload_rejects_unsupported_extension(gateway_client):
    response = gateway_client.post(
        "/api/v1/images/upload",
        files={"file": ("sample.exe", b"image-bytes", "application/octet-stream")},
    )
    assert response.status_code == 400
    assert "Unsupported file format" in response.json()["detail"]


def test_binary_response_is_forwarded(gateway_client):
    response = gateway_client.get("/api/v1/images/image-1/preview")
    assert response.status_code == 200
    assert response.content == b"png-bytes"
    assert response.headers["content-type"] == "image/png"
    assert response.headers["cache-control"] == "no-store"


def test_json_body_and_status_are_forwarded(gateway_client):
    response = gateway_client.post(
        "/api/v1/detection/image-1",
        json={"selected_object_ids": ["obj_1"]},
    )
    assert response.status_code == 201
    assert response.json()["echo"] == '{"selected_object_ids":["obj_1"]}'


def test_sse_stream_is_forwarded(gateway_client):
    response = gateway_client.get("/api/v1/processing/p1/events")
    assert response.status_code == 200
    assert response.text.startswith("event: log\ndata: {\"processing_id\":\"p1\"}\n\n")
    assert ": keep-alive" in response.text


def test_upstream_401_is_propagated(gateway_client, monkeypatch):
    monkeypatch.setattr(settings, "AI_SERVICE_TOKEN", "wrong-token")
    response = gateway_client.get("/api/v1/models/status")
    assert response.status_code == 401
