"""Google Maps Platform integration with Delhi NCR fallback for offline/unconfigured dev."""

from __future__ import annotations

import logging
import math
from typing import Any

import httpx

from app.core.config import Settings
from app.schemas.api import AutocompleteSuggestionSchema, RouteSummarySchema
from app.schemas.common import LocationPoint

logger = logging.getLogger(__name__)

DELHI_NCR_PLACES: list[dict[str, Any]] = [
    {
        "placeId": "ncr-connaught-place",
        "label": "Connaught Place",
        "address": "Connaught Place, New Delhi, Delhi 110001",
        "coordinates": {"latitude": 28.6315, "longitude": 77.2167},
        "city": "Delhi NCR",
    },
    {
        "placeId": "ncr-cyberhub-gurugram",
        "label": "DLF CyberHub",
        "address": "DLF Cyber City, Phase 2, Gurugram, Haryana 122002",
        "coordinates": {"latitude": 28.4950, "longitude": 77.0895},
        "city": "Delhi NCR",
    },
    {
        "placeId": "ncr-igi-t3",
        "label": "IGI Airport Terminal 3",
        "address": "Indira Gandhi International Airport T3, New Delhi 110037",
        "coordinates": {"latitude": 28.5562, "longitude": 77.1000},
        "city": "Delhi NCR",
    },
    {
        "placeId": "ncr-noida-sec18",
        "label": "Noida Sector 18",
        "address": "Sector 18 Market, Noida, Uttar Pradesh 201301",
        "coordinates": {"latitude": 28.5708, "longitude": 77.3261},
        "city": "Delhi NCR",
    },
    {
        "placeId": "ncr-hauz-khas",
        "label": "Hauz Khas Metro Station",
        "address": "Hauz Khas, New Delhi, Delhi 110016",
        "coordinates": {"latitude": 28.5434, "longitude": 77.2066},
        "city": "Delhi NCR",
    },
    {
        "placeId": "ncr-saket-citywalk",
        "label": "Select Citywalk Saket",
        "address": "District Centre, Sector 6, Saket, New Delhi 110017",
        "coordinates": {"latitude": 28.5286, "longitude": 77.2193},
        "city": "Delhi NCR",
    },
    {
        "placeId": "ncr-ndls",
        "label": "New Delhi Railway Station",
        "address": "Ajmeri Gate, Paharganj, New Delhi 110002",
        "coordinates": {"latitude": 28.6429, "longitude": 77.2191},
        "city": "Delhi NCR",
    },
    {
        "placeId": "ncr-india-gate",
        "label": "India Gate",
        "address": "Kartavya Path, India Gate, New Delhi 110001",
        "coordinates": {"latitude": 28.6129, "longitude": 77.2295},
        "city": "Delhi NCR",
    },
    {
        "placeId": "ncr-indirapuram",
        "label": "Indirapuram Habitat Centre",
        "address": "Ahinsa Khand 1, Indirapuram, Ghaziabad 201014",
        "coordinates": {"latitude": 28.6415, "longitude": 77.3714},
        "city": "Delhi NCR",
    },
    {
        "placeId": "ncr-huda-city-centre",
        "label": "Millennium City Centre Gurugram",
        "address": "Sector 29, Gurugram, Haryana 122009",
        "coordinates": {"latitude": 28.4593, "longitude": 77.0724},
        "city": "Delhi NCR",
    },
    {
        "placeId": "ncr-aerocity",
        "label": "Delhi Aerocity",
        "address": "Aerocity, Indira Gandhi International Airport, New Delhi 110037",
        "coordinates": {"latitude": 28.5504, "longitude": 77.1209},
        "city": "Delhi NCR",
    },
    {
        "placeId": "ncr-aiims",
        "label": "AIIMS Delhi",
        "address": "Sri Aurobindo Marg, Ansari Nagar, New Delhi 110029",
        "coordinates": {"latitude": 28.5672, "longitude": 77.2100},
        "city": "Delhi NCR",
    },
]


