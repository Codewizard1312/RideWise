"""Dependency helpers for API v1 routes."""

from __future__ import annotations

from fastapi import Depends

from app.core.config import Settings, get_settings
from app.providers.capabilities import ProviderCapabilityRegistry
from app.providers.registry import ProviderRegistry
from app.services.booking_service import BookingRedirectService
from app.services.comparison_engine import FareComparisonService
from app.services.maps_service import MapsService


def get_provider_registry(
    settings: Settings = Depends(get_settings),
) -> ProviderRegistry:
    return ProviderRegistry.from_settings(settings)


def get_capability_registry(
    settings: Settings = Depends(get_settings),
) -> ProviderCapabilityRegistry:
    return ProviderCapabilityRegistry(settings)


def get_maps_service(
    settings: Settings = Depends(get_settings),
) -> MapsService:
    return MapsService(settings)


def get_comparison_service(
    registry: ProviderRegistry = Depends(get_provider_registry),
    maps_service: MapsService = Depends(get_maps_service),
) -> FareComparisonService:
    return FareComparisonService(registry=registry, maps_service=maps_service)


def get_booking_service(
    registry: ProviderRegistry = Depends(get_provider_registry),
    settings: Settings = Depends(get_settings),
) -> BookingRedirectService:
    return BookingRedirectService(registry=registry, settings=settings)
