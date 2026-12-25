"""Provider-specific booking adapters, strict URL allowlist validation, and JourneyContext handling."""

from __future__ import annotations

from abc import ABC, abstractmethod
from dataclasses import dataclass
from typing import Literal
from urllib.parse import urlencode, urlparse

from app.core.config import Settings, get_settings
from app.providers.capabilities import (
    CapabilityIntegrationStatus,
    ProviderCapability,
    ProviderCapabilityRegistry,
)
from app.schemas.common import IntegrationStatus, LocationPoint, ProviderId, RideCategory


BookingModeLiteral = Literal["view_all", "selected_vehicle"]
PlatformLiteral = Literal["web", "pwa", "android"]

# Verified official Uber Ride Request parameters do not include unauthenticated static Delhi product UUIDs
# across all partner apps unless explicitly passed or configured. When provided (product_id), Mode B attaches it.
OLA_DEEP_LINK_CATEGORY_MAP: dict[RideCategory, str] = {
    RideCategory.BIKE: "bike",
    RideCategory.AUTO: "auto",
    RideCategory.MINI: "mini",
    RideCategory.SEDAN: "prime",
    RideCategory.SUV: "prime_suv",
}

UBER_DELHI_PRODUCT_LABELS: dict[RideCategory, str] = {
    RideCategory.BIKE: "Uber Moto",
    RideCategory.AUTO: "Uber Auto",
    RideCategory.MINI: "Uber Go",
    RideCategory.SEDAN: "Uber Premier",
    RideCategory.SUV: "Uber XL",
}


@dataclass(frozen=True)
class JourneyTransferPayload:
    journey_id: str
    pickup: LocationPoint
    destination: LocationPoint
    distance_km: float | None = None
    duration_minutes: float | None = None
    selected_category: RideCategory | None = None
    product_id: str | None = None


@dataclass(frozen=True)
class BookingLinkResult:
    app_deep_link: str | None
    web_booking_url: str
    booking_url: str
    fallback_url: str
    android_package_name: str
    play_store_url: str
    passes_pickup_and_destination: bool
    pickup_transfer_supported: bool
    destination_transfer_supported: bool
    vehicle_selection_supported: bool
    transferred_fields: list[str]
    missing_fields: list[str]
    user_message: str


def validate_provider_url(
    url: str,
    capability: ProviderCapability,
) -> str:
    """Reject untrusted schemes/hosts to prevent open redirect or injection vulnerabilities."""
    parsed = urlparse(url)
    scheme = parsed.scheme.lower()
    if scheme not in capability.allowed_schemes:
        raise ValueError(
            f"Disallowed URL scheme '{scheme}' for provider {capability.provider_name.value}."
        )
    if scheme == "https":
        host = (parsed.hostname or "").lower()
        if host not in capability.allowed_hosts:
            raise ValueError(
                f"Untrusted host '{host}' for provider {capability.provider_name.value}."
            )
    return url


def _validate_coordinates_and_addresses(journey: JourneyTransferPayload) -> None:
    p = journey.pickup
    d = journey.destination
    if not p.address.strip() or not p.label.strip():
        raise ValueError("Pickup address and label are required.")
    if not d.address.strip() or not d.label.strip():
        raise ValueError("Destination address and label are required.")
    lat_diff = abs(p.coordinates.latitude - d.coordinates.latitude)
    lng_diff = abs(p.coordinates.longitude - d.coordinates.longitude)
    if lat_diff < 0.0002 and lng_diff < 0.0002:
        raise ValueError("Pickup and destination coordinates must be distinct.")


