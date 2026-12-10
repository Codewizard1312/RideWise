"""Booking redirection service verifying quote freshness and generating official provider links."""

from __future__ import annotations

import uuid
from datetime import datetime, timezone

from app.providers.registry import ProviderRegistry
from app.schemas.api import (
    BookingFallbackLinksSchema,
    BookingRedirectRequestSchema,
    BookingRedirectResponseSchema,
)


BOOKING_DISCLAIMER = (
    "RideWise is redirecting you to the provider's official app or website. "
    "Final fare and availability are confirmed by the provider."
)


class BookingRedirectService:
    """Validates selected quotes and builds verified provider redirection payloads."""

    def __init__(self, registry: ProviderRegistry) -> None:
        self._registry = registry

    def build_redirect(
        self,
        request: BookingRedirectRequestSchema,
        quote_expires_at: datetime | None = None,
        now: datetime | None = None,
    ) -> BookingRedirectResponseSchema:
        reference_now = now or datetime.now(timezone.utc)
        adapter = self._registry.get(request.provider)
        links = adapter.generate_booking_link(
            pickup=request.pickup,
            destination=request.destination,
            category=request.category,
        )

        quote_fresh = True
        status = "GENERATED"
        if quote_expires_at is not None:
            exp_aware = (
                quote_expires_at
                if quote_expires_at.tzinfo is not None
                else quote_expires_at.replace(tzinfo=timezone.utc)
            )
            if exp_aware <= reference_now:
                quote_fresh = False
                status = "EXPIRED_QUOTE"

        return BookingRedirectResponseSchema(
            redirectId=str(uuid.uuid4()),
            status=status,
            provider=adapter.provider_id,
            providerDisplayName=adapter.display_name,
            links=BookingFallbackLinksSchema(
                appDeepLink=links.app_deep_link,
                webBookingUrl=links.web_booking_url,
                androidPackageName=links.android_package_name,
                playStoreUrl=links.play_store_url,
            ),
            passesPickupAndDestination=links.passes_pickup_and_destination,
            quoteFresh=quote_fresh,
            disclaimer=BOOKING_DISCLAIMER,
            recordedAt=reference_now,
        )
