import re
from pathlib import Path

import app.main as gateway_main

REQUIRED_ROUTES = [
    "/images/upload",
    "/images/sessions/{session_id}",
    "/images/{session_id}/preview",
    "/images/{session_id}/thumbnail/{object_id}",
    "/images/{session_id}/mask/combined",
    "/images/{session_id}/mask/{object_id}",
    "/images/{session_id}/result",
    "/images/{session_id}/download",
    "/detection/{image_id}",
    "/segmentation/{image_id}",
    "/segmentation/{image_id}/prompt",
    "/segmentation/{image_id}/merge",
    "/segmentation/{image_id}/preview",
    "/background/remove/{image_id}",
    "/processing/{processing_id}/logs",
    "/processing/{processing_id}/events",
    "/models/status",
]


def test_public_routes_exist_with_and_without_api_prefix():
    paths = {route.path for route in gateway_main.app.routes}
    for path in REQUIRED_ROUTES:
        assert path in paths
        assert f"/api/v1{path}" in paths


def test_gateway_has_no_ml_imports_or_requirements():
    package_root = Path(gateway_main.__file__).resolve().parent
    source = "\n".join(
        path.read_text(encoding="utf-8") for path in package_root.rglob("*.py")
    )
    forbidden = ("torch", "ultralytics", "sam2", "transformers", "kornia")
    pattern = r"(?m)^\s*(?:from|import)\s+(?:" + "|".join(forbidden) + r")\b"
    assert re.search(pattern, source) is None

    requirements = (package_root.parent / "requirements.txt").read_text(encoding="utf-8")
    for module in forbidden:
        assert module not in requirements
