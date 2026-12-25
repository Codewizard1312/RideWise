"""Centralized Provider Capability Registry and official integration documentation metadata."""

from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime, timezone
from enum import Enum

from app.core.config import Settings, get_settings
from app.schemas.common import IntegrationStatus, ProviderId, RideCategory


class CapabilityIntegrationStatus(str, Enum):
    FULL_JOURNEY_TRANSFER = "FULL_JOURNEY_TRANSFER"
    PARTIAL_JOURNEY_TRANSFER = "PARTIAL_JOURNEY_TRANSFER"
    LINK_ONLY = "LINK_ONLY"
    PARTNER_APPROVAL_REQUIRED = "PARTNER_APPROVAL_REQUIRED"
    UNAVAILABLE = "UNAVAILABLE"


@dataclass(frozen=True)
class ProviderCapability:
    provider_name: ProviderId
    display_name: str
    supports_live_fares: bool
    supports_pickup_prefill: bool
    supports_destination_prefill: bool
    supports_vehicle_selection: bool
    supports_all_vehicle_view: bool
    supports_native_app: bool
    supports_web_booking: bool
    requires_partner_approval: bool
    integration_status: CapabilityIntegrationStatus
    last_verified_at: datetime
    documentation_reference: str
    limitations: str
    supported_categories: list[RideCategory]
    allowed_hosts: tuple[str, ...]
    allowed_schemes: tuple[str, ...]


VERIFIED_AT = datetime(2026, 12, 25, 0, 0, tzinfo=timezone.utc)


