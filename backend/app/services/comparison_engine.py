"""Provider-independent fare comparison engine."""

from __future__ import annotations

import asyncio
import logging
import uuid
from datetime import datetime, timezone

from app.providers.base import ProviderAdapter, ProviderFareQuote
from app.providers.common import BaseConfigurableProviderAdapter
from app.providers.registry import ProviderRegistry
from app.schemas.api import (
    CategoryComparisonGroupSchema,
    FareQuoteSchema,
    ProviderStatusSummarySchema,
    RideComparisonRequestSchema,
    RideComparisonResponseSchema,
    RouteSummarySchema,
    SavingsSummarySchema,
)
from app.schemas.common import IntegrationStatus, QuoteSource, RideCategory
from app.services.maps_service import MapsService

logger = logging.getLogger(__name__)


def normalize_and_filter_quotes(
    quotes: list[ProviderFareQuote],
    now: datetime | None = None,
) -> list[ProviderFareQuote]:
    """Filter out invalid, expired, or unavailable quotes while keeping valid LIVE, DEMO, and LINK_ONLY items."""
    reference_now = now or datetime.now(timezone.utc)
    valid: list[ProviderFareQuote] = []

    for quote in quotes:
        if quote.integration_status == IntegrationStatus.UNAVAILABLE:
            continue
        if quote.expires_at is not None:
            expires_aware = (
                quote.expires_at
                if quote.expires_at.tzinfo is not None
                else quote.expires_at.replace(tzinfo=timezone.utc)
            )
            if expires_aware <= reference_now:
                continue
        if quote.quote_source != QuoteSource.LINK_ONLY:
            if quote.estimated_fare_min <= 0 or quote.estimated_fare_max < quote.estimated_fare_min:
                continue
        valid.append(quote)

    return valid


def _quote_sort_key(quote: ProviderFareQuote) -> tuple[int, float, float, int]:
    """Sort priced quotes before LINK_ONLY quotes, ordered by fare ascending then ETA ascending."""
    is_link_only = 1 if quote.quote_source == QuoteSource.LINK_ONLY else 0
    eta = quote.eta_minutes if quote.eta_minutes is not None else 999
    return (is_link_only, quote.estimated_fare_min, quote.estimated_fare_max, eta)


def _to_quote_schema(quote: ProviderFareQuote) -> FareQuoteSchema:
    return FareQuoteSchema(
        quoteId=quote.quote_id,
        provider=quote.provider,
        providerDisplayName=quote.provider_display_name,
        category=quote.category,
        providerRideType=quote.provider_ride_type,
        estimatedFareMin=quote.estimated_fare_min,
        estimatedFareMax=quote.estimated_fare_max,
        currency="INR",
        isDemo=quote.is_demo,
        quoteSource=quote.quote_source,
        integrationStatus=quote.integration_status,
        etaMinutes=quote.eta_minutes,
        estimatedDurationMinutes=quote.estimated_duration_minutes,
        distanceKm=quote.distance_km,
        quotedAt=quote.quoted_at,
        expiresAt=quote.expires_at,
        bookingLinkAvailable=quote.booking_link_available,
        supportsRouteDeepLink=quote.supports_route_deep_link,
        notes=quote.notes,
    )


def group_and_compare_quotes(
    quotes: list[ProviderFareQuote],
    requested_categories: list[RideCategory],
    now: datetime | None = None,
) -> list[CategoryComparisonGroupSchema]:
    """Group strictly by compatible RideCategory, sort fares, find cheapest, and calculate savings."""
    filtered = normalize_and_filter_quotes(quotes, now=now)
    groups: list[CategoryComparisonGroupSchema] = []

    seen_categories: list[RideCategory] = []
    for cat in requested_categories:
        if cat not in seen_categories:
            seen_categories.append(cat)

    for category in seen_categories:
        # Strict category isolation: never mix bike/auto/mini/sedan/suv in the same comparison
        cat_quotes = sorted(
            [q for q in filtered if q.category == category],
            key=_quote_sort_key,
        )
        priced_quotes = [
            q for q in cat_quotes
            if q.quote_source != QuoteSource.LINK_ONLY and q.estimated_fare_min > 0
        ]

        cheapest_quote_id: str | None = priced_quotes[0].quote_id if priced_quotes else None
        savings: SavingsSummarySchema | None = None

        if len(priced_quotes) >= 2:
            cheapest = priced_quotes[0]
            highest = max(priced_quotes, key=lambda q: q.estimated_fare_min)
            savings_amount = round(highest.estimated_fare_min - cheapest.estimated_fare_min, 2)
            savings_pct = (
                round((savings_amount / highest.estimated_fare_min) * 100, 2)
                if highest.estimated_fare_min > 0
                else 0.0
            )
            savings = SavingsSummarySchema(
                category=category,
                cheapestQuoteId=cheapest.quote_id,
                cheapestProvider=cheapest.provider,
                cheapestFare=cheapest.estimated_fare_min,
                highestProvider=highest.provider,
                highestFare=highest.estimated_fare_min,
                savingsAmount=savings_amount,
                savingsPercentage=savings_pct,
                comparableQuoteCount=len(priced_quotes),
                isDemoBased=any(q.is_demo for q in priced_quotes),
            )

        groups.append(
            CategoryComparisonGroupSchema(
                category=category,
                quotes=[_to_quote_schema(q) for q in cat_quotes],
                cheapestQuoteId=cheapest_quote_id,
                savings=savings,
            )
        )

    return groups


