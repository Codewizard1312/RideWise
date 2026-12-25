"""Request and response Pydantic schemas for all RideWise v1 API endpoints."""

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, EmailStr, Field, model_validator

from app.schemas.common import (
    IntegrationStatus,
    LocationPoint,
    ProviderId,
    QuoteSource,
    RideCategory,
)


class RouteSummarySchema(BaseModel):
    distance_meters: int = Field(..., ge=0, alias="distanceMeters")
    distance_km: float = Field(..., ge=0, alias="distanceKm")
    duration_seconds: int = Field(..., ge=0, alias="durationSeconds")
    duration_minutes: int = Field(..., ge=0, alias="durationMinutes")
    encoded_polyline: str | None = Field(default=None, alias="encodedPolyline")
    source: Literal["GOOGLE_ROUTES", "ESTIMATED_FALLBACK"]

    model_config = {"populate_by_name": True}


class FareQuoteSchema(BaseModel):
    quote_id: str = Field(..., alias="quoteId")
    provider: ProviderId
    provider_display_name: str = Field(..., alias="providerDisplayName")
    category: RideCategory
    provider_ride_type: str = Field(..., alias="providerRideType")
    estimated_fare_min: float = Field(..., ge=0, alias="estimatedFareMin")
    estimated_fare_max: float = Field(..., ge=0, alias="estimatedFareMax")
    currency: Literal["INR"] = "INR"
    is_demo: bool = Field(..., alias="isDemo")
    quote_source: QuoteSource = Field(..., alias="quoteSource")
    integration_status: IntegrationStatus = Field(..., alias="integrationStatus")
    eta_minutes: int | None = Field(default=None, alias="etaMinutes")
    estimated_duration_minutes: int | None = Field(default=None, alias="estimatedDurationMinutes")
    distance_km: float | None = Field(default=None, alias="distanceKm")
    quoted_at: datetime = Field(..., alias="quotedAt")
    expires_at: datetime | None = Field(default=None, alias="expiresAt")
    booking_link_available: bool = Field(..., alias="bookingLinkAvailable")
    supports_route_deep_link: bool = Field(..., alias="supportsRouteDeepLink")
    notes: str | None = None

    model_config = {"populate_by_name": True}


class SavingsSummarySchema(BaseModel):
    category: RideCategory
    cheapest_quote_id: str = Field(..., alias="cheapestQuoteId")
    cheapest_provider: ProviderId = Field(..., alias="cheapestProvider")
    cheapest_fare: float = Field(..., alias="cheapestFare")
    highest_provider: ProviderId = Field(..., alias="highestProvider")
    highest_fare: float = Field(..., alias="highestFare")
    savings_amount: float = Field(..., alias="savingsAmount")
    savings_percentage: float = Field(..., alias="savingsPercentage")
    comparable_quote_count: int = Field(..., alias="comparableQuoteCount")
    is_demo_based: bool = Field(..., alias="isDemoBased")

    model_config = {"populate_by_name": True}


class CategoryComparisonGroupSchema(BaseModel):
    category: RideCategory
    quotes: list[FareQuoteSchema]
    cheapest_quote_id: str | None = Field(default=None, alias="cheapestQuoteId")
    savings: SavingsSummarySchema | None = None

    model_config = {"populate_by_name": True}


class ProviderCapabilitySchema(BaseModel):
    provider_name: ProviderId = Field(..., alias="providerName")
    display_name: str = Field(..., alias="displayName")
    supports_live_fares: bool = Field(..., alias="supportsLiveFares")
    supports_pickup_prefill: bool = Field(..., alias="supportsPickupPrefill")
    supports_destination_prefill: bool = Field(..., alias="supportsDestinationPrefill")
    supports_vehicle_selection: bool = Field(..., alias="supportsVehicleSelection")
    supports_all_vehicle_view: bool = Field(..., alias="supportsAllVehicleView")
    supports_native_app: bool = Field(..., alias="supportsNativeApp")
    supports_web_booking: bool = Field(..., alias="supportsWebBooking")
    requires_partner_approval: bool = Field(..., alias="requiresPartnerApproval")
    integration_status: str = Field(..., alias="integrationStatus")
    last_verified_at: datetime = Field(..., alias="lastVerifiedAt")
    documentation_reference: str = Field(..., alias="documentationReference")
    limitations: str | None = None
    supported_categories: list[RideCategory] = Field(..., alias="supportedCategories")

    model_config = {"populate_by_name": True}


class ProviderInfoSchema(BaseModel):
    provider: ProviderId
    display_name: str = Field(..., alias="displayName")
    integration_status: IntegrationStatus = Field(..., alias="integrationStatus")
    supported_categories: list[RideCategory] = Field(..., alias="supportedCategories")
    supports_deep_link: bool = Field(..., alias="supportsDeepLink")
    supports_route_deep_link: bool = Field(..., alias="supportsRouteDeepLink")
    official_website: str = Field(..., alias="officialWebsite")

    model_config = {"populate_by_name": True}