class ProviderCapabilityRegistry:
    """Computes truthful provider integration capabilities from active configuration."""

    def __init__(self, settings: Settings | None = None) -> None:
        self._settings = settings or get_settings()

    def get(self, provider: ProviderId) -> ProviderCapability:
        cfg = self._settings

        if provider == ProviderId.UBER:
            live = IntegrationStatus(cfg.uber_integration_mode) == IntegrationStatus.LIVE_API
            status = CapabilityIntegrationStatus.FULL_JOURNEY_TRANSFER
            if IntegrationStatus(cfg.uber_integration_mode) == IntegrationStatus.UNAVAILABLE:
                status = CapabilityIntegrationStatus.UNAVAILABLE

            return ProviderCapability(
                provider_name=ProviderId.UBER,
                display_name="Uber",
                supports_live_fares=live,
                supports_pickup_prefill=True,
                supports_destination_prefill=True,
                supports_vehicle_selection=True,
                supports_all_vehicle_view=True,
                supports_native_app=True,
                supports_web_booking=True,
                requires_partner_approval=not live,
                integration_status=status,
                last_verified_at=VERIFIED_AT,
                documentation_reference="https://developer.uber.com/docs/riders/ride-requests/tutorials/deep-links/introduction",
                limitations=(
                    "Uber m.uber.com/ul/?action=setPickup transfers pickup and dropoff coordinates, nicknames, and formatted addresses. "
                    "Pre-selecting a specific vehicle requires a city-specific product_id (optional Mode B); Mode A opens Uber with all available Delhi NCR categories."
                ),
                supported_categories=[
                    RideCategory.BIKE,
                    RideCategory.AUTO,
                    RideCategory.MINI,
                    RideCategory.SEDAN,
                    RideCategory.SUV,
                ],
                allowed_hosts=("m.uber.com", "ride.uber.com", "play.google.com"),
                allowed_schemes=("uber", "https"),
            )

        if provider == ProviderId.OLA:
            mode = IntegrationStatus(cfg.ola_integration_mode)
            has_app_token = bool(cfg.ola_app_token.strip())
            has_api_key = bool(cfg.ola_api_key.strip())

            if mode == IntegrationStatus.UNAVAILABLE:
                status = CapabilityIntegrationStatus.UNAVAILABLE
            elif has_app_token:
                status = CapabilityIntegrationStatus.FULL_JOURNEY_TRANSFER
            else:
                status = CapabilityIntegrationStatus.PARTNER_APPROVAL_REQUIRED

            # Enforce invariant: FULL_JOURNEY_TRANSFER requires both pickup & destination prefill verified
            can_prefill = has_app_token and status != CapabilityIntegrationStatus.UNAVAILABLE
            if status == CapabilityIntegrationStatus.FULL_JOURNEY_TRANSFER and not can_prefill:
                status = CapabilityIntegrationStatus.PARTNER_APPROVAL_REQUIRED

            return ProviderCapability(
                provider_name=ProviderId.OLA,
                display_name="Ola",
                supports_live_fares=mode == IntegrationStatus.LIVE_API and has_app_token and has_api_key,
                supports_pickup_prefill=can_prefill,
                supports_destination_prefill=can_prefill,
                supports_vehicle_selection=can_prefill,
                supports_all_vehicle_view=True,
                supports_native_app=True,
                supports_web_booking=True,
                requires_partner_approval=not (has_app_token and has_api_key),
                integration_status=status,
                last_verified_at=VERIFIED_AT,
                documentation_reference="https://developers.olacabs.com/docs/deep-linking",
                limitations=(
                    "Ola deep-linking documentation specifies lat, lng, drop_lat, drop_lng, address, drop_address, and category, "
                    "but mandates an authorized partner utm_source / X-APP-TOKEN (OLA_APP_TOKEN). Without an authorized partner token, RideWise opens book.olacabs.com / olacabs://app/launch cleanly and offers one-tap Copy Journey Details."
                    if not has_app_token
                    else "Authorized OLA_APP_TOKEN is configured; pickup, dropoff, addresses, category, and utm_source are transferred."
                ),
                supported_categories=[
                    RideCategory.BIKE,
                    RideCategory.AUTO,
                    RideCategory.MINI,
                    RideCategory.SEDAN,
                    RideCategory.SUV,
                ],
                allowed_hosts=("book.olacabs.com", "www.olacabs.com", "play.google.com"),
                allowed_schemes=("olacabs", "https"),
            )

        if provider == ProviderId.RAPIDO:
            mode = IntegrationStatus(cfg.rapido_integration_mode)
            has_partner_key = bool(cfg.rapido_api_key.strip())
            if mode == IntegrationStatus.UNAVAILABLE:
                status = CapabilityIntegrationStatus.UNAVAILABLE
            else:
                # Rapido does not publish an open self-serve prefilled deep-link URI spec;
                # partner B2B approval is required before claiming location transfer.
                status = CapabilityIntegrationStatus.PARTNER_APPROVAL_REQUIRED

            return ProviderCapability(
                provider_name=ProviderId.RAPIDO,
                display_name="Rapido",
                supports_live_fares=mode == IntegrationStatus.LIVE_API and has_partner_key,
                supports_pickup_prefill=False,
                supports_destination_prefill=False,
                supports_vehicle_selection=False,
                supports_all_vehicle_view=False,
                supports_native_app=True,
                supports_web_booking=False,
                requires_partner_approval=True,
                integration_status=status,
                last_verified_at=VERIFIED_AT,
                documentation_reference="https://www.rapido.bike/CorporatePartner",
                limitations=(
                    "Rapido does not offer an officially documented public deep-link URL scheme for third-party consumer apps or a consumer web booking portal. "
                    "An authorized B2B/Corporate partnership is required for automated pickup/destination transfer. RideWise opens the official Rapido app/site and provides Copy Journey Details."
                ),
                supported_categories=[
                    RideCategory.BIKE,
                    RideCategory.AUTO,
                    RideCategory.MINI,
                ],
                allowed_hosts=("www.rapido.bike", "rapido.bike", "play.google.com"),
                allowed_schemes=("rapido", "https"),
            )

        raise KeyError(f"Unsupported provider: {provider}")

    def all(self) -> list[ProviderCapability]:
        return [
            self.get(ProviderId.UBER),
            self.get(ProviderId.OLA),
            self.get(ProviderId.RAPIDO),
        ]