def haversine_km(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    """Compute great-circle distance in kilometers between two coordinates."""
    earth_radius_km = 6371.0
    d_lat = math.radians(lat2 - lat1)
    d_lng = math.radians(lng2 - lng1)
    a = (
        math.sin(d_lat / 2) ** 2
        + math.cos(math.radians(lat1))
        * math.cos(math.radians(lat2))
        * math.sin(d_lng / 2) ** 2
    )
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
    return earth_radius_km * c


def parse_iso_duration_seconds(duration_str: str | None) -> int:
    """Parse Google Routes API duration string like '1234s' into integer seconds."""
    if not duration_str:
        return 0
    cleaned = duration_str.strip().rstrip("s")
    try:
        return max(60, int(float(cleaned)))
    except ValueError:
        return 60


class MapsService:
    """Backend-only Google Maps Platform proxy with resilient Delhi NCR fallback."""

    def __init__(self, settings: Settings, http_client: httpx.AsyncClient | None = None) -> None:
        self._api_key = settings.google_maps_server_api_key.strip()
        self._timeout = settings.request_timeout_seconds
        self._http_client = http_client

    async def compute_route(
        self,
        pickup: LocationPoint,
        destination: LocationPoint,
    ) -> RouteSummarySchema:
        """Compute route distance, duration, and encoded polyline."""
        if self._api_key:
            try:
                return await self._compute_google_route(pickup, destination)
            except Exception as exc:
                logger.warning("Google Routes API failed; using distance fallback", extra={"error": str(exc)})

        straight_km = haversine_km(
            pickup.coordinates.latitude,
            pickup.coordinates.longitude,
            destination.coordinates.latitude,
            destination.coordinates.longitude,
        )
        road_km = max(0.5, round(straight_km * 1.28, 2))
        distance_meters = int(round(road_km * 1000))
        # Typical Delhi NCR urban road speed ~24 km/h
        duration_minutes = max(3, int(round((road_km / 24.0) * 60)))
        duration_seconds = duration_minutes * 60

        return RouteSummarySchema(
            distanceMeters=distance_meters,
            distanceKm=road_km,
            durationSeconds=duration_seconds,
            durationMinutes=duration_minutes,
            encodedPolyline=None,
            source="ESTIMATED_FALLBACK",
        )

    async def _compute_google_route(
        self,
        pickup: LocationPoint,
        destination: LocationPoint,
    ) -> RouteSummarySchema:
        owns_client = self._http_client is None
        client = self._http_client or httpx.AsyncClient(timeout=self._timeout)
        try:
            response = await client.post(
                "https://routes.googleapis.com/directions/v2:computeRoutes",
                headers={
                    "Content-Type": "application/json",
                    "X-Goog-Api-Key": self._api_key,
                    "X-Goog-FieldMask": "routes.distanceMeters,routes.duration,routes.polyline.encodedPolyline",
                },
                json={
                    "origin": {
                        "location": {
                            "latLng": {
                                "latitude": pickup.coordinates.latitude,
                                "longitude": pickup.coordinates.longitude,
                            }
                        }
                    },
                    "destination": {
                        "location": {
                            "latLng": {
                                "latitude": destination.coordinates.latitude,
                                "longitude": destination.coordinates.longitude,
                            }
                        }
                    },
                    "travelMode": "DRIVE",
                    "routingPreference": "TRAFFIC_AWARE",
                },
            )
            response.raise_for_status()
            payload = response.json()
        finally:
            if owns_client:
                await client.aclose()

        routes = payload.get("routes", [])
        if not routes:
            raise ValueError("No routes returned by Google Routes API")

        first = routes[0]
        distance_meters = int(first.get("distanceMeters", 0))
        duration_seconds = parse_iso_duration_seconds(first.get("duration"))
        encoded_polyline = first.get("polyline", {}).get("encodedPolyline")

        return RouteSummarySchema(
            distanceMeters=distance_meters,
            distanceKm=round(distance_meters / 1000.0, 2),
            durationSeconds=duration_seconds,
            durationMinutes=max(1, int(round(duration_seconds / 60))),
            encodedPolyline=encoded_polyline,
            source="GOOGLE_ROUTES",
        )

    async def autocomplete_places(self, query: str) -> list[AutocompleteSuggestionSchema]:
        """Search Delhi NCR places via Google Places API or curated directory fallback."""
        cleaned = query.strip()
        if not cleaned:
            return [AutocompleteSuggestionSchema(**item) for item in DELHI_NCR_PLACES[:6]]

        if self._api_key:
            try:
                return await self._google_places_autocomplete(cleaned)
            except Exception as exc:
                logger.warning("Google Places Autocomplete failed; using NCR fallback", extra={"error": str(exc)})

        q_lower = cleaned.lower()
        matches = [
            AutocompleteSuggestionSchema(**item)
            for item in DELHI_NCR_PLACES
            if q_lower in item["label"].lower() or q_lower in item["address"].lower()
        ]
        return matches[:8]

    async def _google_places_autocomplete(self, query: str) -> list[AutocompleteSuggestionSchema]:
        owns_client = self._http_client is None
        client = self._http_client or httpx.AsyncClient(timeout=self._timeout)
        try:
            response = await client.post(
                "https://places.googleapis.com/v1/places:searchText",
                headers={
                    "Content-Type": "application/json",
                    "X-Goog-Api-Key": self._api_key,
                    "X-Goog-FieldMask": "places.id,places.displayName,places.formattedAddress,places.location",
                },
                json={
                    "textQuery": f"{query}, Delhi NCR, India",
                    "regionCode": "IN",
                    "maxResultCount": 6,
                },
            )
            response.raise_for_status()
            data = response.json()
        finally:
            if owns_client:
                await client.aclose()

        results: list[AutocompleteSuggestionSchema] = []
        for place in data.get("places", []):
            loc = place.get("location", {})
            results.append(
                AutocompleteSuggestionSchema(
                    placeId=place.get("id", ""),
                    label=place.get("displayName", {}).get("text", query),
                    address=place.get("formattedAddress", query),
                    coordinates={
                        "latitude": float(loc.get("latitude", 28.6139)),
                        "longitude": float(loc.get("longitude", 77.2090)),
                    },
                    city="Delhi NCR",
                )
            )
        return results

    async def reverse_geocode(self, latitude: float, longitude: float) -> LocationPoint:
        """Resolve coordinates to an address via Google Geocoding API or nearest NCR hub."""
        if self._api_key:
            try:
                owns_client = self._http_client is None
                client = self._http_client or httpx.AsyncClient(timeout=self._timeout)
                try:
                    resp = await client.get(
                        "https://maps.googleapis.com/maps/api/geocode/json",
                        params={"latlng": f"{latitude},{longitude}", "key": self._api_key},
                    )
                    resp.raise_for_status()
                    data = resp.json()
                finally:
                    if owns_client:
                        await client.aclose()

                results = data.get("results", [])
                if results:
                    formatted = results[0].get("formatted_address", f"{latitude:.4f}, {longitude:.4f}")
                    short_label = formatted.split(",")[0].strip() or "Pinned Location"
                    return LocationPoint(
                        label=short_label,
                        address=formatted,
                        coordinates={"latitude": latitude, "longitude": longitude},
                        place_id=results[0].get("place_id"),
                        city="Delhi NCR",
                    )
            except Exception as exc:
                logger.warning("Google Geocoding failed; using nearest NCR landmark", extra={"error": str(exc)})

        nearest = min(
            DELHI_NCR_PLACES,
            key=lambda p: haversine_km(
                latitude,
                longitude,
                p["coordinates"]["latitude"],
                p["coordinates"]["longitude"],
            ),
        )
        dist = haversine_km(
            latitude,
            longitude,
            nearest["coordinates"]["latitude"],
            nearest["coordinates"]["longitude"],
        )
        if dist <= 3.0:
            return LocationPoint(
                label=f"Near {nearest['label']}",
                address=nearest["address"],
                coordinates={"latitude": latitude, "longitude": longitude},
                place_id=nearest["placeId"],
                city="Delhi NCR",
            )
        return LocationPoint(
            label="Current Location",
            address=f"Lat {latitude:.4f}, Lng {longitude:.4f}, Delhi NCR",
            coordinates={"latitude": latitude, "longitude": longitude},
            city="Delhi NCR",
        )
