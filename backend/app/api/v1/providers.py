"""Provider metadata and integration status endpoints."""

from __future__ import annotations

from datetime import datetime, timezone

from fastapi import APIRouter, Depends

from app.api.v1.deps import get_capability_registry, get_provider_registry
from app.providers.capabilities import ProviderCapabilityRegistry
from app.providers.common import BaseConfigurableProviderAdapter
from app.providers.registry import ProviderRegistry
from app.schemas.api import (
    ProviderCapabilitySchema,
    ProviderInfoSchema,
    ProviderStatusSummarySchema,
)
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


@router.get(
    "/capabilities",
    response_model=dict[str, list[ProviderCapabilitySchema]],
    summary="Get truthful journey-transfer & booking capability matrix for each provider",
)
async def get_provider_capabilities(
    cap_registry: ProviderCapabilityRegistry = Depends(get_capability_registry),
) -> dict[str, list[ProviderCapabilitySchema]]:
    items = [
        ProviderCapabilitySchema(
            providerName=cap.provider_name,
            displayName=cap.display_name,
            supportsLiveFares=cap.supports_live_fares,
            supportsPickupPrefill=cap.supports_pickup_prefill,
            supportsDestinationPrefill=cap.supports_destination_prefill,
            supportsVehicleSelection=cap.supports_vehicle_selection,
            supportsAllVehicleView=cap.supports_all_vehicle_view,
            supportsNativeApp=cap.supports_native_app,
            supportsWebBooking=cap.supports_web_booking,
            requiresPartnerApproval=cap.requires_partner_approval,
            integrationStatus=cap.integration_status.value,
            lastVerifiedAt=cap.last_verified_at,
            documentationReference=cap.documentation_reference,
            limitations=cap.limitations,
            supportedCategories=cap.supported_categories,
        )
        for cap in cap_registry.all()
    ]
    return {"providers": items}
