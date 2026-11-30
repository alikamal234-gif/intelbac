from typing import Optional
from pydantic_settings import BaseSettings, SettingsConfigDict
from pydantic import Field
from pathlib import Path
import tempfile
import torch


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
    
    # Model 1: YOLO26x-Seg Configuration
    YOLO_MODEL_NAME: str = "yolov8x-seg.pt"
    YOLO_WEIGHTS_PATH: str = "weights/yolov8x-seg.pt"
    YOLO_CONFIDENCE_THRESHOLD: float = 0.35
    YOLO_IOU_THRESHOLD: float = 0.45
    
    # Model 2: SAM 2 Large Configuration
    SAM2_MODEL_CONFIG: str = "configs/sam2/sam2_hiera_l.yaml"
    SAM2_CHECKPOINT_PATH: str = "weights/sam2_hiera_large.pt"
    
    # Model 3: BRIA RMBG 2.0 Configuration
    BRIA_MODEL_ID: str = "briaai/RMBG-2.0"
    BRIA_MODEL_REVISION: str = "6a88d6a65119856a743be87ec1e6bee6f08e1f93"
    BRIA_CHECKPOINT_PATH: str = "weights/rmbg-2.0"
    HF_TOKEN: Optional[str] = None
    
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
        
    def ensure_directories(self) -> None:
        """Create ephemeral temp and weights directories if they don't exist."""
        self.EPHEMERAL_TEMP_DIR.mkdir(parents=True, exist_ok=True)
        self.WEIGHTS_DIR.mkdir(parents=True, exist_ok=True)

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )


settings = Settings()
settings.ensure_directories()
