"""End-to-end API integration tests: auth, RLS user isolation, comparison, booking redirect, admin guard."""

from __future__ import annotations

from datetime import datetime, timedelta, timezone

import pytest
from fastapi.testclient import TestClient

from app.core.config import get_settings
from app.core.database import reset_db_manager
from app.main import create_app
from app.middleware.rate_limit import rate_limiter
from app.models.entities import ProviderQuoteModel
from app.repositories.ridewise_repo import RideWiseRepository
from app.services.auth_service import create_access_token


@pytest.fixture()
def client(tmp_path):
    db_file = tmp_path / "test_ridewise.db"
    reset_db_manager(f"sqlite:///{db_file}")
    rate_limiter.reset()
    app = create_app()
    with TestClient(app) as test_client:
        yield test_client


def test_guest_compare_and_booking_redirect_flow(client: TestClient) -> None:
    payload = {
        "pickup": {
            "label": "Connaught Place",
            "address": "Connaught Place, New Delhi",
            "coordinates": {"latitude": 28.6315, "longitude": 77.2167},
            "city": "Delhi NCR",
        },
        "destination": {
            "label": "DLF CyberHub",
            "address": "DLF Cyber City, Gurugram",
            "coordinates": {"latitude": 28.4950, "longitude": 77.0895},
            "city": "Delhi NCR",
        },
        "categories": ["bike", "auto"],
        "includeDemoQuotes": True,
    }

    res = client.post("/api/v1/rides/compare", json=payload)
    assert res.status_code == 200
    data = res.json()
    assert data["containsDemoQuotes"] is True
    assert len(data["groups"]) == 2

    bike_group = data["groups"][0]
    assert bike_group["category"] == "bike"
    assert len(bike_group["quotes"]) == 3
    cheapest_quote = bike_group["quotes"][0]
    assert cheapest_quote["isDemo"] is True

    # Booking redirect for the cheapest quote
    redirect_res = client.post(
        "/api/v1/bookings/redirect",
        json={
            "searchId": data["searchId"],
            "quoteId": cheapest_quote["quoteId"],
            "provider": cheapest_quote["provider"],
            "category": "bike",
            "pickup": payload["pickup"],
            "destination": payload["destination"],
            "platform": "web",
        },
    )
    assert redirect_res.status_code == 200
    redirect_data = redirect_res.json()
    assert redirect_data["status"] == "GENERATED"
    assert redirect_data["quoteFresh"] is True
    assert "confirmed by the provider" in redirect_data["disclaimer"].lower()


def test_user_data_isolation_across_favourites_and_history(client: TestClient) -> None:
    u1 = client.post(
        "/api/v1/auth/register",
        json={"email": "user1@ridewise.in", "password": "Password123!", "fullName": "User One"},
    )
    assert u1.status_code == 201
    token1 = u1.json()["accessToken"]

    u2 = client.post(
        "/api/v1/auth/register",
        json={"email": "user2@ridewise.in", "password": "Password123!", "fullName": "User Two"},
    )
    assert u2.status_code == 201
    token2 = u2.json()["accessToken"]

    # User 1 saves a favourite location
    fav_res = client.post(
        "/api/v1/locations/favourites",
        headers={"Authorization": f"Bearer {token1}"},
        json={
            "label": "Home",
            "tag": "home",
            "location": {
                "label": "Hauz Khas",
                "address": "Hauz Khas, New Delhi",
                "coordinates": {"latitude": 28.5434, "longitude": 77.2066},
            },
        },
    )
    assert fav_res.status_code == 201
    fav_id = fav_res.json()["id"]

    # User 2 cannot see or delete User 1's favourite location
    u2_list = client.get(
        "/api/v1/locations/favourites",
        headers={"Authorization": f"Bearer {token2}"},
    )
    assert u2_list.status_code == 200
    assert u2_list.json()["items"] == []

    u2_del = client.delete(
        f"/api/v1/locations/favourites/{fav_id}",
        headers={"Authorization": f"Bearer {token2}"},
    )
    assert u2_del.status_code == 404

    # User 1 executes a comparison -> only User 1 sees it in history and GET /{searchId}
    cmp_res = client.post(
        "/api/v1/rides/compare",
        headers={"Authorization": f"Bearer {token1}"},
        json={
            "pickup": {
                "label": "India Gate",
                "address": "India Gate, New Delhi",
                "coordinates": {"latitude": 28.6129, "longitude": 77.2295},
            },
            "destination": {
                "label": "Noida Sec 18",
                "address": "Sector 18, Noida",
                "coordinates": {"latitude": 28.5708, "longitude": 77.3261},
            },
            "categories": ["auto"],
        },
    )
    assert cmp_res.status_code == 200
    search_id = cmp_res.json()["searchId"]

    u2_fetch = client.get(
        f"/api/v1/rides/{search_id}",
        headers={"Authorization": f"Bearer {token2}"},
    )
    assert u2_fetch.status_code == 404


