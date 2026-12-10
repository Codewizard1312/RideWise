"""User profile, preferences, and account deletion endpoints."""

from __future__ import annotations

from fastapi import APIRouter, Depends, status

from app.core.database import get_db_session
from app.core.errors import AppError
from app.middleware.auth import AuthenticatedUser, require_user
from app.repositories.ridewise_repo import RideWiseRepository
from app.schemas.api import (
    UserPreferencesSchema,
    UserPreferencesUpdateSchema,
    UserProfileSchema,
    UserProfileUpdateSchema,
)

router = APIRouter(prefix="/users", tags=["users"])


@router.get("/profile", response_model=UserProfileSchema, summary="Get current user profile")
async def get_profile(
    user: AuthenticatedUser = Depends(require_user),
    session=Depends(get_db_session),
) -> UserProfileSchema:
    repo = RideWiseRepository(session)
    profile = await repo.get_user_by_id(user.id)
    if profile is None:
        raise AppError(
            message="User profile not found.",
            code="NOT_FOUND",
            status_code=status.HTTP_404_NOT_FOUND,
        )
    return repo.user_to_schema(profile)


@router.patch("/profile", response_model=UserProfileSchema, summary="Update current user profile")
async def update_profile(
    payload: UserProfileUpdateSchema,
    user: AuthenticatedUser = Depends(require_user),
    session=Depends(get_db_session),
) -> UserProfileSchema:
    repo = RideWiseRepository(session)
    updated = await repo.update_user_profile(user.id, payload)
    if updated is None:
        raise AppError(
            message="User profile not found.",
            code="NOT_FOUND",
            status_code=status.HTTP_404_NOT_FOUND,
        )
    return repo.user_to_schema(updated)


@router.get(
    "/preferences",
    response_model=UserPreferencesSchema,
    summary="Get current user preferences",
)
async def get_preferences(
    user: AuthenticatedUser = Depends(require_user),
    session=Depends(get_db_session),
) -> UserPreferencesSchema:
    repo = RideWiseRepository(session)
    prefs = await repo.get_preferences(user.id)
    return repo.preferences_to_schema(prefs)


@router.patch(
    "/preferences",
    response_model=UserPreferencesSchema,
    summary="Update current user preferences",
)
async def update_preferences(
    payload: UserPreferencesUpdateSchema,
    user: AuthenticatedUser = Depends(require_user),
    session=Depends(get_db_session),
) -> UserPreferencesSchema:
    repo = RideWiseRepository(session)
    prefs = await repo.update_preferences(user.id, payload)
    return repo.preferences_to_schema(prefs)


@router.delete("/account", response_model=dict[str, bool], summary="Delete current user account")
async def delete_account(
    user: AuthenticatedUser = Depends(require_user),
    session=Depends(get_db_session),
) -> dict[str, bool]:
    repo = RideWiseRepository(session)
    deleted = await repo.delete_user_account(user.id)
    return {"deleted": deleted}
