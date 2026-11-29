from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    APP_NAME: str = "Intellbac API Gateway"
    APP_VERSION: str = "1.0.0"
    ENVIRONMENT: str = "development"
    DEBUG: bool = False
    LOG_LEVEL: str = "INFO"
    BACKEND_HOST: str = "0.0.0.0"
    BACKEND_PORT: int = 8000
    ALLOWED_ORIGINS: str = "http://localhost:3000,http://127.0.0.1:3000"
    AI_SERVICE_URL: str = "http://ai:8000"
    AI_SERVICE_TOKEN: str = ""
    AI_REQUEST_TIMEOUT_SECONDS: float = Field(default=300.0, gt=0)
    AI_HEALTH_TIMEOUT_SECONDS: float = Field(default=3.0, gt=0)
    MAX_IMAGE_SIZE_MB: int = Field(default=25, gt=0)
    ALLOWED_EXTENSIONS: str = "jpg,jpeg,png,webp"

    @property
    def cors_origins(self) -> list[str]:
        return [origin.strip() for origin in self.ALLOWED_ORIGINS.split(",") if origin.strip()]

    @property
    def allowed_extensions(self) -> list[str]:
        return [ext.strip().lower() for ext in self.ALLOWED_EXTENSIONS.split(",") if ext.strip()]

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")


settings = Settings()
