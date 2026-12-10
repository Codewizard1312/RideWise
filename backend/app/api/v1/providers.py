"""Provider metadata and integration status endpoints."""

from __future__ import annotations

from datetime import datetime, timezone

from fastapi import APIRouter, Depends

from app.api.v1.deps import get_provider_registry
from app.providers.common import BaseConfigurableProviderAdapter
from app.providers.registry import ProviderRegistry
from app.schemas.api import ProviderInfoSchema, ProviderStatusSummarySchema
from app.schemas.common import IntegrationStatus

router = APIRouter(prefix="/providers", tags=["providers"])


@router.get("", response_model=dict[str, list[ProviderInfoSchema]], summary="List supported providers")
async def list_providers(
    registry: ProviderRegistry = Depends(get_provider_registry),
) -> dict[str, list[ProviderInfoSchema]]:
    providers = []
    for adapter in registry.all():
        supports_route = (
            adapter.supports_route_deep_link
            if isinstance(adapter, BaseConfigurableProviderAdapter)
            else False
        )
        website = (
            adapter.official_website
            if isinstance(adapter, BaseConfigurableProviderAdapter)
            else "https://ridewise.in"
        )
        providers.append(
            ProviderInfoSchema(
                provider=adapter.provider_id,
                displayName=adapter.display_name,
                integrationStatus=adapter.get_integration_status(),
                supportedCategories=adapter.get_supported_categories(),
                supportsDeepLink=True,
                supportsRouteDeepLink=supports_route,
                officialWebsite=website,
            )
        )
    return {"providers": providers}


@router.get(
    "/status",
    response_model=dict[str, list[ProviderStatusSummarySchema]],
    summary="Get real-time provider adapter status",
)
async def get_providers_status(
    registry: ProviderRegistry = Depends(get_provider_registry),
) -> dict[str, list[ProviderStatusSummarySchema]]:
    now = datetime.now(timezone.utc)
    summaries = []
    for adapter in registry.all():
        status_val = adapter.get_integration_status()
        summaries.append(
            ProviderStatusSummarySchema(
                provider=adapter.provider_id,
                displayName=adapter.display_name,
                integrationStatus=status_val,
                fareApiAvailable=status_val == IntegrationStatus.LIVE_API,
                deepLinkSupported=True,
                supportedCategories=adapter.get_supported_categories(),
                lastCheckedAt=now,
                message=(
                    "Authorized API connected."
                    if status_val == IntegrationStatus.LIVE_API
                    else "Official booking links active (DEMO quotes enabled in dev)."
                    if status_val == IntegrationStatus.LINK_ONLY
                    else "Provider temporarily unavailable."
                ),
            )
        )
    return {"providers": summaries}
