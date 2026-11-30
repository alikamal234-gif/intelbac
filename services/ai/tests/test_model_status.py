import asyncio

import app.api.routes.models as models_route
import app.main as ai_main


class StubRegistry:
    device = "cpu"
    is_initialized = True

    def get_status(self):
        return {
            "status": "ready",
            "device": "cpu",
            "required_models": ["yolo", "sam2"],
            "ready": True,
            "yolo_loaded": True,
            "sam2_loaded": True,
            "bria_loaded": False,
            "is_initialized": True,
            "models": self.get_model_status(),
        }

    def get_model_status(self):
        return {
            "yolo": {"status": "ready"},
            "sam2": {"status": "ready"},
            "bria": {"status": "failed", "detail": "HF token missing"},
        }


def test_model_status_route_is_registered_under_api_v1():
    paths = {route.path for route in ai_main.app.routes}
    assert "/api/v1/models/status" in paths


def test_model_status_reports_actual_readiness(monkeypatch):
    monkeypatch.setattr(models_route, "model_registry", StubRegistry())
    status = asyncio.run(models_route.get_model_status())

    assert status["status"] == "ready"
    assert status["ready"] is True
    assert status["device"] == "cpu"
    assert status["is_initialized"] is True
    assert status["yolo_loaded"] is True
    assert status["sam2_loaded"] is True
    assert status["bria_loaded"] is False
    assert status["models"]["bria"]["status"] == "failed"
    assert status["models"]["bria"]["detail"] == "HF token missing"
