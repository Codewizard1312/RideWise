"""Shared provider adapter helpers: retries, timeouts, deduplication, and demo fare tables."""

from __future__ import annotations

import asyncio
import logging
import uuid
from datetime import datetime, timedelta, timezone
from typing import Awaitable, Callable, TypeVar

from app.providers.base import ProviderAdapter, ProviderFareQuote
from app.schemas.common import (
    IntegrationStatus,
    LocationPoint,
    ProviderId,
    QuoteSource,
    RideCategory,
)

logger = logging.getLogger(__name__)
T = TypeVar("T")

# Delhi NCR bounding box (approx.) for serviceability checks
DELHI_NCR_BOUNDS = {
    "min_lat": 28.10,
    "max_lat": 29.05,
    "min_lng": 76.70,
    "max_lng": 77.75,
}

# Deterministic Delhi NCR DEMO pricing parameters (base_inr, per_km_inr, per_min_inr, min_fare_inr)
# Strictly labeled DEMO / is_demo=True and never presented as live provider quotes.
DEMO_TARIFFS: dict[tuple[ProviderId, RideCategory], tuple[float, float, float, float, str]] = {
    # Bike taxi
    (ProviderId.RAPIDO, RideCategory.BIKE): (18.0, 5.5, 0.8, 30.0, "Rapido Bike"),
    (ProviderId.OLA, RideCategory.BIKE): (22.0, 6.5, 1.0, 35.0, "Ola Bike"),
    (ProviderId.UBER, RideCategory.BIKE): (25.0, 7.5, 1.2, 40.0, "Uber Moto"),
    # Auto rickshaw
    (ProviderId.RAPIDO, RideCategory.AUTO): (25.0, 9.5, 1.0, 38.0, "Rapido Auto"),
    (ProviderId.OLA, RideCategory.AUTO): (28.0, 10.0, 1.1, 42.0, "Ola Auto"),
    (ProviderId.UBER, RideCategory.AUTO): (30.0, 10.8, 1.2, 45.0, "Uber Auto"),
    # Mini cab
    (ProviderId.RAPIDO, RideCategory.MINI): (45.0, 12.5, 1.5, 75.0, "Rapido Cab Economy"),
    (ProviderId.OLA, RideCategory.MINI): (50.0, 13.5, 1.6, 85.0, "Ola Mini"),
    (ProviderId.UBER, RideCategory.MINI): (55.0, 14.5, 1.8, 95.0, "Uber Go"),
    # Sedan
    (ProviderId.OLA, RideCategory.SEDAN): (65.0, 16.5, 2.0, 120.0, "Ola Prime Sedan"),
    (ProviderId.UBER, RideCategory.SEDAN): (72.0, 17.5, 2.2, 130.0, "Uber Premier"),
    # SUV
    (ProviderId.OLA, RideCategory.SUV): (95.0, 21.0, 2.5, 180.0, "Ola Prime SUV"),
    (ProviderId.UBER, RideCategory.SUV): (105.0, 22.5, 2.8, 195.0, "Uber XL"),
}

DEMO_ETA_BASE: dict[ProviderId, int] = {
    ProviderId.RAPIDO: 3,
    ProviderId.OLA: 5,
    ProviderId.UBER: 4,
}


def is_in_delhi_ncr(point: LocationPoint) -> bool:
    """Return True if coordinates fall inside the Delhi NCR launch boundary."""
    lat = point.coordinates.latitude
    lng = point.coordinates.longitude
    return (
        DELHI_NCR_BOUNDS["min_lat"] <= lat <= DELHI_NCR_BOUNDS["max_lat"]
        and DELHI_NCR_BOUNDS["min_lng"] <= lng <= DELHI_NCR_BOUNDS["max_lng"]
    )


async def with_retry_and_timeout(
    fn: Callable[[], Awaitable[T]],
    timeout_seconds: float,
    max_retries: int = 1,
    provider_name: str = "provider",
) -> T:
    """Execute an async provider call with per-attempt timeout and bounded retries."""
    last_exc: Exception | None = None
    for attempt in range(max_retries + 1):
        try:
            return await asyncio.wait_for(fn(), timeout=timeout_seconds)
        except Exception as exc:
            last_exc = exc
            logger.warning(
                "Provider call attempt failed",
                extra={"provider": provider_name, "attempt": attempt + 1},
            )
            if attempt < max_retries:
                await asyncio.sleep(0.15 * (attempt + 1))
    assert last_exc is not None
    raise last_exc


