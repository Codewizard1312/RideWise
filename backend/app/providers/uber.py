"""Uber provider adapter implementing authorized API, LINK_ONLY, and labeled MOCK modes."""

from __future__ import annotations

import uuid
from datetime import datetime, timedelta, timezone
from urllib.parse import urlencode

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


UBER_PRODUCT_CATEGORY_MAP: dict[str, RideCategory] = {
    "moto": RideCategory.BIKE,
    "uber moto": RideCategory.BIKE,
    "auto": RideCategory.AUTO,
    "uber auto": RideCategory.AUTO,
    "ubergo": RideCategory.MINI,
    "uber go": RideCategory.MINI,
    "premier": RideCategory.SEDAN,
    "uber premier": RideCategory.SEDAN,
    "uberxl": RideCategory.SUV,
    "uber xl": RideCategory.SUV,
}


class UberAdapter(BaseConfigurableProviderAdapter):
    provider_id = ProviderId.UBER
    display_name = "Uber"
    supported_categories = [
        RideCategory.BIKE,
        RideCategory.AUTO,
        RideCategory.MINI,
        RideCategory.SEDAN,
        RideCategory.SUV,
    ]
    supports_route_deep_link = True
    android_package_name = "com.ubercab"
    play_store_url = "https://play.google.com/store/apps/details?id=com.ubercab"
    official_website = "https://m.uber.com/"

    def __init__(
        self,
        integration_mode: IntegrationStatus = IntegrationStatus.LINK_ONLY,
        enable_demo_quotes: bool = True,
        timeout_seconds: float = 3.5,
        server_token: str = "",
        http_client: httpx.AsyncClient | None = None,
    ) -> None:
        super().__init__(integration_mode, enable_demo_quotes, timeout_seconds)
        self._server_token = server_token
        self._http_client = http_client

    async def get_eta(
        self,
        pickup: LocationPoint,
        category: RideCategory,
    ) -> int | None:
        if self._integration_mode == IntegrationStatus.UNAVAILABLE:
            return None
        if self._integration_mode == IntegrationStatus.MOCK:
            return DEMO_ETA_BASE[ProviderId.UBER]
        return None

    def generate_booking_link(
        self,
        pickup: LocationPoint,
        destination: LocationPoint,
        category: RideCategory,
    ) -> ProviderBookingLinks:
        params = urlencode(
            {
                "action": "setPickup",
                "pickup[latitude]": f"{pickup.coordinates.latitude:.6f}",
                "pickup[longitude]": f"{pickup.coordinates.longitude:.6f}",
                "pickup[nickname]": pickup.label,
                "pickup[formatted_address]": pickup.address,
                "dropoff[latitude]": f"{destination.coordinates.latitude:.6f}",
                "dropoff[longitude]": f"{destination.coordinates.longitude:.6f}",
                "dropoff[nickname]": destination.label,
                "dropoff[formatted_address]": destination.address,
            }
        )
        return ProviderBookingLinks(
            app_deep_link=f"uber://?{params}",
            web_booking_url=f"https://m.uber.com/ul/?{params}",
            android_package_name=self.android_package_name,
            play_store_url=self.play_store_url,
            passes_pickup_and_destination=True,
        )

    async def _fetch_live_estimates(
        self,
        pickup: LocationPoint,
        destination: LocationPoint,
        categories: list[RideCategory],
        distance_km: float,
        duration_minutes: int,
    ) -> list[ProviderFareQuote]:
        if not self._server_token:
            raise RuntimeError("Missing Uber authorized server token for LIVE_API mode.")

        headers = {
            "Authorization": f"Token {self._server_token}",
            "Accept-Language": "en_IN",
            "Content-Type": "application/json",
        }
        params = {
            "start_latitude": pickup.coordinates.latitude,
            "start_longitude": pickup.coordinates.longitude,
            "end_latitude": destination.coordinates.latitude,
            "end_longitude": destination.coordinates.longitude,
        }

        owns_client = self._http_client is None
        client = self._http_client or httpx.AsyncClient(timeout=self._timeout_seconds)
        try:
            response = await client.get(
                "https://api.uber.com/v1.2/estimates/price",
                headers=headers,
                params=params,
            )
            response.raise_for_status()
            data = response.json()
        finally:
            if owns_client:
                await client.aclose()

        now = datetime.now(timezone.utc)
        expires = now + timedelta(minutes=3)
        quotes: list[ProviderFareQuote] = []

        for item in data.get("prices", []):
            display_name = str(item.get("display_name", "")).strip()
            mapped_cat = UBER_PRODUCT_CATEGORY_MAP.get(display_name.lower())
            if mapped_cat is None or mapped_cat not in categories:
                continue
            low = float(item.get("low_estimate") or 0)
            high = float(item.get("high_estimate") or low)
            if low <= 0:
                continue
            quotes.append(
                ProviderFareQuote(
                    quote_id=f"live-uber-{mapped_cat.value}-{uuid.uuid4().hex[:10]}",
                    provider=ProviderId.UBER,
                    provider_display_name=self.display_name,
                    category=mapped_cat,
                    provider_ride_type=display_name,
                    estimated_fare_min=low,
                    estimated_fare_max=max(low, high),
                    currency="INR",
                    is_demo=False,
                    quote_source=QuoteSource.LIVE_API,
                    integration_status=IntegrationStatus.LIVE_API,
                    eta_minutes=None,
                    estimated_duration_minutes=max(1, round(float(item.get("duration") or duration_minutes * 60) / 60)),
                    distance_km=round(float(item.get("distance") or distance_km), 2),
                    quoted_at=now,
                    expires_at=expires,
                    booking_link_available=True,
                    supports_route_deep_link=True,
                )
            )
        return quotes