class ProviderBookingAdapter(ABC):
    """Independent per-provider contract implementing prefill & capability verification."""

    provider_id: ProviderId
    android_package_name: str
    play_store_url: str

    def __init__(self, settings: Settings | None = None) -> None:
        self._settings = settings or get_settings()
        self._registry = ProviderCapabilityRegistry(self._settings)

    def get_capabilities(self) -> ProviderCapability:
        return self._registry.get(self.provider_id)

    def validate_journey(self, journey: JourneyTransferPayload) -> None:
        _validate_coordinates_and_addresses(journey)

    @abstractmethod
    def generate_booking_link(
        self,
        journey: JourneyTransferPayload,
        booking_mode: BookingModeLiteral = "view_all",
        vehicle_category: RideCategory | None = None,
        product_id: str | None = None,
        platform: PlatformLiteral = "web",
    ) -> BookingLinkResult:
        """Generate primary booking URL (deep link / web), fallback URL, and transfer metadata."""

    @abstractmethod
    def generate_web_fallback(
        self,
        journey: JourneyTransferPayload,
        booking_mode: BookingModeLiteral = "view_all",
        vehicle_category: RideCategory | None = None,
        product_id: str | None = None,
    ) -> str:
        """Generate the official HTTPS fallback URL."""

    def supports_prefilled_pickup(self) -> bool:
        return self.get_capabilities().supports_pickup_prefill

    def supports_prefilled_destination(self) -> bool:
        return self.get_capabilities().supports_destination_prefill

    def supports_vehicle_selection(self) -> bool:
        return self.get_capabilities().supports_vehicle_selection

    def supports_category_selection(self) -> bool:
        return self.get_capabilities().supports_all_vehicle_view

    def supports_live_quotes(self) -> bool:
        return self.get_capabilities().supports_live_fares


class UberBookingAdapter(ProviderBookingAdapter):
    """
    Uber official Universal Link (`https://m.uber.com/ul/?action=setPickup`) & custom scheme (`uber://?action=setPickup`).
    Documented query parameters:
    - pickup[latitude], pickup[longitude], pickup[nickname], pickup[formatted_address]
    - dropoff[latitude], dropoff[longitude], dropoff[nickname], dropoff[formatted_address]
    - product_id (optional: Mode B includes verified product_id when supplied; Mode A omits product_id so Uber shows all vehicles)
    """

    provider_id = ProviderId.UBER
    android_package_name = "com.ubercab"
    play_store_url = "https://play.google.com/store/apps/details?id=com.ubercab"

    def _build_query_params(
        self,
        journey: JourneyTransferPayload,
        booking_mode: BookingModeLiteral,
        product_id: str | None,
    ) -> tuple[str, list[str], list[str]]:
        p = journey.pickup
        d = journey.destination
        params: dict[str, str] = {
            "action": "setPickup",
            "pickup[latitude]": f"{p.coordinates.latitude:.6f}",
            "pickup[longitude]": f"{p.coordinates.longitude:.6f}",
            "pickup[nickname]": p.label,
            "pickup[formatted_address]": p.address,
            "dropoff[latitude]": f"{d.coordinates.latitude:.6f}",
            "dropoff[longitude]": f"{d.coordinates.longitude:.6f}",
            "dropoff[nickname]": d.label,
            "dropoff[formatted_address]": d.address,
        }
        transferred = [
            "pickup_latitude",
            "pickup_longitude",
            "pickup_nickname",
            "pickup_formatted_address",
            "dropoff_latitude",
            "dropoff_longitude",
            "dropoff_nickname",
            "dropoff_formatted_address",
        ]
        missing: list[str] = []

        effective_product_id = (product_id or journey.product_id or "").strip()
        if booking_mode == "selected_vehicle":
            if effective_product_id:
                params["product_id"] = effective_product_id
                transferred.append("product_id")
            else:
                missing.append("product_id (Uber opens all vehicles when city product UUID is unavailable)")
        return urlencode(params), transferred, missing

    def generate_web_fallback(
        self,
        journey: JourneyTransferPayload,
        booking_mode: BookingModeLiteral = "view_all",
        vehicle_category: RideCategory | None = None,
        product_id: str | None = None,
    ) -> str:
        self.validate_journey(journey)
        cap = self.get_capabilities()
        qs, _, _ = self._build_query_params(journey, booking_mode, product_id)
        return validate_provider_url(f"https://m.uber.com/ul/?{qs}", cap)

    def generate_booking_link(
        self,
        journey: JourneyTransferPayload,
        booking_mode: BookingModeLiteral = "view_all",
        vehicle_category: RideCategory | None = None,
        product_id: str | None = None,
        platform: PlatformLiteral = "web",
    ) -> BookingLinkResult:
        self.validate_journey(journey)
        cap = self.get_capabilities()
        qs, transferred, missing = self._build_query_params(journey, booking_mode, product_id)
        app_link = validate_provider_url(f"uber://?{qs}", cap)
        web_link = validate_provider_url(f"https://m.uber.com/ul/?{qs}", cap)
        category_hint = UBER_DELHI_PRODUCT_LABELS.get(vehicle_category) if vehicle_category else None

        if booking_mode == "selected_vehicle" and (product_id or journey.product_id):
            msg = (
                f"Uber will open with {journey.pickup.label} -> {journey.destination.label} "
                f"and your selected vehicle pre-filled."
            )
        elif booking_mode == "selected_vehicle" and category_hint:
            msg = (
                f"Uber will open with {journey.pickup.label} -> {journey.destination.label} pre-filled. "
                f"Choose {category_hint} inside Uber to confirm."
            )
        else:
            msg = (
                f"Uber will open with {journey.pickup.label} -> {journey.destination.label} "
                f"populated so you can compare all available Uber vehicle categories."
            )

        primary = app_link if platform == "android" else web_link
        fallback = web_link

        return BookingLinkResult(
            app_deep_link=app_link,
            web_booking_url=web_link,
            booking_url=primary,
            fallback_url=fallback,
            android_package_name=self.android_package_name,
            play_store_url=self.play_store_url,
            passes_pickup_and_destination=True,
            pickup_transfer_supported=True,
            destination_transfer_supported=True,
            vehicle_selection_supported=True,
            transferred_fields=transferred,
            missing_fields=missing,
            user_message=msg,
        )


