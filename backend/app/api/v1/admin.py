"""Protected administrative analytics and operational overview endpoints."""

from __future__ import annotations

from datetime import datetime, timezone

from fastapi import APIRouter, Depends

from app.api.v1.deps import get_provider_registry
from app.core.database import get_db_session
from app.middleware.auth import AuthenticatedUser, require_admin
from app.providers.registry import ProviderRegistry
from app.repositories.ridewise_repo import RideWiseRepository
from app.schemas.api import AdminOverviewSchema, ProviderStatusSummarySchema
from app.schemas.common import IntegrationStatus

router = APIRouter(prefix="/admin", tags=["admin"])


@router.get(
    "/overview",
    response_model=AdminOverviewSchema,
    summary="Admin analytics and provider distribution overview",
)
async def get_admin_overview(
    admin_user: AuthenticatedUser = Depends(require_admin),
    registry: ProviderRegistry = Depends(get_provider_registry),
    session=Depends(get_db_session),
) -> AdminOverviewSchema:
    now = datetime.now(timezone.utc)
    provider_statuses = [
        ProviderStatusSummarySchema(
            provider=adapter.provider_id,
            displayName=adapter.display_name,
            integrationStatus=adapter.get_integration_status(),
            fareApiAvailable=adapter.get_integration_status() == IntegrationStatus.LIVE_API,
            deepLinkSupported=True,
            supportedCategories=adapter.get_supported_categories(),
            lastCheckedAt=now,
        )
        for adapter in registry.all()
    ]
    repo = RideWiseRepository(session)
    await repo.record_admin_audit(
        actor_user_id=admin_user.id,
        action="VIEW_ADMIN_OVERVIEW",
        target_resource="admin_dashboard",
    )
    return await repo.get_admin_overview(provider_statuses)
