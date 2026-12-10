"""Ride fare comparison and search history endpoints."""

from __future__ import annotations

from datetime import datetime, timezone

from fastapi import APIRouter, Depends, status

from app.api.v1.deps import get_comparison_service, get_provider_registry
from app.core.database import get_db_session
from app.core.errors import AppError
from app.middleware.auth import AuthenticatedUser, get_optional_user, require_user
from app.middleware.rate_limit import enforce_compare_rate_limit
from app.providers.registry import ProviderRegistry
from app.repositories.ridewise_repo import RideWiseRepository
from app.schemas.api import (
    ProviderStatusSummarySchema,
    RideComparisonRequestSchema,
    RideComparisonResponseSchema,
    SearchHistoryItemSchema,
)
from app.schemas.common import IntegrationStatus
from app.services.comparison_engine import FareComparisonService

router = APIRouter(prefix="/rides", tags=["rides"])


@router.post(
    "/compare",
    response_model=RideComparisonResponseSchema,
    summary="Compare ride fares across Uber, Ola, and Rapido",
    dependencies=[Depends(enforce_compare_rate_limit)],
)
async def compare_rides(
    payload: RideComparisonRequestSchema,
    user: AuthenticatedUser | None = Depends(get_optional_user),
    service: FareComparisonService = Depends(get_comparison_service),
    session=Depends(get_db_session),
) -> RideComparisonResponseSchema:
    comparison = await service.compare(payload)
    repo = RideWiseRepository(session)
    await repo.save_comparison(comparison, user_id=user.id if user else None)
    return comparison


@router.get(
    "/history",
    response_model=dict[str, list[SearchHistoryItemSchema]],
    summary="List authenticated user's ride comparison history",
)
async def get_ride_history(
    user: AuthenticatedUser = Depends(require_user),
    session=Depends(get_db_session),
) -> dict[str, list[SearchHistoryItemSchema]]:
    repo = RideWiseRepository(session)
    items = await repo.list_user_history(user.id)
    return {"items": items}


@router.get(
    "/{search_id}",
    response_model=RideComparisonResponseSchema,
    summary="Retrieve a saved ride comparison by searchId",
)
async def get_ride_comparison(
    search_id: str,
    user: AuthenticatedUser | None = Depends(get_optional_user),
    registry: ProviderRegistry = Depends(get_provider_registry),
    session=Depends(get_db_session),
) -> RideComparisonResponseSchema:
    now = datetime.now(timezone.utc)
    statuses = [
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
    result = await repo.get_comparison_by_search_id(
        search_id=search_id,
        provider_statuses=statuses,
        requester_user_id=user.id if user else None,
        requester_role=user.role if user else "user",
    )
    if result is None:
        raise AppError(
            message="Ride comparison not found or access denied.",
            code="NOT_FOUND",
            status_code=status.HTTP_404_NOT_FOUND,
        )
    return result
