import hashlib
import time
from types import SimpleNamespace

from fastapi.testclient import TestClient

import app.main as ai_main
from app.core.config import settings
from app.core.model_loader import ModelRegistry
from app.utils.checkpoints import validate_checkpoint


def test_background_initialization_is_non_blocking_and_single_shot(monkeypatch):
    registry = ModelRegistry()
    calls = []

    def load(key, result):
        def loader():
            calls.append(key)
            registry._set_status(key, result, "done")
        return loader

    monkeypatch.setattr(registry, "_load_yolo", load("yolo", "ready"))
    monkeypatch.setattr(registry, "_load_sam2", load("sam2", "ready"))
    monkeypatch.setattr(registry, "_load_bria", load("bria", "failed"))
    monkeypatch.setattr(
        registry,
        "health_check",
        lambda key: registry.model_status[key]["status"] == "ready",
    )

    started = time.monotonic()
    assert registry.start_background_initialization() is True
    assert time.monotonic() - started < 0.5
    assert registry.start_background_initialization() is False

    assert registry._init_thread is not None
    registry._init_thread.join(timeout=5)
    assert calls == ["yolo", "sam2", "bria"]
    assert registry.get_status()["status"] == "ready"


def test_initialization_failure_marks_model_failed_without_raising(monkeypatch):
    registry = ModelRegistry()

    def failing_loader():
        raise RuntimeError("bad checkpoint")

    monkeypatch.setattr(registry, "_load_yolo", failing_loader)
    monkeypatch.setattr(registry, "_load_sam2", lambda: None)
    monkeypatch.setattr(registry, "_load_bria", lambda: None)

    registry.initialize_models()

    status = registry.get_status()
    assert status["status"] == "failed"
    assert status["ready"] is False
    assert status["models"]["yolo"]["status"] == "failed"


def test_checkpoint_paths_resolve_against_weights_dir(monkeypatch, tmp_path):
    monkeypatch.setattr(settings, "WEIGHTS_DIR", tmp_path)
    monkeypatch.setattr(settings, "SAM2_CHECKPOINT_PATH", "weights/sam2_hiera_large.pt")
    monkeypatch.setattr(settings, "BRIA_CHECKPOINT_PATH", "weights/rmbg-2.0")

    assert settings.yolo_checkpoint_file == tmp_path / "yolov8x-seg.pt"
    assert settings.sam2_checkpoint_file == tmp_path / "sam2_hiera_large.pt"
    assert settings.bria_checkpoint_file == tmp_path / "rmbg-2.0"


def test_lifespan_schedules_background_initialization(monkeypatch):
    calls = []
    registry = SimpleNamespace(
        start_background_initialization=lambda: calls.append("background") or True,
        initialize_models=lambda: calls.append("sync"),
        get_status=lambda: {"status": "loading", "ready": False},
    )
    monkeypatch.setattr(ai_main, "model_registry", registry)
    monkeypatch.setattr(ai_main.settings, "MODEL_INIT_BACKGROUND", True)

    with TestClient(ai_main.app) as client:
        assert client.get("/health").status_code == 200

    assert calls == ["background"]


def test_ready_endpoint_returns_503_while_models_are_loading(monkeypatch):
    status = {
        "status": "loading",
        "ready": False,
        "required_models": ["yolo", "sam2"],
        "models": {},
    }
    monkeypatch.setattr(ai_main, "model_registry", SimpleNamespace(get_status=lambda: status))
    client = TestClient(ai_main.app, headers={"Authorization": "Bearer test-token"})

    response = client.get("/ready")

    assert response.status_code == 503
    assert response.json()["status"] == "loading"


def test_checkpoint_validation_requires_readable_non_empty_file(tmp_path):
    missing = validate_checkpoint(tmp_path / "missing.pt")
    assert missing.ok is False
    assert "missing" in missing.reason.lower()

    empty = tmp_path / "empty.pt"
    empty.write_bytes(b"")
    assert validate_checkpoint(empty).ok is False

    valid = tmp_path / "valid.pt"
    valid.write_bytes(b"checkpoint")
    digest = hashlib.sha256(b"checkpoint").hexdigest()

    assert validate_checkpoint(valid, digest).ok is True
    assert validate_checkpoint(valid, "deadbeef").ok is False
    assert validate_checkpoint(valid, require_sha256=True).ok is False
