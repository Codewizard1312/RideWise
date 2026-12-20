"""SQLAlchemy ORM models for all 9 normalized RideWise database tables."""

from __future__ import annotations

import uuid
from datetime import datetime, timezone
from typing import Any

from sqlalchemy import (
    JSON,
    Boolean,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    Numeric,
    String,
    Text,
    UniqueConstraint,
    Uuid,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


def new_uuid() -> str:
    return str(uuid.uuid4())


class UserProfileModel(Base):
    __tablename__ = "user_profiles"

    id: Mapped[str] = mapped_column(Uuid(as_uuid=False), primary_key=True, default=new_uuid)
    email: Mapped[str] = mapped_column(String(255), unique=True, nullable=False)
    full_name: Mapped[str | None] = mapped_column(String(120), nullable=True)
    phone_number: Mapped[str | None] = mapped_column(String(24), nullable=True)
    avatar_url: Mapped[str | None] = mapped_column(Text, nullable=True)
    role: Mapped[str] = mapped_column(String(20), nullable=False, default="user", index=True)
    default_city: Mapped[str] = mapped_column(String(80), nullable=False, default="Delhi NCR")
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    password_hash: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )


class SavedLocationModel(Base):
    __tablename__ = "saved_locations"

    id: Mapped[str] = mapped_column(Uuid(as_uuid=False), primary_key=True, default=new_uuid)
    user_id: Mapped[str] = mapped_column(
        Uuid(as_uuid=False), ForeignKey("user_profiles.id", ondelete="CASCADE"), nullable=False, index=True
    )
    label: Mapped[str] = mapped_column(String(80), nullable=False)
    tag: Mapped[str] = mapped_column(String(20), nullable=False, default="other")
    address: Mapped[str] = mapped_column(String(300), nullable=False)
    latitude: Mapped[float] = mapped_column(Float, nullable=False)
    longitude: Mapped[float] = mapped_column(Float, nullable=False)
    place_id: Mapped[str | None] = mapped_column(String(256), nullable=True)
    city: Mapped[str] = mapped_column(String(80), nullable=False, default="Delhi NCR")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )


class UserPreferenceModel(Base):
    __tablename__ = "user_preferences"

    user_id: Mapped[str] = mapped_column(
        Uuid(as_uuid=False), ForeignKey("user_profiles.id", ondelete="CASCADE"), primary_key=True
    )
    theme: Mapped[str] = mapped_column(String(16), nullable=False, default="system")
    preferred_categories: Mapped[list[str]] = mapped_column(
        JSON, nullable=False, default=lambda: ["bike", "auto", "mini"]
    )
    show_demo_quotes: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    default_pickup_location_id: Mapped[str | None] = mapped_column(
        Uuid(as_uuid=False), ForeignKey("saved_locations.id", ondelete="SET NULL"), nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )


class ProviderConfigurationModel(Base):
    __tablename__ = "provider_configurations"

    id: Mapped[str] = mapped_column(Uuid(as_uuid=False), primary_key=True, default=new_uuid)
    provider_id: Mapped[str] = mapped_column(String(24), unique=True, nullable=False)
    display_name: Mapped[str] = mapped_column(String(60), nullable=False)
    integration_status: Mapped[str] = mapped_column(String(24), nullable=False, default="LINK_ONLY")
    supported_categories: Mapped[list[str]] = mapped_column(JSON, nullable=False, default=list)
    supports_deep_link: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    supports_route_deep_link: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    official_website: Mapped[str] = mapped_column(Text, nullable=False)
    android_package_name: Mapped[str | None] = mapped_column(String(120), nullable=True)
    is_enabled: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    last_health_check_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )


class RideSearchModel(Base):
    __tablename__ = "ride_searches"

    id: Mapped[str] = mapped_column(Uuid(as_uuid=False), primary_key=True, default=new_uuid)
    user_id: Mapped[str | None] = mapped_column(
        Uuid(as_uuid=False), ForeignKey("user_profiles.id", ondelete="SET NULL"), nullable=True, index=True
    )
    is_guest: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    city: Mapped[str] = mapped_column(String(80), nullable=False, default="Delhi NCR")
    pickup_label: Mapped[str] = mapped_column(String(120), nullable=False)
    pickup_address: Mapped[str] = mapped_column(String(300), nullable=False)
    pickup_lat: Mapped[float] = mapped_column(Float, nullable=False)
    pickup_lng: Mapped[float] = mapped_column(Float, nullable=False)
    pickup_place_id: Mapped[str | None] = mapped_column(String(256), nullable=True)
    destination_label: Mapped[str] = mapped_column(String(120), nullable=False)
    destination_address: Mapped[str] = mapped_column(String(300), nullable=False)
    destination_lat: Mapped[float] = mapped_column(Float, nullable=False)
    destination_lng: Mapped[float] = mapped_column(Float, nullable=False)
    destination_place_id: Mapped[str | None] = mapped_column(String(256), nullable=True)
    requested_categories: Mapped[list[str]] = mapped_column(JSON, nullable=False)
    distance_meters: Mapped[int] = mapped_column(Integer, nullable=False)
    duration_seconds: Mapped[int] = mapped_column(Integer, nullable=False)
    route_source: Mapped[str] = mapped_column(String(32), nullable=False, default="ESTIMATED_FALLBACK")
    encoded_polyline: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False, index=True
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )


class FareComparisonModel(Base):
    __tablename__ = "fare_comparisons"
    __table_args__ = (UniqueConstraint("search_id", "category", name="uq_fare_comparison_search_cat"),)

    id: Mapped[str] = mapped_column(Uuid(as_uuid=False), primary_key=True, default=new_uuid)
    search_id: Mapped[str] = mapped_column(
        Uuid(as_uuid=False), ForeignKey("ride_searches.id", ondelete="CASCADE"), nullable=False, index=True
    )
    category: Mapped[str] = mapped_column(String(20), nullable=False)
    cheapest_provider: Mapped[str | None] = mapped_column(String(24), nullable=True)
    cheapest_fare: Mapped[float | None] = mapped_column(Numeric(10, 2), nullable=True)
    highest_provider: Mapped[str | None] = mapped_column(String(24), nullable=True)
    highest_fare: Mapped[float | None] = mapped_column(Numeric(10, 2), nullable=True)
    savings_amount: Mapped[float] = mapped_column(Numeric(10, 2), nullable=False, default=0.0)
    savings_percentage: Mapped[float] = mapped_column(Numeric(5, 2), nullable=False, default=0.0)
    comparable_quote_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    contains_demo_quotes: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )


class ProviderQuoteModel(Base):
    __tablename__ = "provider_quotes"

    id: Mapped[str] = mapped_column(Uuid(as_uuid=False), primary_key=True, default=new_uuid)
    search_id: Mapped[str] = mapped_column(
        Uuid(as_uuid=False), ForeignKey("ride_searches.id", ondelete="CASCADE"), nullable=False, index=True
    )
    comparison_id: Mapped[str | None] = mapped_column(
        Uuid(as_uuid=False), ForeignKey("fare_comparisons.id", ondelete="CASCADE"), nullable=True
    )
    quote_id: Mapped[str] = mapped_column(String(128), nullable=False, index=True)
    provider_id: Mapped[str] = mapped_column(String(24), nullable=False)
    category: Mapped[str] = mapped_column(String(20), nullable=False)
    provider_ride_type: Mapped[str] = mapped_column(String(80), nullable=False)
    estimated_fare_min: Mapped[float] = mapped_column(Numeric(10, 2), nullable=False)
    estimated_fare_max: Mapped[float] = mapped_column(Numeric(10, 2), nullable=False)
    currency: Mapped[str] = mapped_column(String(3), nullable=False, default="INR")
    is_demo: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    quote_source: Mapped[str] = mapped_column(String(24), nullable=False)
    integration_status: Mapped[str] = mapped_column(String(24), nullable=False)
    eta_minutes: Mapped[int | None] = mapped_column(Integer, nullable=True)
    estimated_duration_minutes: Mapped[int | None] = mapped_column(Integer, nullable=True)
    distance_km: Mapped[float | None] = mapped_column(Numeric(8, 2), nullable=True)
    quoted_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    expires_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    booking_link_available: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    supports_route_deep_link: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )


class BookingRedirectModel(Base):
    __tablename__ = "booking_redirects"

    id: Mapped[str] = mapped_column(Uuid(as_uuid=False), primary_key=True, default=new_uuid)
    search_id: Mapped[str] = mapped_column(
        Uuid(as_uuid=False), ForeignKey("ride_searches.id", ondelete="CASCADE"), nullable=False, index=True
    )
    user_id: Mapped[str | None] = mapped_column(
        Uuid(as_uuid=False), ForeignKey("user_profiles.id", ondelete="SET NULL"), nullable=True, index=True
    )
    quote_id: Mapped[str] = mapped_column(String(128), nullable=False)
    provider_id: Mapped[str] = mapped_column(String(24), nullable=False)
    category: Mapped[str] = mapped_column(String(20), nullable=False)
    platform: Mapped[str] = mapped_column(String(16), nullable=False)
    status: Mapped[str] = mapped_column(String(32), nullable=False)
    target_web_url: Mapped[str] = mapped_column(Text, nullable=False)
    target_deep_link: Mapped[str | None] = mapped_column(Text, nullable=True)
    passes_pickup_and_destination: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    quote_fresh: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )


class AdminAuditLogModel(Base):
    __tablename__ = "admin_audit_logs"

    id: Mapped[str] = mapped_column(Uuid(as_uuid=False), primary_key=True, default=new_uuid)
    actor_user_id: Mapped[str | None] = mapped_column(
        Uuid(as_uuid=False), ForeignKey("user_profiles.id", ondelete="SET NULL"), nullable=True
    )
    action: Mapped[str] = mapped_column(String(120), nullable=False)
    target_resource: Mapped[str] = mapped_column(String(160), nullable=False)
    metadata_json: Mapped[dict[str, Any]] = mapped_column("metadata", JSON, nullable=False, default=dict)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False, index=True
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )
