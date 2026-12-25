"""Database repositories for RideWise entities enforcing user isolation."""

from __future__ import annotations

import uuid
from datetime import datetime, timezone
from typing import Any

from sqlalchemy import desc, func, select

from app.models.entities import (
    AdminAuditLogModel,
    BookingRedirectModel,
    FareComparisonModel,
    ProviderConfigurationModel,
    ProviderQuoteModel,
    RideSearchModel,
    SavedLocationModel,
    UserPreferenceModel,
    UserProfileModel,
)
from app.schemas.api import (
    AdminOverviewSchema,
    BookingRedirectResponseSchema,
    CategoryComparisonGroupSchema,
    FareQuoteSchema,
    ProviderStatusSummarySchema,
    RideComparisonResponseSchema,
    RouteSummarySchema,
    SavedLocationCreateSchema,
    SavedLocationSchema,
    SavingsSummarySchema,
    SearchHistoryItemSchema,
    UserPreferencesSchema,
    UserPreferencesUpdateSchema,
    UserProfileSchema,
    UserProfileUpdateSchema,
)
from app.schemas.common import Coordinates, LocationPoint, ProviderId, QuoteSource, RideCategory
from app.services.auth_service import hash_password


class RideWiseRepository:
    """Data access layer for RideWise persistence and user-scoped queries."""

    def __init__(self, session: Any) -> None:
        self.session = session

    async def seed_default_providers(self) -> None:
        defaults = [
            {
                "provider_id": "uber",
                "display_name": "Uber",
                "integration_status": "LINK_ONLY",
                "supported_categories": ["bike", "auto", "mini", "sedan", "suv"],
                "supports_deep_link": True,
                "supports_route_deep_link": True,
                "official_website": "https://m.uber.com/",
                "android_package_name": "com.ubercab",
            },
            {
                "provider_id": "ola",
                "display_name": "Ola",
                "integration_status": "LINK_ONLY",
                "supported_categories": ["bike", "auto", "mini", "sedan", "suv"],
                "supports_deep_link": True,
                "supports_route_deep_link": False,
                "official_website": "https://book.olacabs.com/",
                "android_package_name": "com.olacabs.customer",
            },
            {
                "provider_id": "rapido",
                "display_name": "Rapido",
                "integration_status": "LINK_ONLY",
                "supported_categories": ["bike", "auto", "mini"],
                "supports_deep_link": True,
                "supports_route_deep_link": False,
                "official_website": "https://www.rapido.bike/",
                "android_package_name": "com.rapido.passenger",
            },
        ]
        for item in defaults:
            existing = (
                await self.session.execute(
                    select(ProviderConfigurationModel).where(
                        ProviderConfigurationModel.provider_id == item["provider_id"]
                    )
                )
            ).scalar_one_or_none()
            if existing is None:
                self.session.add(ProviderConfigurationModel(**item))
        await self.session.commit()

    # --- Users & Preferences ---

    async def get_user_by_id(self, user_id: str) -> UserProfileModel | None:
        return await self.session.get(UserProfileModel, user_id)

    async def get_user_by_email(self, email: str) -> UserProfileModel | None:
        result = await self.session.execute(
            select(UserProfileModel).where(UserProfileModel.email == email.lower())
        )
        return result.scalar_one_or_none()

    async def create_user(
        self,
        email: str,
        password: str | None = None,
        full_name: str | None = None,
        role: str = "user",
        user_id: str | None = None,
    ) -> UserProfileModel:
        uid = user_id or str(uuid.uuid4())
        user = UserProfileModel(
            id=uid,
            email=email.lower(),
            full_name=full_name,
            role=role,
            password_hash=hash_password(password) if password else None,
            default_city="Delhi NCR",
        )
        self.session.add(user)
        prefs = UserPreferenceModel(
            user_id=uid,
            theme="system",
            preferred_categories=["bike", "auto", "mini"],
            show_demo_quotes=True,
        )
        self.session.add(prefs)
        await self.session.commit()
        await self.session.refresh(user)
        return user

    async def ensure_user_exists(
        self, user_id: str, email: str, role: str = "user"
    ) -> UserProfileModel:
        existing = await self.get_user_by_id(user_id)
        if existing is not None:
            return existing
        return await self.create_user(email=email, role=role, user_id=user_id)

    async def update_user_profile(
        self, user_id: str, update: UserProfileUpdateSchema
    ) -> UserProfileModel | None:
        user = await self.get_user_by_id(user_id)
        if user is None:
            return None
        if "full_name" in update.model_fields_set:
            user.full_name = update.full_name
        if "phone_number" in update.model_fields_set:
            user.phone_number = update.phone_number
        if update.default_city is not None:
            user.default_city = update.default_city
        await self.session.commit()
        await self.session.refresh(user)
        return user

    async def delete_user_account(self, user_id: str) -> bool:
        user = await self.get_user_by_id(user_id)
        if user is None:
            return False
        await self.session.delete(user)
        await self.session.commit()
        return True

    async def get_preferences(self, user_id: str) -> UserPreferenceModel:
        prefs = await self.session.get(UserPreferenceModel, user_id)
        if prefs is None:
            prefs = UserPreferenceModel(
                user_id=user_id,
                theme="system",
                preferred_categories=["bike", "auto", "mini"],
                show_demo_quotes=True,
            )
            self.session.add(prefs)
            await self.session.commit()
            await self.session.refresh(prefs)
        return prefs

    async def update_preferences(
        self, user_id: str, update: UserPreferencesUpdateSchema
    ) -> UserPreferenceModel:
        prefs = await self.get_preferences(user_id)
        if update.theme is not None:
            prefs.theme = update.theme
        if update.preferred_categories is not None:
            prefs.preferred_categories = [c.value for c in update.preferred_categories]
        if update.show_demo_quotes is not None:
            prefs.show_demo_quotes = update.show_demo_quotes
        if "default_pickup_location_id" in update.model_fields_set:
            prefs.default_pickup_location_id = update.default_pickup_location_id
        await self.session.commit()
        await self.session.refresh(prefs)
        return prefs

    # --- Saved Locations ---

    async def list_saved_locations(self, user_id: str) -> list[SavedLocationSchema]:
        result = await self.session.execute(
            select(SavedLocationModel)
            .where(SavedLocationModel.user_id == user_id)
            .order_by(desc(SavedLocationModel.created_at))
        )
        rows = result.scalars().all()
        return [self._saved_location_to_schema(r) for r in rows]

    async def create_saved_location(
        self, user_id: str, payload: SavedLocationCreateSchema
    ) -> SavedLocationSchema:
        row = SavedLocationModel(
            id=str(uuid.uuid4()),
            user_id=user_id,
            label=payload.label,
            tag=payload.tag,
            address=payload.location.address,
            latitude=payload.location.coordinates.latitude,
            longitude=payload.location.coordinates.longitude,
            place_id=payload.location.place_id,
            city=payload.location.city or "Delhi NCR",
        )
        self.session.add(row)
        await self.session.commit()
        await self.session.refresh(row)
        return self._saved_location_to_schema(row)

    async def delete_saved_location(self, user_id: str, location_id: str) -> bool:
        try:
            uuid.UUID(location_id)
        except ValueError:
            return False
        result = await self.session.execute(
            select(SavedLocationModel).where(
                SavedLocationModel.id == location_id,
                SavedLocationModel.user_id == user_id,
            )
        )
        row = result.scalar_one_or_none()
        if row is None:
            return False
        await self.session.delete(row)
        await self.session.commit()
        return True

    # --- Ride Searches & Comparisons ---

    async def save_comparison(
        self,
        comparison: RideComparisonResponseSchema,
        user_id: str | None,
    ) -> None:
        search = RideSearchModel(
            id=comparison.search_id,
            user_id=user_id,
            is_guest=user_id is None,
            city=comparison.city,
            pickup_label=comparison.pickup.label,
            pickup_address=comparison.pickup.address,
            pickup_lat=comparison.pickup.coordinates.latitude,
            pickup_lng=comparison.pickup.coordinates.longitude,
            pickup_place_id=comparison.pickup.place_id,
            destination_label=comparison.destination.label,
            destination_address=comparison.destination.address,
            destination_lat=comparison.destination.coordinates.latitude,
            destination_lng=comparison.destination.coordinates.longitude,
            destination_place_id=comparison.destination.place_id,
            requested_categories=[g.category.value for g in comparison.groups],
            distance_meters=comparison.route.distance_meters,
            duration_seconds=comparison.route.duration_seconds,
            route_source=comparison.route.source,
            encoded_polyline=comparison.route.encoded_polyline,
            created_at=comparison.created_at,
        )
        self.session.add(search)

        for group in comparison.groups:
            comp_id = str(uuid.uuid4())
            comp = FareComparisonModel(
                id=comp_id,
                search_id=comparison.search_id,
                category=group.category.value,
                cheapest_provider=group.savings.cheapest_provider.value if group.savings else None,
                cheapest_fare=group.savings.cheapest_fare if group.savings else None,
                highest_provider=group.savings.highest_provider.value if group.savings else None,
                highest_fare=group.savings.highest_fare if group.savings else None,
                savings_amount=group.savings.savings_amount if group.savings else 0.0,
                savings_percentage=group.savings.savings_percentage if group.savings else 0.0,
                comparable_quote_count=group.savings.comparable_quote_count if group.savings else 0,
                contains_demo_quotes=any(q.is_demo for q in group.quotes),
            )
            self.session.add(comp)

            for quote in group.quotes:
                self.session.add(
                    ProviderQuoteModel(
                        id=str(uuid.uuid4()),
                        search_id=comparison.search_id,
                        comparison_id=comp_id,
                        quote_id=quote.quote_id,
                        provider_id=quote.provider.value,
                        category=quote.category.value,
                        provider_ride_type=quote.provider_ride_type,
                        estimated_fare_min=quote.estimated_fare_min,
                        estimated_fare_max=quote.estimated_fare_max,
                        currency=quote.currency,
                        is_demo=quote.is_demo,
                        quote_source=quote.quote_source.value,
                        integration_status=quote.integration_status.value,
                        eta_minutes=quote.eta_minutes,
                        estimated_duration_minutes=quote.estimated_duration_minutes,
                        distance_km=quote.distance_km,
                        quoted_at=quote.quoted_at,
                        expires_at=quote.expires_at,
                        booking_link_available=quote.booking_link_available,
                        supports_route_deep_link=quote.supports_route_deep_link,
                        notes=quote.notes,
                    )
                )

        await self.session.commit()

    async def get_comparison_by_search_id(
        self,
        search_id: str,
        provider_statuses: list[ProviderStatusSummarySchema],
        requester_user_id: str | None = None,
        requester_role: str = "user",
    ) -> RideComparisonResponseSchema | None:
        try:
            uuid.UUID(search_id)
        except ValueError:
            return None
        search = await self.session.get(RideSearchModel, search_id)
        if search is None:
            return None

        # User-owned searches can only be read by owner or admin; guest searches are accessible by searchId UUID
        if search.user_id is not None and requester_role != "admin":
            if requester_user_id != search.user_id:
                return None

        comp_rows = (
            await self.session.execute(
                select(FareComparisonModel).where(FareComparisonModel.search_id == search_id)
            )
        ).scalars().all()
        quote_rows = (
            await self.session.execute(
                select(ProviderQuoteModel).where(ProviderQuoteModel.search_id == search_id)
            )
        ).scalars().all()

        groups: list[CategoryComparisonGroupSchema] = []
        now = datetime.now(timezone.utc)
        for cat_str in search.requested_categories:
            cat = RideCategory(cat_str)
            comp = next((c for c in comp_rows if c.category == cat_str), None)
            cat_quotes: list[FareQuoteSchema] = []
            for q in quote_rows:
                if q.category != cat_str:
                    continue
                # Never return expired quotes as active/fresh fares
                if q.expires_at is not None:
                    exp = q.expires_at if q.expires_at.tzinfo else q.expires_at.replace(tzinfo=timezone.utc)
                    if exp <= now:
                        continue
                cat_quotes.append(
                    FareQuoteSchema(
                        quoteId=q.quote_id,
                        provider=ProviderId(q.provider_id),
                        providerDisplayName=q.provider_id.title(),
                        category=cat,
                        providerRideType=q.provider_ride_type,
                        estimatedFareMin=float(q.estimated_fare_min),
                        estimatedFareMax=float(q.estimated_fare_max),
                        currency="INR",
                        isDemo=q.is_demo,
                        quoteSource=QuoteSource(q.quote_source),
                        integrationStatus=q.integration_status,  # type: ignore[arg-type]
                        etaMinutes=q.eta_minutes,
                        estimatedDurationMinutes=q.estimated_duration_minutes,
                        distanceKm=float(q.distance_km) if q.distance_km is not None else None,
                        quotedAt=q.quoted_at,
                        expiresAt=q.expires_at,
                        bookingLinkAvailable=q.booking_link_available,
                        supportsRouteDeepLink=q.supports_route_deep_link,
                        notes=q.notes,
                    )
                )

            priced = [q for q in cat_quotes if q.quote_source != QuoteSource.LINK_ONLY and q.estimated_fare_min > 0]
            priced.sort(key=lambda x: (x.estimated_fare_min, x.eta_minutes or 999))
            cheapest_quote_id = priced[0].quote_id if priced else None

            savings_schema: SavingsSummarySchema | None = None
            if comp and comp.cheapest_provider and comp.highest_provider and cheapest_quote_id and len(priced) >= 2:
                savings_schema = SavingsSummarySchema(
                    category=cat,
                    cheapestQuoteId=cheapest_quote_id,
                    cheapestProvider=ProviderId(comp.cheapest_provider),
                    cheapestFare=float(comp.cheapest_fare or 0),
                    highestProvider=ProviderId(comp.highest_provider),
                    highestFare=float(comp.highest_fare or 0),
                    savingsAmount=float(comp.savings_amount),
                    savingsPercentage=float(comp.savings_percentage),
                    comparableQuoteCount=comp.comparable_quote_count,
                    isDemoBased=comp.contains_demo_quotes,
                )

            groups.append(
                CategoryComparisonGroupSchema(
                    category=cat,
                    quotes=cat_quotes,
                    cheapestQuoteId=cheapest_quote_id,
                    savings=savings_schema,
                )
            )

        contains_demo = any(q.is_demo for g in groups for q in g.quotes)
        return RideComparisonResponseSchema(
            searchId=search.id,
            createdAt=search.created_at,
            market="IN",
            city=search.city,
            pickup=LocationPoint(
                label=search.pickup_label,
                address=search.pickup_address,
                coordinates=Coordinates(latitude=search.pickup_lat, longitude=search.pickup_lng),
                place_id=search.pickup_place_id,
                city=search.city,
            ),
            destination=LocationPoint(
                label=search.destination_label,
                address=search.destination_address,
                coordinates=Coordinates(latitude=search.destination_lat, longitude=search.destination_lng),
                place_id=search.destination_place_id,
                city=search.city,
            ),
            route=RouteSummarySchema(
                distanceMeters=search.distance_meters,
                distanceKm=round(search.distance_meters / 1000.0, 2),
                durationSeconds=search.duration_seconds,
                durationMinutes=max(1, round(search.duration_seconds / 60)),
                encodedPolyline=search.encoded_polyline,
                source=search.route_source,  # type: ignore[arg-type]
            ),
            groups=groups,
            providerStatuses=provider_statuses,
            containsDemoQuotes=contains_demo,
            disclaimer=(
                "DEMO fares shown for comparison preview. Final fare and availability are confirmed by the provider."
                if contains_demo
                else "Final fare and availability are confirmed exclusively by the provider."
            ),
        )

    async def get_search_by_id(self, search_id: str) -> RideSearchModel | None:
        return await self.session.get(RideSearchModel, search_id)

    async def get_quote_by_id(self, search_id: str, quote_id: str) -> ProviderQuoteModel | None:
        result = await self.session.execute(
            select(ProviderQuoteModel).where(
                ProviderQuoteModel.search_id == search_id,
                ProviderQuoteModel.quote_id == quote_id,
            )
        )
        return result.scalar_one_or_none()

    async def list_user_history(self, user_id: str, limit: int = 25) -> list[SearchHistoryItemSchema]:
        searches = (
            await self.session.execute(
                select(RideSearchModel)
                .where(RideSearchModel.user_id == user_id)
                .order_by(desc(RideSearchModel.created_at))
                .limit(limit)
            )
        ).scalars().all()

        items: list[SearchHistoryItemSchema] = []
        for s in searches:
            comps = (
                await self.session.execute(
                    select(FareComparisonModel).where(FareComparisonModel.search_id == s.id)
                )
            ).scalars().all()
            best_comp = min(
                (c for c in comps if c.cheapest_fare is not None),
                key=lambda c: float(c.cheapest_fare or 0),
                default=None,
            )
            items.append(
                SearchHistoryItemSchema(
                    searchId=s.id,
                    pickup=LocationPoint(
                        label=s.pickup_label,
                        address=s.pickup_address,
                        coordinates=Coordinates(latitude=s.pickup_lat, longitude=s.pickup_lng),
                        place_id=s.pickup_place_id,
                        city=s.city,
                    ),
                    destination=LocationPoint(
                        label=s.destination_label,
                        address=s.destination_address,
                        coordinates=Coordinates(latitude=s.destination_lat, longitude=s.destination_lng),
                        place_id=s.destination_place_id,
                        city=s.city,
                    ),
                    categories=[RideCategory(c) for c in s.requested_categories],
                    cheapestProvider=best_comp.cheapest_provider if best_comp else None,
                    cheapestFare=float(best_comp.cheapest_fare) if best_comp and best_comp.cheapest_fare else None,
                    potentialSavings=float(best_comp.savings_amount) if best_comp else None,
                    createdAt=s.created_at,
                )
            )
        return items

    # --- Booking Redirects ---

    async def save_booking_redirect(
        self,
        search_id: str,
        quote_id: str,
        category: str,
        platform: str,
        user_id: str | None,
        response: BookingRedirectResponseSchema,
    ) -> None:
        self.session.add(
            BookingRedirectModel(
                id=response.redirect_id,
                search_id=search_id,
                user_id=user_id,
                quote_id=quote_id,
                provider_id=response.provider.value,
                category=category,
                platform=platform,
                status=response.status,
                target_web_url=response.links.web_booking_url,
                target_deep_link=response.links.app_deep_link,
                passes_pickup_and_destination=response.passes_pickup_and_destination,
                quote_fresh=response.quote_fresh,
                created_at=response.recorded_at,
            )
        )
        await self.session.commit()

    # --- Admin Analytics & Audit ---

    async def record_admin_audit(
        self, actor_user_id: str, action: str, target_resource: str, metadata: dict[str, Any] | None = None
    ) -> None:
        self.session.add(
            AdminAuditLogModel(
                id=str(uuid.uuid4()),
                actor_user_id=actor_user_id,
                action=action,
                target_resource=target_resource,
                metadata_json=metadata or {},
            )
        )
        await self.session.commit()

    async def get_admin_overview(
        self, provider_statuses: list[ProviderStatusSummarySchema]
    ) -> AdminOverviewSchema:
        total_users = (
            await self.session.execute(select(func.count()).select_from(UserProfileModel))
        ).scalar_one()
        total_searches = (
            await self.session.execute(select(func.count()).select_from(RideSearchModel))
        ).scalar_one()
        total_redirects = (
            await self.session.execute(select(func.count()).select_from(BookingRedirectModel))
        ).scalar_one()

        searches = (
            await self.session.execute(
                select(RideSearchModel).order_by(desc(RideSearchModel.created_at)).limit(100)
            )
        ).scalars().all()

        dest_counts: dict[str, int] = {}
        cat_counts: dict[str, int] = {}
        for s in searches:
            dest_counts[s.destination_label] = dest_counts.get(s.destination_label, 0) + 1
            for c in s.requested_categories:
                cat_counts[c] = cat_counts.get(c, 0) + 1

        popular_destinations = [
            {"destination": k, "count": v}
            for k, v in sorted(dest_counts.items(), key=lambda x: x[1], reverse=True)[:5]
        ]
        popular_categories = [
            {"category": k, "count": v}
            for k, v in sorted(cat_counts.items(), key=lambda x: x[1], reverse=True)
        ]

        quotes = (await self.session.execute(select(ProviderQuoteModel))).scalars().all()
        quote_dist = {"LIVE_API": 0, "DEMO": 0, "LINK_ONLY": 0}
        for q in quotes:
            quote_dist[q.quote_source] = quote_dist.get(q.quote_source, 0) + 1

        recent_activity = [
            {
                "searchId": s.id,
                "route": f"{s.pickup_label} → {s.destination_label}",
                "categories": s.requested_categories,
                "isGuest": s.is_guest,
                "createdAt": s.created_at.isoformat(),
            }
            for s in searches[:8]
        ]

        return AdminOverviewSchema(
            totalRegisteredUsers=int(total_users or 0),
            totalRideComparisons=int(total_searches or 0),
            totalBookingRedirects=int(total_redirects or 0),
            popularDestinations=popular_destinations,
            popularCategories=popular_categories,
            quoteDistribution=quote_dist,
            providerStatuses=provider_statuses,
            apiHealth={
                "status": "ok",
                "errorRatePercent": 0.0,
                "database": "connected",
            },
            recentActivity=recent_activity,
        )

    @staticmethod
    def _saved_location_to_schema(row: SavedLocationModel) -> SavedLocationSchema:
        return SavedLocationSchema(
            id=row.id,
            userId=row.user_id,
            label=row.label,
            tag=row.tag,  # type: ignore[arg-type]
            location=LocationPoint(
                label=row.label,
                address=row.address,
                coordinates=Coordinates(latitude=row.latitude, longitude=row.longitude),
                place_id=row.place_id,
                city=row.city,
            ),
            createdAt=row.created_at,
            updatedAt=row.updated_at,
        )

    @staticmethod
    def user_to_schema(user: UserProfileModel) -> UserProfileSchema:
        return UserProfileSchema(
            id=user.id,
            email=user.email,
            fullName=user.full_name,
            phoneNumber=user.phone_number,
            avatarUrl=user.avatar_url,
            role=user.role,  # type: ignore[arg-type]
            defaultCity=user.default_city,
            createdAt=user.created_at,
            updatedAt=user.updated_at,
        )

    @staticmethod
    def preferences_to_schema(prefs: UserPreferenceModel) -> UserPreferencesSchema:
        return UserPreferencesSchema(
            userId=prefs.user_id,
            theme=prefs.theme,  # type: ignore[arg-type]
            preferredCategories=[RideCategory(c) for c in prefs.preferred_categories],
            showDemoQuotes=prefs.show_demo_quotes,
            defaultPickupLocationId=prefs.default_pickup_location_id,
            updatedAt=prefs.updated_at,
        )
