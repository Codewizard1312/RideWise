"""Ola provider adapter implementing authorized partner API, LINK_ONLY, and labeled MOCK modes."""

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


OLA_CATEGORY_MAP: dict[str, RideCategory] = {
    "bike": RideCategory.BIKE,
    "auto": RideCategory.AUTO,
    "mini": RideCategory.MINI,
    "prime": RideCategory.SEDAN,
    "sedan": RideCategory.SEDAN,
    "prime_suv": RideCategory.SUV,
    "suv": RideCategory.SUV,
}


class OlaAdapter(BaseConfigurableProviderAdapter):
    provider_id = ProviderId.OLA
    display_name = "Ola"
    supported_categories = [
        RideCategory.BIKE,
        RideCategory.AUTO,
        RideCategory.MINI,
        RideCategory.SEDAN,
        RideCategory.SUV,
    ]
    supports_route_deep_link = False
    android_package_name = "com.olacabs.customer"
    play_store_url = "https://play.google.com/store/apps/details?id=com.olacabs.customer"
    official_website = "https://book.olacabs.com/"

    def __init__(
        self,
        integration_mode: IntegrationStatus = IntegrationStatus.LINK_ONLY,
        enable_demo_quotes: bool = True,
        timeout_seconds: float = 3.5,
        app_token: str = "",
        api_key: str = "",
        http_client: httpx.AsyncClient | None = None,
    ) -> None:
        super().__init__(integration_mode, enable_demo_quotes, timeout_seconds)
        self._app_token = app_token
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
            return DEMO_ETA_BASE[ProviderId.OLA]
        return None

    def generate_booking_link(
        self,
        pickup: LocationPoint,
        destination: LocationPoint,
        category: RideCategory,
    ) -> ProviderBookingLinks:
        if self._app_token.strip():
            from urllib.parse import urlencode

            cat_value = "prime" if category == RideCategory.SEDAN else "prime_suv" if category == RideCategory.SUV else category.value
            qs = urlencode(
                {
                    "lat": f"{pickup.coordinates.latitude:.6f}",
                    "lng": f"{pickup.coordinates.longitude:.6f}",
                    "drop_lat": f"{destination.coordinates.latitude:.6f}",
                    "drop_lng": f"{destination.coordinates.longitude:.6f}",
                    "address": pickup.address,
                    "drop_address": destination.address,
                    "category": cat_value,
                    "landing_page": "bk",
                    "utm_source": self._app_token.strip(),
                }
            )
            return ProviderBookingLinks(
                app_deep_link=f"olacabs://app/launch?{qs}",
                web_booking_url=f"https://book.olacabs.com/?{qs}",
                android_package_name=self.android_package_name,
                play_store_url=self.play_store_url,
                passes_pickup_and_destination=True,
            )

        return ProviderBookingLinks(
            app_deep_link="olacabs://app/launch",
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
        if not self._app_token or not self._api_key:
            raise RuntimeError("Missing Ola authorized partner credentials for LIVE_API mode.")

        headers = {
            "X-APP-TOKEN": self._app_token,
            "Authorization": f"Bearer {self._api_key}",
        }
        params = {
            "pickup_lat": pickup.coordinates.latitude,
            "pickup_lng": pickup.coordinates.longitude,
            "drop_lat": destination.coordinates.latitude,
            "drop_lng": destination.coordinates.longitude,
        }

        owns_client = self._http_client is None
        client = self._http_client or httpx.AsyncClient(timeout=self._timeout_seconds)
        try:
            response = await client.get(
                "https://devapi.olacabs.com/v1/products",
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

        for ride in data.get("ride_estimate", []):
            cat_id = str(ride.get("category", "")).lower()
            mapped_cat = OLA_CATEGORY_MAP.get(cat_id)
            if mapped_cat is None or mapped_cat not in categories:
                continue
            low = float(ride.get("amount_min") or 0)
            high = float(ride.get("amount_max") or low)
            if low <= 0:
                continue
            quotes.append(
                ProviderFareQuote(
                    quote_id=f"live-ola-{mapped_cat.value}-{uuid.uuid4().hex[:10]}",
                    provider=ProviderId.OLA,
                    provider_display_name=self.display_name,
                    category=mapped_cat,
                    provider_ride_type=f"Ola {cat_id.replace('_', ' ').title()}",
                    estimated_fare_min=low,
                    estimated_fare_max=max(low, high),
                    currency="INR",
                    is_demo=False,
                    quote_source=QuoteSource.LIVE_API,
                    integration_status=IntegrationStatus.LIVE_API,
                    eta_minutes=None,
                    estimated_duration_minutes=max(1, duration_minutes),
                    distance_km=round(distance_km, 2),
                    quoted_at=now,
                    expires_at=expires,
                    booking_link_available=True,
                    supports_route_deep_link=False,
                )
            )
        return quotes
