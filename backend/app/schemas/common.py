"""Shared enums and core Pydantic models aligned with @ridewise/shared-types."""

from datetime import datetime
from enum import Enum
from typing import Literal

from pydantic import BaseModel, Field


class RideCategory(str, Enum):
    BIKE = "bike"
    AUTO = "auto"
    MINI = "mini"
    SEDAN = "sedan"
    SUV = "suv"


class ProviderId(str, Enum):
    UBER = "uber"
    OLA = "ola"
    RAPIDO = "rapido"


class IntegrationStatus(str, Enum):
    LIVE_API = "LIVE_API"
    LINK_ONLY = "LINK_ONLY"
    UNAVAILABLE = "UNAVAILABLE"
    MOCK = "MOCK"


class QuoteSource(str, Enum):
    LIVE_API = "LIVE_API"
    DEMO = "DEMO"
    LINK_ONLY = "LINK_ONLY"


class Coordinates(BaseModel):
    latitude: float = Field(..., ge=-90.0, le=90.0)
    longitude: float = Field(..., ge=-180.0, le=180.0)


class LocationPoint(BaseModel):
    label: str = Field(..., min_length=1, max_length=120)
    address: str = Field(..., min_length=1, max_length=300)
    coordinates: Coordinates
    place_id: str | None = Field(default=None, max_length=256)
    city: str | None = Field(default=None, max_length=80)


class HealthResponse(BaseModel):
    status: Literal["ok", "degraded"]
    service: str
    version: str
    environment: str
    timestamp: datetime
