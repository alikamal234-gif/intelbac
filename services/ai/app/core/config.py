import logging
import tempfile
from pathlib import Path
from typing import Optional

import torch
from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict

logger = logging.getLogger(__name__)


def _resolve_base_dir() -> Path:
    app_dir = Path(__file__).resolve().parent.parent.parent
    candidates = [app_dir, app_dir.parent.parent, app_dir.parent.parent / "backend"]
    for candidate in candidates:
        if (candidate / "weights" / "yolov8x-seg.pt").exists():
            return candidate
    return app_dir


_RESOLVED_BASE_DIR = _resolve_base_dir()


class Settings(BaseSettings):
    """Application Settings and Environment Configuration (Ephemeral & Privacy First)."""
    
    # Project Identity
    APP_NAME: str = "Smart Background Remover AI"
    APP_VERSION: str = "1.0.0"
    ENVIRONMENT: str = "development"
    DEBUG: bool = True
    LOG_LEVEL: str = "INFO"
    
    # Networking
    BACKEND_HOST: str = "0.0.0.0"
    BACKEND_PORT: int = 8000
    FRONTEND_PORT: int = 3000
    ALLOWED_ORIGINS: str = "http://localhost:3000,http://127.0.0.1:3000"
    
    # Base paths
    BASE_DIR: Path = _RESOLVED_BASE_DIR
    WEIGHTS_DIR: Path = _RESOLVED_BASE_DIR / "weights"
    
    # Privacy & Ephemeral Session Storage (Zero Permanent Storage)
    # Temporary directory created in OS temp storage, automatically cleared
    EPHEMERAL_TEMP_DIR: Path = Path(tempfile.gettempdir()) / "smart_bg_remover_ephemeral"
    SESSION_TTL_MINUTES: int = 10
    AUTO_DELETE_ON_DOWNLOAD: bool = True
    
    # AI Device & Precision
    DEVICE: str = Field(default_factory=lambda: "cuda" if torch.cuda.is_available() else "cpu")
    HALF_PRECISION: bool = False
    MODEL_INIT_BACKGROUND: bool = True
    MODEL_INIT_TIMEOUT_SECONDS: int = 900
    REQUIRED_MODELS: str = "yolo,sam2"
    RUN_MODEL_SMOKE_TESTS: bool = False
    
    # Model 1: YOLO26x-Seg Configuration
    YOLO_MODEL_NAME: str = "yolov8x-seg.pt"
    YOLO_WEIGHTS_PATH: str = "weights/yolov8x-seg.pt"
    YOLO_WEIGHTS_SHA256: Optional[str] = None
    YOLO_CONFIDENCE_THRESHOLD: float = 0.35
    YOLO_IOU_THRESHOLD: float = 0.45
    
    # Model 2: SAM 2 Large Configuration
    SAM2_MODEL_CONFIG: str = "configs/sam2/sam2_hiera_l.yaml"
    SAM2_CHECKPOINT_PATH: str = "weights/sam2_hiera_large.pt"
    SAM2_CHECKPOINT_SHA256: Optional[str] = None
    
    # Model 3: BRIA RMBG 2.0 Configuration
    BRIA_MODEL_ID: str = "briaai/RMBG-2.0"
    BRIA_MODEL_REVISION: str = "6a88d6a65119856a743be87ec1e6bee6f08e1f93"
    BRIA_CHECKPOINT_PATH: str = "weights/rmbg-2.0"
    BRIA_LICENSE_ACCEPTED: bool = False
    HF_TOKEN: Optional[str] = None
    REQUIRE_WEIGHT_SHA256: bool = False
    
    # Image Constraints
    MAX_IMAGE_SIZE_MB: int = 25
    MAX_IMAGE_DIMENSION: int = 4096
    ALLOWED_EXTENSIONS: str = "jpg,jpeg,png,webp"
    
    @property
    def cors_origins(self) -> list[str]:
        return [origin.strip() for origin in self.ALLOWED_ORIGINS.split(",") if origin.strip()]
        
    @property
    def allowed_extensions(self) -> list[str]:
        return [ext.strip().lower() for ext in self.ALLOWED_EXTENSIONS.split(",") if ext.strip()]

    @property
    def required_model_keys(self) -> list[str]:
        return [item.strip().lower() for item in self.REQUIRED_MODELS.split(",") if item.strip()]

    @property
    def yolo_checkpoint_file(self) -> Path:
        return self.WEIGHTS_DIR / self.YOLO_MODEL_NAME

    @staticmethod
    def _resolve_weight_path(configured: str, weights_dir: Path, base_dir: Path) -> Path:
        path = Path(configured)
        if path.is_absolute():
            return path
        parts = path.parts
        if parts and parts[0] == "weights":
            return weights_dir / Path(*parts[1:])
        return base_dir / path

    @property
    def sam2_checkpoint_file(self) -> Path:
        return self._resolve_weight_path(
            self.SAM2_CHECKPOINT_PATH,
            self.WEIGHTS_DIR,
            self.BASE_DIR,
        )

    @property
    def bria_checkpoint_file(self) -> Path:
        return self._resolve_weight_path(
            self.BRIA_CHECKPOINT_PATH,
            self.WEIGHTS_DIR,
            self.BASE_DIR,
        )

    def checkpoint_paths(self) -> dict[str, Path]:
        return {
            "yolo": self.yolo_checkpoint_file,
            "sam2": self.sam2_checkpoint_file,
            "bria": self.bria_checkpoint_file,
        }
        
    def ensure_directories(self) -> None:
        for directory in (self.EPHEMERAL_TEMP_DIR, self.WEIGHTS_DIR):
            try:
                directory.mkdir(parents=True, exist_ok=True)
            except OSError as exc:
                logger.warning("Could not create directory %s: %s", directory, exc)

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )


settings = Settings()
settings.ensure_directories()
