import sys
from pathlib import Path

_ROOT = Path(__file__).resolve().parent
_SERVICE_PATHS = {
    "services/gateway": _ROOT / "services" / "gateway",
    "services/ai": _ROOT / "services" / "ai",
}


def pytest_collectstart(collector):
    path = getattr(collector, "path", None) or getattr(collector, "fspath", None)
    if path is None:
        return

    normalized = str(path).replace("\\", "/")
    app_root = None
    for prefix, candidate in _SERVICE_PATHS.items():
        if f"/{prefix}/" in normalized:
            app_root = candidate
            break
    if app_root is None:
        return

    for name in [name for name in sys.modules if name == "app" or name.startswith("app.")]:
        del sys.modules[name]

    root = str(app_root)
    if root in sys.path:
        sys.path.remove(root)
    sys.path.insert(0, root)