class FareComparisonService:
    """Orchestrates route lookup, concurrent provider queries, and fare comparison."""

    def __init__(self, registry: ProviderRegistry, maps_service: MapsService) -> None:
        self._registry = registry
        self._maps_service = maps_service

    async def _query_single_adapter(
        self,
        adapter: ProviderAdapter,
        request: RideComparisonRequestSchema,
        route: RouteSummarySchema,
    ) -> tuple[list[ProviderFareQuote], ProviderStatusSummarySchema]:
        now = datetime.now(timezone.utc)
        supported = [c for c in request.categories if c in adapter.get_supported_categories()]
        base_status = adapter.get_integration_status()

        if not supported:
            return [], ProviderStatusSummarySchema(
                provider=adapter.provider_id,
                displayName=adapter.display_name,
                integrationStatus=base_status,
                fareApiAvailable=base_status == IntegrationStatus.LIVE_API,
                deepLinkSupported=True,
                supportedCategories=adapter.get_supported_categories(),
                lastCheckedAt=now,
                message="Requested categories not supported by this provider.",
            )

        try:
            available = await adapter.check_availability(request.pickup, request.destination)
            if not available:
                return [], ProviderStatusSummarySchema(
                    provider=adapter.provider_id,
                    displayName=adapter.display_name,
                    integrationStatus=IntegrationStatus.UNAVAILABLE,
                    fareApiAvailable=False,
                    deepLinkSupported=True,
                    supportedCategories=adapter.get_supported_categories(),
                    lastCheckedAt=now,
                    message="Service unavailable for selected coordinates (outside Delhi NCR or disabled).",
                )

            if isinstance(adapter, BaseConfigurableProviderAdapter):
                quotes = await adapter.get_fare_estimates_with_mode(
                    pickup=request.pickup,
                    destination=request.destination,
                    categories=supported,
                    distance_km=route.distance_km,
                    duration_minutes=route.duration_minutes,
                    include_demo_quotes=request.include_demo_quotes,
                )
            else:
                quotes = await adapter.get_fare_estimates(
                    pickup=request.pickup,
                    destination=request.destination,
                    categories=supported,
                    distance_km=route.distance_km,
                    duration_minutes=route.duration_minutes,
                )

            effective_status = (
                quotes[0].integration_status
                if quotes
                else base_status
            )
            return quotes, ProviderStatusSummarySchema(
                provider=adapter.provider_id,
                displayName=adapter.display_name,
                integrationStatus=effective_status,
                fareApiAvailable=effective_status == IntegrationStatus.LIVE_API,
                deepLinkSupported=True,
                supportedCategories=adapter.get_supported_categories(),
                lastCheckedAt=now,
                message=(
                    "DEMO estimates active — prices are illustrative only."
                    if effective_status == IntegrationStatus.MOCK
                    else None
                ),
            )
        except Exception as exc:
            logger.error(
                "Adapter failed during concurrent comparison",
                extra={"provider": adapter.provider_id.value, "error": str(exc)},
            )
            return [], ProviderStatusSummarySchema(
                provider=adapter.provider_id,
                displayName=adapter.display_name,
                integrationStatus=IntegrationStatus.UNAVAILABLE,
                fareApiAvailable=False,
                deepLinkSupported=True,
                supportedCategories=adapter.get_supported_categories(),
                lastCheckedAt=now,
                message="Provider request failed or timed out.",
            )

    async def compare(
        self,
        request: RideComparisonRequestSchema,
    ) -> RideComparisonResponseSchema:
        """Run route computation and concurrent provider quote collection."""
        route = await self._maps_service.compute_route(request.pickup, request.destination)
        adapters = self._registry.all()

        results = await asyncio.gather(
            *(self._query_single_adapter(adapter, request, route) for adapter in adapters)
        )

        all_quotes: list[ProviderFareQuote] = []
        provider_statuses: list[ProviderStatusSummarySchema] = []
        for quotes, status_summary in results:
            all_quotes.extend(quotes)
            provider_statuses.append(status_summary)

        groups = group_and_compare_quotes(all_quotes, request.categories)
        contains_demo = any(q.is_demo for group in groups for q in group.quotes)

        disclaimer = (
            "DEMO fares shown for comparison preview. Final fare, surge pricing, and driver availability are confirmed exclusively in the provider's official app."
            if contains_demo
            else "Live/link-only results. Final fare and availability are confirmed exclusively in the provider's official app."
        )

        return RideComparisonResponseSchema(
            searchId=str(uuid.uuid4()),
            createdAt=datetime.now(timezone.utc),
            market="IN",
            city=request.pickup.city or "Delhi NCR",
            pickup=request.pickup,
            destination=request.destination,
            route=route,
            groups=groups,
            providerStatuses=provider_statuses,
            containsDemoQuotes=contains_demo,
            disclaimer=disclaimer,
        )
