"""Application settings loaded from environment variables."""

import os
from functools import lru_cache
from typing import Literal

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


IntegrationMode = Literal["LIVE_API", "LINK_ONLY", "MOCK", "UNAVAILABLE"]


def _default_database_url() -> str:
    if os.getenv("VERCEL"):
        return "sqlite:////tmp/ridewise_local.db"
    return "sqlite:///./ridewise_local.db"


class Settings(BaseSettings):
    """Typed runtime configuration for the RideWise backend."""

    model_config = SettingsConfigDict(
        env_file=(".env", "../.env"),
        env_file_encoding="utf-8",
        extra="ignore",
        case_sensitive=False,
    )

    app_env: Literal["development", "staging", "production", "test"] = "development"
    app_name: str = "RideWise"
    app_version: str = "0.1.0"
    default_market: str = "IN"
    default_city: str = "Delhi NCR"
    default_currency: str = "INR"

    backend_host: str = "0.0.0.0"
    backend_port: int = 8000
    log_level: str = "INFO"
    cors_origins: str = "http://localhost:3000,http://localhost:8081"
    request_timeout_seconds: float = Field(default=10.0, gt=0.0, le=60.0)
    provider_timeout_seconds: float = Field(default=3.5, gt=0.1, le=30.0)
    rate_limit_guest_per_min: int = Field(default=20, ge=1)
    rate_limit_user_per_min: int = Field(default=60, ge=1)

    database_url: str = Field(default_factory=_default_database_url)
    redis_url: str = ""
    supabase_url: str = ""
    supabase_anon_key: str = ""
    supabase_service_role_key: str = ""
    supabase_jwt_secret: str = "dev-insecure-jwt-secret-change-in-prod"
    allow_dev_auth_fallback: bool = True

    google_maps_server_api_key: str = ""

    enable_demo_quotes: bool = True
    uber_integration_mode: IntegrationMode = "LINK_ONLY"
    uber_client_id: str = ""
    uber_client_secret: str = ""
    uber_server_token: str = ""

    ola_integration_mode: IntegrationMode = "LINK_ONLY"
    ola_app_token: str = ""
    ola_api_key: str = ""

    rapido_integration_mode: IntegrationMode = "LINK_ONLY"
    rapido_api_key: str = ""

    @property
    def cors_origin_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]


@lru_cache
def get_settings() -> Settings:
    """Return cached Settings instance."""
    return Settings()
