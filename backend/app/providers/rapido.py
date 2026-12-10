"""Rapido provider adapter implementing authorized partner API, LINK_ONLY, and labeled MOCK modes."""

from __future__ import annotations

import uuid
from datetime import datetime, timedelta, timezone

import httpx

from app.providers.base import ProviderBookingLinks, ProviderFareQuote
from app.providers.common import BaseConfigurableProviderAdapter, DEMO_ETA_BASE
from app.schemas.common import (
    IntegrationStatus,
    LocationPoint,
    ProviderId,
    QuoteSource,
    RideCategory,
)


RAPIDO_CATEGORY_MAP: dict[str, RideCategory] = {
    "bike": RideCategory.BIKE,
    "auto": RideCategory.AUTO,
    "cab": RideCategory.MINI,
    "mini": RideCategory.MINI,
}


class RapidoAdapter(BaseConfigurableProviderAdapter):
    provider_id = ProviderId.RAPIDO
    display_name = "Rapido"
    supported_categories = [
        RideCategory.BIKE,
        RideCategory.AUTO,
        RideCategory.MINI,
    ]
    supports_route_deep_link = False
    android_package_name = "com.rapido.passenger"
    play_store_url = "https://play.google.com/store/apps/details?id=com.rapido.passenger"
    official_website = "https://www.rapido.bike/"

    def __init__(
        self,
        integration_mode: IntegrationStatus = IntegrationStatus.LINK_ONLY,
        enable_demo_quotes: bool = True,
        timeout_seconds: float = 3.5,
        api_key: str = "",
        http_client: httpx.AsyncClient | None = None,
    ) -> None:
        super().__init__(integration_mode, enable_demo_quotes, timeout_seconds)
        self._api_key = api_key
        self._http_client = http_client

    async def get_eta(
        self,
        pickup: LocationPoint,
        category: RideCategory,
    ) -> int | None:
        if self._integration_mode == IntegrationStatus.UNAVAILABLE:
            return None
        if self._integration_mode == IntegrationStatus.MOCK:
            return DEMO_ETA_BASE[ProviderId.RAPIDO]
        return None

    def generate_booking_link(
        self,
        pickup: LocationPoint,
        destination: LocationPoint,
        category: RideCategory,
    ) -> ProviderBookingLinks:
        return ProviderBookingLinks(
            app_deep_link="rapido://",
            web_booking_url=self.official_website,
            android_package_name=self.android_package_name,
            play_store_url=self.play_store_url,
            passes_pickup_and_destination=False,
        )

    async def _fetch_live_estimates(
        self,
        pickup: LocationPoint,
        destination: LocationPoint,
        categories: list[RideCategory],
        distance_km: float,
        duration_minutes: int,
    ) -> list[ProviderFareQuote]:
        if not self._api_key:
            raise RuntimeError("Missing Rapido authorized B2B partner API key for LIVE_API mode.")

        owns_client = self._http_client is None
        client = self._http_client or httpx.AsyncClient(timeout=self._timeout_seconds)
        try:
            response = await client.post(
                "https://api.rapido.bike/partner/v1/estimates",
                headers={"X-API-Key": self._api_key},
                json={
                    "pickup": {
                        "lat": pickup.coordinates.latitude,
                        "lng": pickup.coordinates.longitude,
                    },
                    "drop": {
                        "lat": destination.coordinates.latitude,
                        "lng": destination.coordinates.longitude,
                    },
                },
            )
            response.raise_for_status()
            data = response.json()
        finally:
            if owns_client:
                await client.aclose()

        now = datetime.now(timezone.utc)
        expires = now + timedelta(minutes=3)
        quotes: list[ProviderFareQuote] = []

        for item in data.get("estimates", []):
            mapped_cat = RAPIDO_CATEGORY_MAP.get(str(item.get("serviceType", "")).lower())
            if mapped_cat is None or mapped_cat not in categories:
                continue
            low = float(item.get("minFare") or 0)
            high = float(item.get("maxFare") or low)
            if low <= 0:
                continue
            quotes.append(
                ProviderFareQuote(
                    quote_id=f"live-rapido-{mapped_cat.value}-{uuid.uuid4().hex[:10]}",
                    provider=ProviderId.RAPIDO,
                    provider_display_name=self.display_name,
                    category=mapped_cat,
                    provider_ride_type=f"Rapido {mapped_cat.value.title()}",
                    estimated_fare_min=low,
                    estimated_fare_max=max(low, high),
                    currency="INR",
                    is_demo=False,
                    quote_source=QuoteSource.LIVE_API,
                    integration_status=IntegrationStatus.LIVE_API,
                    eta_minutes=item.get("etaMinutes"),
                    estimated_duration_minutes=max(1, duration_minutes),
                    distance_km=round(distance_km, 2),
                    quoted_at=now,
                    expires_at=expires,
                    booking_link_available=True,
                    supports_route_deep_link=False,
                )
            )
        return quotes
