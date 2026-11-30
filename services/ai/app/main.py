import logging
import os
import platform
from contextlib import asynccontextmanager

import torch
from fastapi import Depends, FastAPI, Response

from app.core.auth import require_internal_token
from app.core.config import settings
from app.core.model_loader import model_registry
from app.core.session_manager import session_manager
from app.api.routes import upload, detection, segmentation, background, images, processing, models

logging.basicConfig(
    level=getattr(logging, settings.LOG_LEVEL.upper(), logging.INFO),
    format="%(asctime)s - [%(levelname)s] - %(name)s - %(message)s",
)
logger = logging.getLogger("smart_background_remover")


@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Starting %s v%s (Zero Permanent Storage Mode)", settings.APP_NAME, settings.APP_VERSION)
    logger.info(
        "Runtime diagnostic: python=%s implementation=%s torch=%s cuda_available=%s device=%s",
        platform.python_version(),
        platform.python_implementation(),
        torch.__version__,
        torch.cuda.is_available(),
        settings.DEVICE,
    )
    for key, path in settings.checkpoint_paths().items():
        logger.info("Configured %s checkpoint: %s (exists=%s)", key, path, path.exists())
    settings.ensure_directories()

    if settings.MODEL_INIT_BACKGROUND:
        logger.info("Scheduling model initialization in the background.")
        model_registry.start_background_initialization()
    else:
        logger.info("Running synchronous model initialization.")
        model_registry.initialize_models()

    yield

    logger.info("Purging all remaining ephemeral sessions on shutdown.")
    for sid in list(session_manager._sessions.keys()):
        session_manager.cleanup_session(sid)
    logger.info("Server shutdown complete.")


app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description="Privacy-First AI Background Removal API (Strict Zero Permanent Storage Policy).",
    lifespan=lifespan,
)

internal_auth = [Depends(require_internal_token)]

app.include_router(upload.router, prefix="/api/v1", dependencies=internal_auth)
app.include_router(images.router, prefix="/api/v1", dependencies=internal_auth)
app.include_router(detection.router, prefix="/api/v1", dependencies=internal_auth)
app.include_router(segmentation.router, prefix="/api/v1", dependencies=internal_auth)
app.include_router(background.router, prefix="/api/v1", dependencies=internal_auth)
app.include_router(processing.router, prefix="/api/v1", dependencies=internal_auth)
app.include_router(models.router, prefix="/api/v1", dependencies=internal_auth)


@app.get("/health", tags=["Health"])
async def health_check():
    return {
        "status": "healthy",
        "app_name": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "python_version": platform.python_version(),
        "torch_version": torch.__version__,
        "cuda_available": torch.cuda.is_available(),
        "privacy_policy": "Zero Permanent Storage (Strict in-memory ephemeral sessions)",
    }


@app.get("/ready", tags=["Health"], dependencies=internal_auth)
async def readiness_check(response: Response):
    status = model_registry.get_status()
    response.status_code = 200 if status["ready"] else 503
    return status


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "app.main:app",
        host="0.0.0.0",
        port=int(os.environ.get("PORT", "8000")),
        reload=False,
    )
