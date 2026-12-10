"""Common abstract interface for ride provider adapters."""

from abc import ABC, abstractmethod
from dataclasses import dataclass
from datetime import datetime

from app.schemas.common import (
    IntegrationStatus,
    LocationPoint,
    ProviderId,
    QuoteSource,
    RideCategory,
)


@dataclass(frozen=True)
class ProviderFareQuote:
    quote_id: str
    provider: ProviderId
    provider_display_name: str
    category: RideCategory
    provider_ride_type: str
    estimated_fare_min: float
    estimated_fare_max: float
    currency: str
    is_demo: bool
    quote_source: QuoteSource
    integration_status: IntegrationStatus
    eta_minutes: int | None
    estimated_duration_minutes: int | None
    distance_km: float | None
    quoted_at: datetime
    expires_at: datetime | None
    booking_link_available: bool
    supports_route_deep_link: bool
    notes: str | None = None


@dataclass(frozen=True)
class ProviderBookingLinks:
    app_deep_link: str | None
    web_booking_url: str
    android_package_name: str | None
    play_store_url: str | None
    passes_pickup_and_destination: bool


class ProviderAdapter(ABC):
    """Base contract for UberAdapter, OlaAdapter, and RapidoAdapter."""

    provider_id: ProviderId
    display_name: str

    @abstractmethod
    async def check_availability(
        self,
        pickup: LocationPoint,
        destination: LocationPoint,
    ) -> bool:
        """Return whether the provider can serve the requested route."""

    @abstractmethod
    def get_supported_categories(self) -> list[RideCategory]:
        """Return ride categories supported by this provider."""

    @abstractmethod
    async def get_fare_estimates(
        self,
        pickup: LocationPoint,
        destination: LocationPoint,
        categories: list[RideCategory],
        distance_km: float,
        duration_minutes: int,
    ) -> list[ProviderFareQuote]:
        """Return normalized fare quotes or link-only entries without fabricating live prices."""

    @abstractmethod
    async def get_eta(
        self,
        pickup: LocationPoint,
        category: RideCategory,
    ) -> int | None:
        """Return estimated pickup arrival in minutes if supported by official API."""

    @abstractmethod
    def generate_booking_link(
        self,
        pickup: LocationPoint,
        destination: LocationPoint,
        category: RideCategory,
    ) -> ProviderBookingLinks:
        """Generate verified deep link and web fallback for official provider booking."""

    @abstractmethod
    def get_integration_status(self) -> IntegrationStatus:
        """Return current adapter mode: LIVE_API, LINK_ONLY, UNAVAILABLE, or MOCK."""
