"""Health check endpoint verifying service and database connectivity."""

from datetime import datetime, timezone

from fastapi import APIRouter, Depends

from app.core.config import Settings, get_settings
from app.core.database import get_db_manager
from app.schemas.common import HealthResponse

router = APIRouter(tags=["health"])


@router.get("/health", response_model=HealthResponse, summary="Service health check")
async def get_health(settings: Settings = Depends(get_settings)) -> HealthResponse:
    """Return service liveness, database connectivity, and version metadata."""
    db_ok = await get_db_manager(settings).check_connection()
    return HealthResponse(
        status="ok" if db_ok else "degraded",
        service="ridewise-backend",
        version=settings.app_version,
        environment=settings.app_env,
        timestamp=datetime.now(timezone.utc),
    )