class ProviderStatusSummarySchema(BaseModel):
    provider: ProviderId
    display_name: str = Field(..., alias="displayName")
    integration_status: IntegrationStatus = Field(..., alias="integrationStatus")
    fare_api_available: bool = Field(..., alias="fareApiAvailable")
    deep_link_supported: bool = Field(..., alias="deepLinkSupported")
    supported_categories: list[RideCategory] = Field(..., alias="supportedCategories")
    last_checked_at: datetime = Field(..., alias="lastCheckedAt")
    message: str | None = None

    model_config = {"populate_by_name": True}


class RideComparisonRequestSchema(BaseModel):
    pickup: LocationPoint
    destination: LocationPoint
    categories: list[RideCategory] = Field(..., min_length=1, max_length=5)
    include_demo_quotes: bool = Field(default=True, alias="includeDemoQuotes")

    model_config = {"populate_by_name": True}

    @model_validator(mode="after")
    def validate_distinct_locations(self) -> "RideComparisonRequestSchema":
        lat_diff = abs(self.pickup.coordinates.latitude - self.destination.coordinates.latitude)
        lng_diff = abs(self.pickup.coordinates.longitude - self.destination.coordinates.longitude)
        if lat_diff < 0.0002 and lng_diff < 0.0002:
            raise ValueError("Pickup and destination must be different locations.")
        return self


class RideComparisonResponseSchema(BaseModel):
    search_id: str = Field(..., alias="searchId")
    created_at: datetime = Field(..., alias="createdAt")
    market: Literal["IN"] = "IN"
    city: str
    pickup: LocationPoint
    destination: LocationPoint
    route: RouteSummarySchema
    groups: list[CategoryComparisonGroupSchema]
    provider_statuses: list[ProviderStatusSummarySchema] = Field(..., alias="providerStatuses")
    contains_demo_quotes: bool = Field(..., alias="containsDemoQuotes")
    disclaimer: str

    model_config = {"populate_by_name": True}


class SearchHistoryItemSchema(BaseModel):
    search_id: str = Field(..., alias="searchId")
    pickup: LocationPoint
    destination: LocationPoint
    categories: list[RideCategory]
    cheapest_provider: str | None = Field(default=None, alias="cheapestProvider")
    cheapest_fare: float | None = Field(default=None, alias="cheapestFare")
    potential_savings: float | None = Field(default=None, alias="potentialSavings")
    created_at: datetime = Field(..., alias="createdAt")

    model_config = {"populate_by_name": True}


class BookingFallbackLinksSchema(BaseModel):
    app_deep_link: str | None = Field(default=None, alias="appDeepLink")
    web_booking_url: str = Field(..., alias="webBookingUrl")
    android_package_name: str | None = Field(default=None, alias="androidPackageName")
    play_store_url: str | None = Field(default=None, alias="playStoreUrl")

    model_config = {"populate_by_name": True}


class BookingRedirectRequestSchema(BaseModel):
    journey_id: str | None = Field(default=None, min_length=1, max_length=128, alias="journeyId")
    search_id: str | None = Field(default=None, alias="searchId")
    quote_id: str | None = Field(default=None, min_length=1, max_length=128, alias="quoteId")
    provider: ProviderId
    booking_mode: Literal["view_all", "selected_vehicle"] = Field(default="view_all", alias="bookingMode")
    vehicle_category: RideCategory | None = Field(default=None, alias="vehicleCategory")
    category: RideCategory | None = None
    product_id: str | None = Field(default=None, max_length=128, alias="productId")
    pickup: LocationPoint
    destination: LocationPoint
    distance_km: float | None = Field(default=None, ge=0, alias="distanceKm")
    duration_minutes: float | None = Field(default=None, ge=0, alias="durationMinutes")
    platform: Literal["web", "pwa", "android"]

    model_config = {"populate_by_name": True}

    @model_validator(mode="after")
    def validate_identifiers_and_route(self) -> "BookingRedirectRequestSchema":
        if not (self.journey_id or self.search_id):
            raise ValueError("Either journeyId or searchId must be provided.")
        lat_diff = abs(self.pickup.coordinates.latitude - self.destination.coordinates.latitude)
        lng_diff = abs(self.pickup.coordinates.longitude - self.destination.coordinates.longitude)
        if lat_diff < 0.0002 and lng_diff < 0.0002:
            raise ValueError("Pickup and destination must be different locations.")
        return self