class BaseConfigurableProviderAdapter(ProviderAdapter):
    """Shared base implementation for Delhi NCR providers with deduplication and safe fallbacks."""

    supported_categories: list[RideCategory]
    supports_route_deep_link: bool = False
    android_package_name: str | None = None
    play_store_url: str | None = None
    official_website: str

    def __init__(
        self,
        integration_mode: IntegrationStatus,
        enable_demo_quotes: bool = True,
        timeout_seconds: float = 3.5,
    ) -> None:
        self._integration_mode = integration_mode
        self._enable_demo_quotes = enable_demo_quotes
        self._timeout_seconds = timeout_seconds
        self._inflight: dict[str, asyncio.Task[list[ProviderFareQuote]]] = {}

    def get_supported_categories(self) -> list[RideCategory]:
        return list(self.supported_categories)

    def get_integration_status(self) -> IntegrationStatus:
        return self._integration_mode

    async def check_availability(
        self,
        pickup: LocationPoint,
        destination: LocationPoint,
    ) -> bool:
        if self._integration_mode == IntegrationStatus.UNAVAILABLE:
            return False
        return is_in_delhi_ncr(pickup) and is_in_delhi_ncr(destination)

    def _effective_status(self, include_demo_quotes: bool) -> IntegrationStatus:
        if self._integration_mode == IntegrationStatus.LIVE_API:
            return IntegrationStatus.LIVE_API
        if self._integration_mode == IntegrationStatus.UNAVAILABLE:
            return IntegrationStatus.UNAVAILABLE
        if self._integration_mode == IntegrationStatus.MOCK:
            return IntegrationStatus.MOCK if (include_demo_quotes and self._enable_demo_quotes) else IntegrationStatus.LINK_ONLY
        # LINK_ONLY mode can emit labeled DEMO quotes ONLY if demo quotes are enabled and requested
        if include_demo_quotes and self._enable_demo_quotes:
            return IntegrationStatus.MOCK
        return IntegrationStatus.LINK_ONLY

    def _build_demo_quotes(
        self,
        categories: list[RideCategory],
        distance_km: float,
        duration_minutes: int,
    ) -> list[ProviderFareQuote]:
        now = datetime.now(timezone.utc)
        expires = now + timedelta(minutes=5)
        quotes: list[ProviderFareQuote] = []

        for category in categories:
            if category not in self.supported_categories:
                continue
            tariff = DEMO_TARIFFS.get((self.provider_id, category))
            if tariff is None:
                continue
            base, per_km, per_min, min_fare, ride_type = tariff
            raw_fare = max(min_fare, base + (distance_km * per_km) + (duration_minutes * per_min))
            fare_min = round(raw_fare)
            fare_max = round(raw_fare * 1.08)
            eta_base = DEMO_ETA_BASE.get(self.provider_id, 4)
            cat_offset = {
                RideCategory.BIKE: 0,
                RideCategory.AUTO: 1,
                RideCategory.MINI: 2,
                RideCategory.SEDAN: 3,
                RideCategory.SUV: 4,
            }[category]

            quotes.append(
                ProviderFareQuote(
                    quote_id=f"demo-{self.provider_id.value}-{category.value}-{uuid.uuid4().hex[:10]}",
                    provider=self.provider_id,
                    provider_display_name=self.display_name,
                    category=category,
                    provider_ride_type=ride_type,
                    estimated_fare_min=float(fare_min),
                    estimated_fare_max=float(fare_max),
                    currency="INR",
                    is_demo=True,
                    quote_source=QuoteSource.DEMO,
                    integration_status=IntegrationStatus.MOCK,
                    eta_minutes=eta_base + cat_offset,
                    estimated_duration_minutes=max(1, duration_minutes),
                    distance_km=round(distance_km, 2),
                    quoted_at=now,
                    expires_at=expires,
                    booking_link_available=True,
                    supports_route_deep_link=self.supports_route_deep_link,
                    notes="DEMO estimate for Delhi NCR. Verify live fare in provider app.",
                )
            )
        return quotes

    def _build_link_only_quotes(
        self,
        categories: list[RideCategory],
        distance_km: float,
        duration_minutes: int,
    ) -> list[ProviderFareQuote]:
        now = datetime.now(timezone.utc)
        quotes: list[ProviderFareQuote] = []
        for category in categories:
            if category not in self.supported_categories:
                continue
            tariff = DEMO_TARIFFS.get((self.provider_id, category))
            ride_type = tariff[4] if tariff else f"{self.display_name} {category.value.title()}"
            quotes.append(
                ProviderFareQuote(
                    quote_id=f"link-{self.provider_id.value}-{category.value}-{uuid.uuid4().hex[:10]}",
                    provider=self.provider_id,
                    provider_display_name=self.display_name,
                    category=category,
                    provider_ride_type=ride_type,
                    estimated_fare_min=0.0,
                    estimated_fare_max=0.0,
                    currency="INR",
                    is_demo=False,
                    quote_source=QuoteSource.LINK_ONLY,
                    integration_status=IntegrationStatus.LINK_ONLY,
                    eta_minutes=None,
                    estimated_duration_minutes=max(1, duration_minutes),
                    distance_km=round(distance_km, 2),
                    quoted_at=now,
                    expires_at=None,
                    booking_link_available=True,
                    supports_route_deep_link=self.supports_route_deep_link,
                    notes="Official partner fare API not connected. Open provider app to view live fare.",
                )
            )
        return quotes

    async def _fetch_live_estimates(
        self,
        pickup: LocationPoint,
        destination: LocationPoint,
        categories: list[RideCategory],
        distance_km: float,
        duration_minutes: int,
    ) -> list[ProviderFareQuote]:
        """Override in adapters when authorized LIVE_API credentials are configured."""
        raise NotImplementedError("LIVE_API adapter requires authorized credentials.")

    async def get_fare_estimates_with_mode(
        self,
        pickup: LocationPoint,
        destination: LocationPoint,
        categories: list[RideCategory],
        distance_km: float,
        duration_minutes: int,
        include_demo_quotes: bool = True,
    ) -> list[ProviderFareQuote]:
        dedupe_key = (
            f"{self.provider_id.value}:"
            f"{round(pickup.coordinates.latitude, 4)},{round(pickup.coordinates.longitude, 4)}:"
            f"{round(destination.coordinates.latitude, 4)},{round(destination.coordinates.longitude, 4)}:"
            f"{','.join(sorted(c.value for c in categories))}:"
            f"{include_demo_quotes}"
        )

        existing = self._inflight.get(dedupe_key)
        if existing is not None and not existing.done():
            return await existing

        async def _run() -> list[ProviderFareQuote]:
            if self._integration_mode == IntegrationStatus.UNAVAILABLE:
                return []

            if self._integration_mode == IntegrationStatus.LIVE_API:
                try:
                    return await with_retry_and_timeout(
                        lambda: self._fetch_live_estimates(
                            pickup, destination, categories, distance_km, duration_minutes
                        ),
                        timeout_seconds=self._timeout_seconds,
                        max_retries=1,
                        provider_name=self.provider_id.value,
                    )
                except Exception as exc:
                    logger.error(
                        "LIVE_API fare fetch failed; falling back to LINK_ONLY (no fabricated live prices)",
                        extra={"provider": self.provider_id.value, "error": str(exc)},
                    )
                    return self._build_link_only_quotes(categories, distance_km, duration_minutes)

            if include_demo_quotes and self._enable_demo_quotes:
                return self._build_demo_quotes(categories, distance_km, duration_minutes)

            return self._build_link_only_quotes(categories, distance_km, duration_minutes)

        task = asyncio.create_task(_run())
        self._inflight[dedupe_key] = task
        try:
            return await task
        finally:
            self._inflight.pop(dedupe_key, None)

    async def get_fare_estimates(
        self,
        pickup: LocationPoint,
        destination: LocationPoint,
        categories: list[RideCategory],
        distance_km: float,
        duration_minutes: int,
    ) -> list[ProviderFareQuote]:
        return await self.get_fare_estimates_with_mode(
            pickup=pickup,
            destination=destination,
            categories=categories,
            distance_km=distance_km,
            duration_minutes=duration_minutes,
            include_demo_quotes=self._enable_demo_quotes,
        )
