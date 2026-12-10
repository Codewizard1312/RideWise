"""Tests for UberAdapter, OlaAdapter, RapidoAdapter across LIVE_API, MOCK, LINK_ONLY, and timeouts."""

from __future__ import annotations

import asyncio
import httpx

from app.providers.ola import OlaAdapter
from app.providers.rapido import RapidoAdapter
from app.providers.uber import UberAdapter
from app.schemas.common import (
    Coordinates,
    IntegrationStatus,
    LocationPoint,
    QuoteSource,
    RideCategory,
)

CP = LocationPoint(
    label="Connaught Place",
    address="Connaught Place, New Delhi",
    coordinates=Coordinates(latitude=28.6315, longitude=77.2167),
    city="Delhi NCR",
)
CYBER = LocationPoint(
    label="DLF CyberHub",
    address="DLF Cyber City, Gurugram",
    coordinates=Coordinates(latitude=28.4950, longitude=77.0895),
    city="Delhi NCR",
)


def test_mock_mode_labels_all_quotes_as_demo() -> None:
    async def _run() -> None:
        uber = UberAdapter(integration_mode=IntegrationStatus.MOCK, enable_demo_quotes=True)
        ola = OlaAdapter(integration_mode=IntegrationStatus.MOCK, enable_demo_quotes=True)
        rapido = RapidoAdapter(integration_mode=IntegrationStatus.MOCK, enable_demo_quotes=True)

        u_quotes = await uber.get_fare_estimates(CP, CYBER, [RideCategory.BIKE], 16.0, 35)
        o_quotes = await ola.get_fare_estimates(CP, CYBER, [RideCategory.BIKE], 16.0, 35)
        r_quotes = await rapido.get_fare_estimates(CP, CYBER, [RideCategory.BIKE], 16.0, 35)

        for q in [*u_quotes, *o_quotes, *r_quotes]:
            assert q.is_demo is True
            assert q.quote_source == QuoteSource.DEMO
            assert q.integration_status == IntegrationStatus.MOCK

    asyncio.run(_run())


def test_link_only_mode_without_demo_never_fabricates_prices() -> None:
    async def _run() -> None:
        ola = OlaAdapter(integration_mode=IntegrationStatus.LINK_ONLY, enable_demo_quotes=False)
        quotes = await ola.get_fare_estimates(CP, CYBER, [RideCategory.MINI], 10.0, 22)
        assert len(quotes) == 1
        assert quotes[0].quote_source == QuoteSource.LINK_ONLY
        assert quotes[0].estimated_fare_min == 0.0
        assert quotes[0].is_demo is False
        assert quotes[0].booking_link_available is True

    asyncio.run(_run())


def test_live_api_mode_parses_authorized_uber_response() -> None:
    def handler(request: httpx.Request) -> httpx.Response:
        assert request.headers["Authorization"] == "Token test-uber-token"
        return httpx.Response(
            200,
            json={
                "prices": [
                    {
                        "display_name": "Uber Go",
                        "low_estimate": 210,
                        "high_estimate": 240,
                        "duration": 1800,
                        "distance": 14.5,
                    }
                ]
            },
        )

    async def _run() -> None:
        transport = httpx.MockTransport(handler)
        async with httpx.AsyncClient(transport=transport) as client:
            uber = UberAdapter(
                integration_mode=IntegrationStatus.LIVE_API,
                enable_demo_quotes=False,
                server_token="test-uber-token",
                http_client=client,
            )
            quotes = await uber.get_fare_estimates(CP, CYBER, [RideCategory.MINI], 14.5, 30)
            assert len(quotes) == 1
            assert quotes[0].quote_source == QuoteSource.LIVE_API
            assert quotes[0].is_demo is False
            assert quotes[0].estimated_fare_min == 210.0
            assert quotes[0].estimated_fare_max == 240.0

    asyncio.run(_run())


def test_live_api_timeout_falls_back_to_link_only_without_fake_prices() -> None:
    async def slow_handler(_: httpx.Request) -> httpx.Response:
        await asyncio.sleep(0.5)
        return httpx.Response(200, json={"estimates": []})

    async def _run() -> None:
        transport = httpx.MockTransport(slow_handler)
        async with httpx.AsyncClient(transport=transport) as client:
            rapido = RapidoAdapter(
                integration_mode=IntegrationStatus.LIVE_API,
                enable_demo_quotes=False,
                timeout_seconds=0.05,
                api_key="test-key",
                http_client=client,
            )
            quotes = await rapido.get_fare_estimates(CP, CYBER, [RideCategory.BIKE], 5.0, 12)
            assert len(quotes) == 1
            assert quotes[0].quote_source == QuoteSource.LINK_ONLY
            assert quotes[0].estimated_fare_min == 0.0

    asyncio.run(_run())


def test_booking_deep_links_for_all_providers() -> None:
    uber_links = UberAdapter().generate_booking_link(CP, CYBER, RideCategory.BIKE)
    ola_links = OlaAdapter().generate_booking_link(CP, CYBER, RideCategory.AUTO)
    rapido_links = RapidoAdapter().generate_booking_link(CP, CYBER, RideCategory.BIKE)

    assert uber_links.passes_pickup_and_destination is True
    assert "pickup%5Blatitude%5D=28.631500" in uber_links.web_booking_url
    assert uber_links.app_deep_link is not None

    assert ola_links.passes_pickup_and_destination is False
    assert ola_links.web_booking_url == "https://book.olacabs.com/"

    assert rapido_links.passes_pickup_and_destination is False
    assert rapido_links.web_booking_url == "https://www.rapido.bike/"
