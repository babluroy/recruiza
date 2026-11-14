from typing import Any, Dict, List, Optional, Union
from pydantic import AnyHttpUrl, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    PROJECT_NAME: str = "AI HR Recruiter Service"
    API_V1_STR: str = "/api/v1"
    ENVIRONMENT: str = "development"
    DEBUG: bool = True
    HOST: str = "0.0.0.0"
    PORT: int = 8000

    # BullMQ / Redis configuration
    BULLMQ_HOST: str = "localhost"
    BULLMQ_PORT: int = 6379
    REDIS_HOST: str = "localhost"
    REDIS_PORT: int = 6379
    BULLMQ_APPLICATIONS_QUEUE: str = "screening-processing,process-screening"
    BULLMQ_CONCURRENCY: int = 5
    BULLMQ_WORKER_ENABLED: bool = True

    # Backend API configuration for reporting screening results
    BACKEND_BASE_URL: str = "http://localhost:5001"
    BACKEND_API_BASE_URL: Optional[str] = None
    INTERNAL_API_KEY: Optional[str] = None

    # Static/mock AI screening configuration (avoids calling OpenAI API in local environment)
    USE_STATIC_SCREENING: Optional[bool] = None

    def get_screening_callback_url(self, application_id: Any) -> str:
        """Constructs the target callback URL for saving AI screening results."""
        if self.BACKEND_API_BASE_URL:
            base = self.BACKEND_API_BASE_URL.rstrip("/")
        else:
            base = f"{self.BACKEND_BASE_URL.rstrip('/')}/api/job-applications"

        if not base.endswith("/api/job-applications") and "/api/job-applications" not in base:
            base = f"{base}/api/job-applications"

        return f"{base.rstrip('/')}/{application_id}/ai-screening-result"

    CORS_ORIGINS: List[Union[str, AnyHttpUrl]] = [
        "http://localhost:3000",
        "http://localhost:5173",
        "http://localhost:8000",
    ]

    @field_validator("CORS_ORIGINS", mode="before")
    @classmethod
    def assemble_cors_origins(cls, v: Union[str, List[str]]) -> Union[List[str], str]:
        if isinstance(v, str) and not v.startswith("["):
            return [i.strip() for i in v.split(",")]
        elif isinstance(v, (list, str)):
            return v
        raise ValueError(v)

    @property
    def bullmq_config(self) -> Dict[str, Any]:
        return {
            "host": self.BULLMQ_HOST,
            "port": self.BULLMQ_PORT,
        }

    @property
    def BULLMQ_CONFIG(self) -> Dict[str, Any]:
        return self.bullmq_config

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="ignore",
    )


settings = Settings()