def test_admin_dashboard_rejects_normal_user_and_allows_admin(client: TestClient) -> None:
    u1 = client.post(
        "/api/v1/auth/register",
        json={"email": "commuter@ridewise.in", "password": "Password123!"},
    )
    user_token = u1.json()["accessToken"]

    forbidden = client.get(
        "/api/v1/admin/overview",
        headers={"Authorization": f"Bearer {user_token}"},
    )
    assert forbidden.status_code == 403

    settings = get_settings()
    admin_token = create_access_token(
        user_id="00000000-0000-0000-0000-000000000999",
        email="admin@ridewise.in",
        role="admin",
        settings=settings,
    )
    allowed = client.get(
        "/api/v1/admin/overview",
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert allowed.status_code == 200
    body = allowed.json()
    assert "totalRegisteredUsers" in body
    assert "quoteDistribution" in body


def test_locations_autocomplete_and_reverse_geocode(client: TestClient) -> None:
    auto = client.get("/api/v1/locations/autocomplete?q=CyberHub")
    assert auto.status_code == 200
    assert len(auto.json()["suggestions"]) >= 1

    rev = client.get("/api/v1/locations/reverse?lat=28.6315&lng=77.2167")
    assert rev.status_code == 200
    assert "Connaught Place" in rev.json()["label"]


def test_expired_quote_is_flagged_on_booking_redirect(client: TestClient) -> None:
    cmp_res = client.post(
        "/api/v1/rides/compare",
        json={
            "pickup": {
                "label": "Connaught Place",
                "address": "Connaught Place, New Delhi",
                "coordinates": {"latitude": 28.6315, "longitude": 77.2167},
            },
            "destination": {
                "label": "IGI Airport",
                "address": "IGI Airport T3, New Delhi",
                "coordinates": {"latitude": 28.5562, "longitude": 77.1000},
            },
            "categories": ["mini"],
        },
    )
    data = cmp_res.json()
    quote = data["groups"][0]["quotes"][0]

    # Manually expire the quote in DB
    import asyncio
    from sqlalchemy import update
    from app.core.database import get_db_manager

    async def _expire() -> None:
        mgr = get_db_manager()
        async for session in mgr.session():
            await session.execute(
                update(ProviderQuoteModel)
                .where(ProviderQuoteModel.quote_id == quote["quoteId"])
                .values(expires_at=datetime.now(timezone.utc) - timedelta(minutes=1))
            )
            await session.commit()

    asyncio.run(_expire())

    redirect_res = client.post(
        "/api/v1/bookings/redirect",
        json={
            "searchId": data["searchId"],
            "quoteId": quote["quoteId"],
            "provider": quote["provider"],
            "category": "mini",
            "pickup": data["pickup"],
            "destination": data["destination"],
            "platform": "android",
        },
    )
    assert redirect_res.status_code == 200
    assert redirect_res.json()["status"] == "EXPIRED_QUOTE"
    assert redirect_res.json()["quoteFresh"] is False
