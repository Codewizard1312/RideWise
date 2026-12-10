"""Comprehensive unit tests for RideWise Fare Comparison Engine."""

from datetime import datetime, timedelta, timezone

from app.providers.base import ProviderFareQuote
from app.schemas.common import IntegrationStatus, ProviderId, QuoteSource, RideCategory
from app.services.comparison_engine import group_and_compare_quotes


def _make_quote(
    quote_id: str,
    provider: ProviderId,
    category: RideCategory,
    fare_min: float,
    fare_max: float | None = None,
    eta: int = 4,
    is_demo: bool = True,
    quote_source: QuoteSource = QuoteSource.DEMO,
    status: IntegrationStatus = IntegrationStatus.MOCK,
    expires_at: datetime | None = None,
) -> ProviderFareQuote:
    now = datetime.now(timezone.utc)
    return ProviderFareQuote(
        quote_id=quote_id,
        provider=provider,
        provider_display_name=provider.value.title(),
        category=category,
        provider_ride_type=f"{provider.value.title()} {category.value.title()}",
        estimated_fare_min=fare_min,
        estimated_fare_max=fare_max if fare_max is not None else fare_min,
        currency="INR",
        is_demo=is_demo,
        quote_source=quote_source,
        integration_status=status,
        eta_minutes=eta,
        estimated_duration_minutes=15,
        distance_km=4.2,
        quoted_at=now,
        expires_at=expires_at,
        booking_link_available=True,
        supports_route_deep_link=provider == ProviderId.UBER,
    )


def test_exact_demo_savings_math_matches_spec() -> None:
    """Uber Bike ₹65, Ola Bike ₹58, Rapido Bike ₹48 -> Cheapest Rapido, Savings ₹17 (26.15%)."""
    quotes = [
        _make_quote("q-uber", ProviderId.UBER, RideCategory.BIKE, 65.0),
        _make_quote("q-ola", ProviderId.OLA, RideCategory.BIKE, 58.0),
        _make_quote("q-rapido", ProviderId.RAPIDO, RideCategory.BIKE, 48.0),
    ]

    groups = group_and_compare_quotes(quotes, [RideCategory.BIKE])
    assert len(groups) == 1
    bike = groups[0]

    assert [q.provider for q in bike.quotes] == [
        ProviderId.RAPIDO,
        ProviderId.OLA,
        ProviderId.UBER,
    ]
    assert bike.cheapest_quote_id == "q-rapido"
    assert bike.savings is not None
    assert bike.savings.cheapest_provider == ProviderId.RAPIDO
    assert bike.savings.highest_provider == ProviderId.UBER
    assert bike.savings.savings_amount == 17.0
    assert bike.savings.savings_percentage == 26.15
    assert bike.savings.is_demo_based is True


def test_never_mixes_incompatible_ride_categories() -> None:
    quotes = [
        _make_quote("q-bike", ProviderId.RAPIDO, RideCategory.BIKE, 48.0),
        _make_quote("q-sedan", ProviderId.UBER, RideCategory.SEDAN, 240.0),
    ]

    groups = group_and_compare_quotes(quotes, [RideCategory.BIKE, RideCategory.SEDAN])
    assert len(groups) == 2
    assert [q.quote_id for q in groups[0].quotes] == ["q-bike"]
    assert [q.quote_id for q in groups[1].quotes] == ["q-sedan"]
    assert groups[0].savings is None
    assert groups[1].savings is None


def test_filters_expired_and_unavailable_quotes() -> None:
    now = datetime.now(timezone.utc)
    quotes = [
        _make_quote(
            "q-expired",
            ProviderId.UBER,
            RideCategory.AUTO,
            80.0,
            expires_at=now - timedelta(seconds=5),
        ),
        _make_quote(
            "q-unavail",
            ProviderId.OLA,
            RideCategory.AUTO,
            70.0,
            status=IntegrationStatus.UNAVAILABLE,
        ),
        _make_quote(
            "q-valid",
            ProviderId.RAPIDO,
            RideCategory.AUTO,
            62.0,
            expires_at=now + timedelta(minutes=3),
        ),
    ]

    groups = group_and_compare_quotes(quotes, [RideCategory.AUTO], now=now)
    assert [q.quote_id for q in groups[0].quotes] == ["q-valid"]
    assert groups[0].cheapest_quote_id == "q-valid"


def test_link_only_sorted_after_priced_quotes() -> None:
    quotes = [
        _make_quote(
            "q-link",
            ProviderId.OLA,
            RideCategory.MINI,
            0.0,
            is_demo=False,
            quote_source=QuoteSource.LINK_ONLY,
            status=IntegrationStatus.LINK_ONLY,
        ),
        _make_quote(
            "q-live",
            ProviderId.UBER,
            RideCategory.MINI,
            145.0,
            is_demo=False,
            quote_source=QuoteSource.LIVE_API,
            status=IntegrationStatus.LIVE_API,
        ),
    ]

    groups = group_and_compare_quotes(quotes, [RideCategory.MINI])
    assert [q.quote_id for q in groups[0].quotes] == ["q-live", "q-link"]
    assert groups[0].cheapest_quote_id == "q-live"
