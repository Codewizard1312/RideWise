"""Locations endpoints: favourite locations CRUD and secure backend Maps proxy."""

from __future__ import annotations

from fastapi import APIRouter, Depends, Query, status

from app.api.v1.deps import get_maps_service
from app.core.database import get_db_session
from app.core.errors import AppError
from app.middleware.auth import AuthenticatedUser, require_user
from app.repositories.ridewise_repo import RideWiseRepository
from app.schemas.api import (
    AutocompleteSuggestionSchema,
    SavedLocationCreateSchema,
    SavedLocationSchema,
)
from app.schemas.common import LocationPoint
from app.services.maps_service import MapsService

router = APIRouter(prefix="/locations", tags=["locations"])


@router.get(
    "/autocomplete",
    response_model=dict[str, list[AutocompleteSuggestionSchema]],
    summary="Search places via backend Google Places proxy with NCR fallback",
)
async def autocomplete_locations(
    q: str = Query(default="", max_length=120),
    maps_service: MapsService = Depends(get_maps_service),
) -> dict[str, list[AutocompleteSuggestionSchema]]:
    suggestions = await maps_service.autocomplete_places(q)
    return {"suggestions": suggestions}


@router.get(
    "/reverse",
    response_model=LocationPoint,
    summary="Reverse geocode coordinates via backend Maps proxy",
)
async def reverse_geocode_location(
    lat: float = Query(..., ge=-90.0, le=90.0),
    lng: float = Query(..., ge=-180.0, le=180.0),
    maps_service: MapsService = Depends(get_maps_service),
) -> LocationPoint:
    return await maps_service.reverse_geocode(lat, lng)


@router.get(
    "/favourites",
    response_model=dict[str, list[SavedLocationSchema]],
    summary="List user's favourite saved locations",
)
async def list_favourite_locations(
    user: AuthenticatedUser = Depends(require_user),
    session=Depends(get_db_session),
) -> dict[str, list[SavedLocationSchema]]:
    repo = RideWiseRepository(session)
    items = await repo.list_saved_locations(user.id)
    return {"items": items}


@router.post(
    "/favourites",
    response_model=SavedLocationSchema,
    status_code=status.HTTP_201_CREATED,
    summary="Save a favourite location",
)
async def create_favourite_location(
    payload: SavedLocationCreateSchema,
    user: AuthenticatedUser = Depends(require_user),
    session=Depends(get_db_session),
) -> SavedLocationSchema:
    repo = RideWiseRepository(session)
    return await repo.create_saved_location(user.id, payload)


@router.delete(
    "/favourites/{location_id}",
    response_model=dict[str, bool],
    summary="Delete a favourite location owned by current user",
)
async def delete_favourite_location(
    location_id: str,
    user: AuthenticatedUser = Depends(require_user),
    session=Depends(get_db_session),
) -> dict[str, bool]:
    repo = RideWiseRepository(session)
    deleted = await repo.delete_saved_location(user.id, location_id)
    if not deleted:
        raise AppError(
            message="Favourite location not found.",
            code="NOT_FOUND",
            status_code=status.HTTP_404_NOT_FOUND,
        )
    return {"deleted": True}