class OlaBookingAdapter(ProviderBookingAdapter):
    """
    Ola deep-link integration (`olacabs://app/launch` / `https://book.olacabs.com/`).
    Per developers.olacabs.com/docs/deep-linking, prefill parameters (`lat`, `lng`, `drop_lat`,
    `drop_lng`, `address`, `drop_address`, `category`) require an authorized `utm_source` /
    partner `X-APP-TOKEN` (`OLA_APP_TOKEN`). Without it, RideWise does not guess unverified transfer
    and opens Ola cleanly with a Copy Journey Details fallback.
    """

    provider_id = ProviderId.OLA
    android_package_name = "com.olacabs.customer"
    play_store_url = "https://play.google.com/store/apps/details?id=com.olacabs.customer"

    def _build_params_if_authorized(
        self,
        journey: JourneyTransferPayload,
        booking_mode: BookingModeLiteral,
        vehicle_category: RideCategory | None,
    ) -> tuple[str | None, list[str], list[str]]:
        token = self._settings.ola_app_token.strip()
        if not token:
            return (
                None,
                [],
                ["pickup", "destination", "category (Ola partner X-APP-TOKEN / utm_source required)"],
            )

        p = journey.pickup
        d = journey.destination
        params: dict[str, str] = {
            "lat": f"{p.coordinates.latitude:.6f}",
            "lng": f"{p.coordinates.longitude:.6f}",
            "drop_lat": f"{d.coordinates.latitude:.6f}",
            "drop_lng": f"{d.coordinates.longitude:.6f}",
            "address": p.address,
            "drop_address": d.address,
            "landing_page": "bk",
            "utm_source": token,
        }
        transferred = ["lat", "lng", "drop_lat", "drop_lng", "address", "drop_address", "utm_source"]
        missing: list[str] = []

        if booking_mode == "selected_vehicle" and vehicle_category in OLA_DEEP_LINK_CATEGORY_MAP:
            params["category"] = OLA_DEEP_LINK_CATEGORY_MAP[vehicle_category]
            transferred.append("category")

        return urlencode(params), transferred, missing

    def generate_web_fallback(
        self,
        journey: JourneyTransferPayload,
        booking_mode: BookingModeLiteral = "view_all",
        vehicle_category: RideCategory | None = None,
        product_id: str | None = None,
    ) -> str:
        self.validate_journey(journey)
        cap = self.get_capabilities()
        qs, _, _ = self._build_params_if_authorized(journey, booking_mode, vehicle_category)
        raw = f"https://book.olacabs.com/?{qs}" if qs else "https://book.olacabs.com/"
        return validate_provider_url(raw, cap)

    def generate_booking_link(
        self,
        journey: JourneyTransferPayload,
        booking_mode: BookingModeLiteral = "view_all",
        vehicle_category: RideCategory | None = None,
        product_id: str | None = None,
        platform: PlatformLiteral = "web",
    ) -> BookingLinkResult:
        self.validate_journey(journey)
        cap = self.get_capabilities()
        qs, transferred, missing = self._build_params_if_authorized(journey, booking_mode, vehicle_category)

        if qs:
            app_link = validate_provider_url(f"olacabs://app/launch?{qs}", cap)
            web_link = validate_provider_url(f"https://book.olacabs.com/?{qs}", cap)
            passes_both = True
            msg = f"Ola will open with {journey.pickup.label} -> {journey.destination.label} transferred via your authorized partner token."
        else:
            app_link = validate_provider_url("olacabs://app/launch", cap)
            web_link = validate_provider_url("https://book.olacabs.com/", cap)
            passes_both = False
            msg = (
                "Ola requires an authorized partner X-APP-TOKEN (utm_source) to accept prefilled locations. "
                "Opening Ola directly — use Copy Journey Details below to paste your pickup and drop."
            )

        primary = app_link if platform == "android" else web_link
        return BookingLinkResult(
            app_deep_link=app_link,
            web_booking_url=web_link,
            booking_url=primary,
            fallback_url=web_link,
            android_package_name=self.android_package_name,
            play_store_url=self.play_store_url,
            passes_pickup_and_destination=passes_both,
            pickup_transfer_supported=passes_both,
            destination_transfer_supported=passes_both,
            vehicle_selection_supported=passes_both,
            transferred_fields=transferred,
            missing_fields=missing,
            user_message=msg,
        )


class RapidoBookingAdapter(ProviderBookingAdapter):
    """
    Rapido integration adapter.
    Verified facts from https://www.rapido.bike/:
    - Rapido does NOT publish a public consumer deep-link URI specification for third-party prefill.
    - Rapido does NOT provide a consumer web ride-booking portal (`https://www.rapido.bike/` is marketing/B2B).
    - Do not fabricate undocumented parameters or private APIs. Opens official Rapido app / website cleanly with Copy Journey Details fallback.
    """

    provider_id = ProviderId.RAPIDO
    android_package_name = "com.rapido.passenger"
    play_store_url = "https://play.google.com/store/apps/details?id=com.rapido.passenger"

    def generate_web_fallback(
        self,
        journey: JourneyTransferPayload,
        booking_mode: BookingModeLiteral = "view_all",
        vehicle_category: RideCategory | None = None,
        product_id: str | None = None,
    ) -> str:
        self.validate_journey(journey)
        cap = self.get_capabilities()
        return validate_provider_url("https://www.rapido.bike/", cap)

    def generate_booking_link(
        self,
        journey: JourneyTransferPayload,
        booking_mode: BookingModeLiteral = "view_all",
        vehicle_category: RideCategory | None = None,
        product_id: str | None = None,
        platform: PlatformLiteral = "web",
    ) -> BookingLinkResult:
        self.validate_journey(journey)
        cap = self.get_capabilities()
        app_link = validate_provider_url("rapido://", cap)
        web_link = validate_provider_url("https://www.rapido.bike/", cap)
        primary = app_link if platform == "android" else web_link
        fallback = self.play_store_url if platform == "android" else web_link

        return BookingLinkResult(
            app_deep_link=app_link,
            web_booking_url=web_link,
            booking_url=primary,
            fallback_url=fallback,
            android_package_name=self.android_package_name,
            play_store_url=self.play_store_url,
            passes_pickup_and_destination=False,
            pickup_transfer_supported=False,
            destination_transfer_supported=False,
            vehicle_selection_supported=False,
            transferred_fields=[],
            missing_fields=[
                "pickup (Rapido partner integration required for prefill)",
                "destination (Rapido partner integration required for prefill)",
                "vehicle_category (select Bike, Auto, or Cab inside Rapido app)",
            ],
            user_message=(
                "Rapido does not currently support public third-party location prefill without a commercial B2B partner API. "
                "Open the Rapido app and use Copy Journey Details to paste your pickup & destination."
            ),
        )


class BookingAdapterRegistry:
    def __init__(self, settings: Settings | None = None) -> None:
        cfg = settings or get_settings()
        self._adapters: dict[ProviderId, ProviderBookingAdapter] = {
            ProviderId.UBER: UberBookingAdapter(cfg),
            ProviderId.OLA: OlaBookingAdapter(cfg),
            ProviderId.RAPIDO: RapidoBookingAdapter(cfg),
        }

    def get(self, provider_id: ProviderId) -> ProviderBookingAdapter:
        if provider_id not in self._adapters:
            raise KeyError(f"Unknown booking adapter: {provider_id}")
        return self._adapters[provider_id]

    def all(self) -> list[ProviderBookingAdapter]:
        return [
            self._adapters[ProviderId.UBER],
            self._adapters[ProviderId.OLA],
            self._adapters[ProviderId.RAPIDO],
        ]
