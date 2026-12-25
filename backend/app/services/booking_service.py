"""Booking redirection orchestration with capability validation, quote checks, and URL allowlisting."""

from __future__ import annotations

import uuid
from datetime import datetime, timezone

from app.core.config import Settings, get_settings
from app.providers.booking_adapters import (
    BookingAdapterRegistry,
    JourneyTransferPayload,
)
from app.providers.capabilities import ProviderCapabilityRegistry
from app.providers.registry import ProviderRegistry
from app.schemas.api import (
    BookingFallbackLinksSchema,
    BookingRedirectRequestSchema,
    BookingRedirectResponseSchema,
)
from app.schemas.common import IntegrationStatus

BOOKING_DISCLAIMER = (
    "RideWise is redirecting you to the provider's official app or website. "
    "Final fare and availability are confirmed by the provider."
)


class BookingRedirectService:
    """Validates quote freshness & provider capabilities and builds verified deep-link responses."""

    def __init__(
        self,
        registry: ProviderRegistry,
        settings: Settings | None = None,
    ) -> None:
        self._registry = registry
        self._settings = settings or get_settings()
        self._booking_adapters = BookingAdapterRegistry(self._settings)
        self._capabilities = ProviderCapabilityRegistry(self._settings)

    def build_redirect(
        self,
        request: BookingRedirectRequestSchema,
        quote_expires_at: datetime | None = None,
        now: datetime | None = None,
    ) -> BookingRedirectResponseSchema:
        reference_now = now or datetime.now(timezone.utc)
        adapter = self._registry.get(request.provider)
        booking_adapter = self._booking_adapters.get(request.provider)
        capability = booking_adapter.get_capabilities()

        effective_category = request.vehicle_category or request.category
        journey_id = request.journey_id or request.search_id

        journey = JourneyTransferPayload(
            journey_id=journey_id or str(uuid.uuid4()),
            pickup=request.pickup,
            destination=request.destination,
            distance_km=request.distance_km,
            duration_minutes=request.duration_minutes,
            selected_category=effective_category,
            product_id=request.product_id,
        )

        # Validate route integrity & generate strictly allowlisted URLs
        link_result = booking_adapter.generate_booking_link(
            journey=journey,
            booking_mode=request.booking_mode,
            vehicle_category=effective_category,
            product_id=request.product_id,
            platform=request.platform,
        )

        quote_fresh = True
        quote_status: str = "VALID" if request.quote_id else "NOT_APPLICABLE"
        if quote_expires_at is not None:
            exp_aware = (
                quote_expires_at
                if quote_expires_at.tzinfo is not None
                else quote_expires_at.replace(tzinfo=timezone.utc)
            )
            if exp_aware <= reference_now:
                quote_fresh = False
                quote_status = "EXPIRED"

        redirect_status = "GENERATED"
        if adapter.get_integration_status() == IntegrationStatus.UNAVAILABLE:
            redirect_status = "UNSUPPORTED_LINK"
        elif not quote_fresh:
            redirect_status = "EXPIRED_QUOTE"

        user_message = link_result.user_message
        if not quote_fresh:
            user_message = (
                f"Selected quote expired before handoff; please verify live pricing in {capability.display_name}. "
                + user_message
            )

        return BookingRedirectResponseSchema(
            redirectId=str(uuid.uuid4()),
            journeyId=journey_id,
            status=redirect_status,  # type: ignore[arg-type]
            provider=request.provider,
            providerDisplayName=capability.display_name,
            integrationStatus=capability.integration_status.value,
            bookingMode=request.booking_mode,
            bookingUrl=link_result.booking_url,
            fallbackUrl=link_result.fallback_url,
            links=BookingFallbackLinksSchema(
                appDeepLink=link_result.app_deep_link,
                webBookingUrl=link_result.web_booking_url,
                androidPackageName=link_result.android_package_name,
                playStoreUrl=link_result.play_store_url,
            ),
            passesPickupAndDestination=link_result.passes_pickup_and_destination,
            pickupTransferSupported=link_result.pickup_transfer_supported,
            destinationTransferSupported=link_result.destination_transfer_supported,
            vehicleSelectionSupported=link_result.vehicle_selection_supported,
            quoteFresh=quote_fresh,
            quoteStatus=quote_status,  # type: ignore[arg-type]
            userMessage=user_message,
            disclaimer=BOOKING_DISCLAIMER,
            transferredFields=link_result.transferred_fields,
            missingFields=link_result.missing_fields,
            recordedAt=reference_now,
        )
