from fastapi import Depends, FastAPI
from fastapi.testclient import TestClient

from app.core.auth import require_internal_token


def build_app() -> FastAPI:
    app = FastAPI()

    @app.get("/protected", dependencies=[Depends(require_internal_token)])
    async def protected():
        return {"ok": True}

    return app


def test_missing_token_is_rejected(monkeypatch):
    monkeypatch.setenv("AI_SERVICE_TOKEN", "secret")
    client = TestClient(build_app())
    assert client.get("/protected").status_code == 401


def test_wrong_token_is_rejected(monkeypatch):
    monkeypatch.setenv("AI_SERVICE_TOKEN", "secret")
    client = TestClient(build_app())
    response = client.get("/protected", headers={"Authorization": "Bearer wrong"})
    assert response.status_code == 401


def test_correct_token_is_accepted(monkeypatch):
    monkeypatch.setenv("AI_SERVICE_TOKEN", "secret")
    client = TestClient(build_app())
    response = client.get("/protected", headers={"Authorization": "Bearer secret"})
    assert response.status_code == 200
    assert response.json() == {"ok": True}


def test_missing_configuration_is_rejected(monkeypatch):
    monkeypatch.delenv("AI_SERVICE_TOKEN", raising=False)
    client = TestClient(build_app())
    response = client.get("/protected", headers={"Authorization": "Bearer anything"})
    assert response.status_code == 503