class BookingRedirectResponseSchema(BaseModel):
    redirect_id: str = Field(..., alias="redirectId")
    journey_id: str | None = Field(default=None, alias="journeyId")
    status: Literal["GENERATED", "EXPIRED_QUOTE", "UNSUPPORTED_LINK", "FAILED"]
    provider: ProviderId
    provider_display_name: str = Field(..., alias="providerDisplayName")
    integration_status: str = Field(..., alias="integrationStatus")
    booking_mode: Literal["view_all", "selected_vehicle"] = Field(..., alias="bookingMode")
    booking_url: str = Field(..., alias="bookingUrl")
    fallback_url: str = Field(..., alias="fallbackUrl")
    links: BookingFallbackLinksSchema
    passes_pickup_and_destination: bool = Field(..., alias="passesPickupAndDestination")
    pickup_transfer_supported: bool = Field(..., alias="pickupTransferSupported")
    destination_transfer_supported: bool = Field(..., alias="destinationTransferSupported")
    vehicle_selection_supported: bool = Field(..., alias="vehicleSelectionSupported")
    quote_fresh: bool = Field(..., alias="quoteFresh")
    quote_status: Literal["VALID", "EXPIRED", "NOT_APPLICABLE"] = Field(..., alias="quoteStatus")
    user_message: str = Field(..., alias="userMessage")
    disclaimer: str
    transferred_fields: list[str] = Field(default_factory=list, alias="transferredFields")
    missing_fields: list[str] = Field(default_factory=list, alias="missingFields")
    recorded_at: datetime = Field(..., alias="recordedAt")

    model_config = {"populate_by_name": True}


class SavedLocationCreateSchema(BaseModel):
    label: str = Field(..., min_length=1, max_length=60)
    tag: Literal["home", "work", "other"] = "other"
    location: LocationPoint


class SavedLocationSchema(BaseModel):
    id: str
    user_id: str = Field(..., alias="userId")
    label: str
    tag: Literal["home", "work", "other"]
    location: LocationPoint
    created_at: datetime = Field(..., alias="createdAt")
    updated_at: datetime = Field(..., alias="updatedAt")

    model_config = {"populate_by_name": True}


class UserProfileSchema(BaseModel):
    id: str
    email: EmailStr
    full_name: str | None = Field(default=None, alias="fullName")
    phone_number: str | None = Field(default=None, alias="phoneNumber")
    avatar_url: str | None = Field(default=None, alias="avatarUrl")
    role: Literal["user", "admin"]
    default_city: str = Field(..., alias="defaultCity")
    created_at: datetime = Field(..., alias="createdAt")
    updated_at: datetime = Field(..., alias="updatedAt")

    model_config = {"populate_by_name": True}


class UserProfileUpdateSchema(BaseModel):
    full_name: str | None = Field(default=None, max_length=100, alias="fullName")
    phone_number: str | None = Field(default=None, pattern=r"^\+?[0-9]{10,15}$", alias="phoneNumber")
    default_city: str | None = Field(default=None, min_length=2, max_length=80, alias="defaultCity")

    model_config = {"populate_by_name": True}


class UserPreferencesSchema(BaseModel):
    user_id: str = Field(..., alias="userId")
    theme: Literal["light", "dark", "system"]
    preferred_categories: list[RideCategory] = Field(..., alias="preferredCategories")
    show_demo_quotes: bool = Field(..., alias="showDemoQuotes")
    default_pickup_location_id: str | None = Field(default=None, alias="defaultPickupLocationId")
    updated_at: datetime = Field(..., alias="updatedAt")

    model_config = {"populate_by_name": True}


class UserPreferencesUpdateSchema(BaseModel):
    theme: Literal["light", "dark", "system"] | None = None
    preferred_categories: list[RideCategory] | None = Field(default=None, min_length=1, alias="preferredCategories")
    show_demo_quotes: bool | None = Field(default=None, alias="showDemoQuotes")
    default_pickup_location_id: str | None = Field(default=None, alias="defaultPickupLocationId")

    model_config = {"populate_by_name": True}


class AuthRegisterRequest(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=8, max_length=128)
    full_name: str | None = Field(default=None, max_length=100, alias="fullName")

    model_config = {"populate_by_name": True}


class AuthLoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=1, max_length=128)


class AuthTokenResponse(BaseModel):
    access_token: str = Field(..., alias="accessToken")
    token_type: Literal["bearer"] = Field(default="bearer", alias="tokenType")
    user: UserProfileSchema

    model_config = {"populate_by_name": True}


class AutocompleteSuggestionSchema(BaseModel):
    place_id: str = Field(..., alias="placeId")
    label: str
    address: str
    coordinates: dict[str, float]
    city: str = "Delhi NCR"

    model_config = {"populate_by_name": True}


class AdminOverviewSchema(BaseModel):
    total_registered_users: int = Field(..., alias="totalRegisteredUsers")
    total_ride_comparisons: int = Field(..., alias="totalRideComparisons")
    total_booking_redirects: int = Field(..., alias="totalBookingRedirects")
    popular_destinations: list[dict[str, object]] = Field(..., alias="popularDestinations")
    popular_categories: list[dict[str, object]] = Field(..., alias="popularCategories")
    quote_distribution: dict[str, int] = Field(..., alias="quoteDistribution")
    provider_statuses: list[ProviderStatusSummarySchema] = Field(..., alias="providerStatuses")
    api_health: dict[str, object] = Field(..., alias="apiHealth")
    recent_activity: list[dict[str, object]] = Field(..., alias="recentActivity")

    model_config = {"populate_by_name": True}
