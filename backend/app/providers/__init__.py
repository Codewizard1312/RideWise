"""Ride provider integration adapters package."""

from app.providers.base import ProviderAdapter, ProviderBookingLinks, ProviderFareQuote
from app.providers.ola import OlaAdapter
from app.providers.rapido import RapidoAdapter
from app.providers.registry import ProviderRegistry
from app.providers.uber import UberAdapter

__all__ = [
    "OlaAdapter",
    "ProviderAdapter",
    "ProviderBookingLinks",
    "ProviderFareQuote",
    "ProviderRegistry",
    "RapidoAdapter",
    "UberAdapter",
]
