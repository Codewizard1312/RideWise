"""Tests for provider booking adapters, capability registry, allowlists, and Delhi NCR journey transfer."""

from __future__ import annotations

from urllib.parse import parse_qs, urlparse

import pytest
from fastapi.testclient import TestClient

from app.core.config import Settings
from app.core.database import reset_db_manager
from app.main import create_app
from app.middleware.rate_limit import rate_limiter
from app.providers.booking_adapters import (
    BookingAdapterRegistry,
    JourneyTransferPayload,
    OlaBookingAdapter,
    RapidoBookingAdapter,
    UberBookingAdapter,
    validate_provider_url,
)
from app.providers.capabilities import (
    CapabilityIntegrationStatus,
    ProviderCapabilityRegistry,
)
from app.schemas.common import Coordinates, LocationPoint, ProviderId, RideCategory


DELHI_NCR_TEST_ROUTES = [
    (
        "Khanpur to India Gate",
        LocationPoint(
            label="Khanpur",
            address="Khanpur, New Delhi, Delhi 110062",
            coordinates=Coordinates(latitude=28.5136, longitude=77.2329),
            city="Delhi NCR",
        ),
        LocationPoint(
            label="India Gate",
            address="India Gate, Kartavya Path, New Delhi, Delhi 110001",
            coordinates=Coordinates(latitude=28.6129, longitude=77.2295),
            city="Delhi NCR",
        ),
    ),
    (
        "Saket Metro Station to Connaught Place",
        LocationPoint(
            label="Saket Metro Station",
            address="Saket Metro Station, Saidulajab, New Delhi, Delhi 110030",
            coordinates=Coordinates(latitude=28.5205, longitude=77.2016),
            city="Delhi NCR",
        ),
        LocationPoint(
            label="Connaught Place",
            address="Connaught Place, Rajiv Chowk, New Delhi, Delhi 110001",
            coordinates=Coordinates(latitude=28.6315, longitude=77.2167),
            city="Delhi NCR",
        ),
    ),
    (
        "New Delhi Railway Station to IGI Airport",
        LocationPoint(
            label="New Delhi Railway Station",
            address="Ajmeri Gate Side, New Delhi Railway Station, Delhi 110002",
            coordinates=Coordinates(latitude=28.6419, longitude=77.2194),
            city="Delhi NCR",
        ),
        LocationPoint(
            label="IGI Airport Terminal 3",
            address="Terminal 3, Indira Gandhi International Airport, New Delhi 110037",
            coordinates=Coordinates(latitude=28.5562, longitude=77.1000),
            city="Delhi NCR",
        ),
    ),
    (
        "Faridabad to Gurugram",
        LocationPoint(
            label="NIT Faridabad",
            address="NIT Sector 21A, Faridabad, Haryana 121001",
            coordinates=Coordinates(latitude=28.4089, longitude=77.3178),
            city="Delhi NCR",
        ),
        LocationPoint(
            label="CyberHub Gurugram",
            address="DLF Cyber City Phase 2, Gurugram, Haryana 122002",
            coordinates=Coordinates(latitude=28.4950, longitude=77.0895),
            city="Delhi NCR",
        ),
    ),
]


def test_capability_registry_truthful_default_statuses() -> None:
    reg = ProviderCapabilityRegistry(Settings())
    uber = reg.get(ProviderId.UBER)
    ola = reg.get(ProviderId.OLA)
    rapido = reg.get(ProviderId.RAPIDO)

    assert uber.integration_status == CapabilityIntegrationStatus.FULL_JOURNEY_TRANSFER
    assert uber.supports_pickup_prefill is True
    assert uber.supports_destination_prefill is True
    assert uber.supports_all_vehicle_view is True

    # Default (no OLA_APP_TOKEN): honest partner approval requirement
    assert ola.integration_status == CapabilityIntegrationStatus.PARTNER_APPROVAL_REQUIRED
    assert ola.supports_pickup_prefill is False
    assert ola.supports_destination_prefill is False

    # Rapido has no public consumer deep-link prefill specification
    assert rapido.integration_status == CapabilityIntegrationStatus.PARTNER_APPROVAL_REQUIRED
    assert rapido.supports_pickup_prefill is False
    assert rapido.supports_destination_prefill is False


def test_ola_capability_upgrades_only_when_partner_token_configured() -> None:
    settings = Settings(ola_app_token="approved-utm-token")
    reg = ProviderCapabilityRegistry(settings)
    ola_cap = reg.get(ProviderId.OLA)
    assert ola_cap.integration_status == CapabilityIntegrationStatus.FULL_JOURNEY_TRANSFER
    assert ola_cap.supports_pickup_prefill is True
    assert ola_cap.supports_destination_prefill is True

    adapter = OlaBookingAdapter(settings)
    _, pickup, dest = DELHI_NCR_TEST_ROUTES[0]
    res = adapter.generate_booking_link(
        JourneyTransferPayload(journey_id="j-ola-1", pickup=pickup, destination=dest),
        booking_mode="selected_vehicle",
        vehicle_category=RideCategory.AUTO,
    )
    assert res.passes_pickup_and_destination is True
    assert "utm_source=approved-utm-token" in res.web_booking_url
    assert "drop_lat=28.612900" in res.web_booking_url
    assert "category=auto" in res.web_booking_url


@pytest.mark.parametrize("route_name,pickup,destination", DELHI_NCR_TEST_ROUTES)
def test_uber_full_journey_transfer_across_delhi_ncr_routes(
    route_name: str,
    pickup: LocationPoint,
    destination: LocationPoint,
) -> None:
    adapter = UberBookingAdapter(Settings())
    journey = JourneyTransferPayload(
        journey_id=f"j-{route_name.lower().replace(' ', '-')}",
        pickup=pickup,
        destination=destination,
        distance_km=12.4,
        duration_minutes=32,
    )

    # Mode A: View All Vehicles (must omit product_id)
    mode_a = adapter.generate_booking_link(journey, booking_mode="view_all", platform="web")
    parsed_a = urlparse(mode_a.web_booking_url)
    qs_a = parse_qs(parsed_a.query)

    assert parsed_a.scheme == "https"
    assert parsed_a.netloc == "m.uber.com"
    assert qs_a["action"] == ["setPickup"]
    assert qs_a["pickup[latitude]"] == [f"{pickup.coordinates.latitude:.6f}"]
    assert qs_a["pickup[longitude]"] == [f"{pickup.coordinates.longitude:.6f}"]
    assert qs_a["pickup[nickname]"] == [pickup.label]
    assert qs_a["pickup[formatted_address]"] == [pickup.address]
    assert qs_a["dropoff[latitude]"] == [f"{destination.coordinates.latitude:.6f}"]
    assert qs_a["dropoff[longitude]"] == [f"{destination.coordinates.longitude:.6f}"]
    assert qs_a["dropoff[nickname]"] == [destination.label]
    assert qs_a["dropoff[formatted_address]"] == [destination.address]
    assert "product_id" not in qs_a

    # Mode B: Selected vehicle with verified product_id
    mode_b = adapter.generate_booking_link(
        journey,
        booking_mode="selected_vehicle",
        vehicle_category=RideCategory.MINI,
        product_id="uber-go-delhi-id",
        platform="android",
    )
    qs_b = parse_qs(urlparse(mode_b.app_deep_link or "").query)
    assert mode_b.booking_url.startswith("uber://?")
    assert qs_b["product_id"] == ["uber-go-delhi-id"]


def test_rapido_never_fabricates_location_parameters() -> None:
    adapter = RapidoBookingAdapter(Settings())
    _, pickup, destination = DELHI_NCR_TEST_ROUTES[1]
    res = adapter.generate_booking_link(
        JourneyTransferPayload(journey_id="j-rapido", pickup=pickup, destination=destination),
        booking_mode="view_all",
        platform="android",
    )
    assert res.passes_pickup_and_destination is False
    assert res.pickup_transfer_supported is False
    assert res.destination_transfer_supported is False
    assert res.app_deep_link == "rapido://"
    assert res.web_booking_url == "https://www.rapido.bike/"
    assert len(res.missing_fields) >= 2


def test_url_allowlist_blocks_open_redirect_attempts() -> None:
    cap = ProviderCapabilityRegistry(Settings()).get(ProviderId.UBER)
    with pytest.raises(ValueError):
        validate_provider_url("https://evil.example.com/phish", cap)
    with pytest.raises(ValueError):
        validate_provider_url("javascript:alert(1)", cap)


def test_rejects_identical_pickup_and_destination() -> None:
    adapter = BookingAdapterRegistry(Settings()).get(ProviderId.UBER)
    _, pickup, _ = DELHI_NCR_TEST_ROUTES[0]
    with pytest.raises(ValueError):
        adapter.generate_booking_link(
            JourneyTransferPayload(journey_id="j-bad", pickup=pickup, destination=pickup)
        )


def test_capabilities_and_redirect_api_endpoints(tmp_path) -> None:
    db_file = tmp_path / "test_capabilities.db"
    reset_db_manager(f"sqlite:///{db_file}")
    rate_limiter.reset()
    app = create_app()
    with TestClient(app) as client:
        caps_res = client.get("/api/v1/providers/capabilities")
        assert caps_res.status_code == 200
        providers = {p["providerName"]: p for p in caps_res.json()["providers"]}
        assert providers["uber"]["integrationStatus"] == "FULL_JOURNEY_TRANSFER"
        assert providers["ola"]["integrationStatus"] == "PARTNER_APPROVAL_REQUIRED"
        assert providers["rapido"]["integrationStatus"] == "PARTNER_APPROVAL_REQUIRED"

        _, pickup, dest = DELHI_NCR_TEST_ROUTES[2]
        redirect_res = client.post(
            "/api/v1/bookings/redirect",
            json={
                "journeyId": "standalone-journey-ndls-igi",
                "provider": "uber",
                "bookingMode": "view_all",
                "pickup": pickup.model_dump(by_alias=True),
                "destination": dest.model_dump(by_alias=True),
                "distanceKm": 16.5,
                "durationMinutes": 35,
                "platform": "web",
            },
        )
        assert redirect_res.status_code == 200
        body = redirect_res.json()
        assert body["integrationStatus"] == "FULL_JOURNEY_TRANSFER"
        assert body["pickupTransferSupported"] is True
        assert body["destinationTransferSupported"] is True
        assert body["quoteStatus"] == "NOT_APPLICABLE"
        assert "pickup%5Blatitude%5D=28.641900" in body["bookingUrl"]
        assert "dropoff%5Bnickname%5D=IGI+Airport+Terminal+3" in body["bookingUrl"]
