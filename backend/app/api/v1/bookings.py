"""Booking redirection endpoint with quote/capability validation, URL allowlisting, and audit persistence."""

from __future__ import annotations

import uuid

from fastapi import APIRouter, Depends, status

from app.api.v1.deps import get_booking_service
from app.core.database import get_db_session
from app.core.errors import AppError
from app.middleware.auth import AuthenticatedUser, get_optional_user
from app.repositories.ridewise_repo import RideWiseRepository
from app.schemas.api import BookingRedirectRequestSchema, BookingRedirectResponseSchema
from app.services.booking_service import BookingRedirectService

router = APIRouter(prefix="/bookings", tags=["bookings"])


@router.post(
    "/redirect",
    response_model=BookingRedirectResponseSchema,
    summary="Generate verified booking deep-link / web redirect and log handoff",
)
async def create_booking_redirect(
    payload: BookingRedirectRequestSchema,
    user: AuthenticatedUser | None = Depends(get_optional_user),
    booking_service: BookingRedirectService = Depends(get_booking_service),
    session=Depends(get_db_session),
) -> BookingRedirectResponseSchema:
    repo = RideWiseRepository(session)
    search_id = payload.search_id
    if not search_id and payload.journey_id:
        try:
            uuid.UUID(payload.journey_id)
            search_id = payload.journey_id
        except ValueError:
            search_id = None

    quote = None
    if search_id and payload.quote_id:
        quote = await repo.get_quote_by_id(search_id, payload.quote_id)
        if quote is None:
            raise AppError(
                message="Selected quote not found for this ride search.",
                code="QUOTE_NOT_FOUND",
                status_code=status.HTTP_404_NOT_FOUND,
            )

        effective_category = payload.vehicle_category or payload.category
        if quote.provider_id != payload.provider.value or (
            effective_category is not None and quote.category != effective_category.value
        ):
            raise AppError(
                message="Quote does not match selected provider or ride category.",
                code="QUOTE_MISMATCH",
                status_code=status.HTTP_400_BAD_REQUEST,
            )

    try:
        redirect_response = booking_service.build_redirect(
            request=payload,
            quote_expires_at=quote.expires_at if quote is not None else None,
        )
    except ValueError as exc:
        raise AppError(
            message=str(exc),
            code="INVALID_BOOKING_REDIRECT",
            status_code=status.HTTP_400_BAD_REQUEST,
        ) from exc

    # Persist redirect event when tied to an existing ride_searches record (FK constraint safe)
    if search_id is not None:
        search_exists = await repo.get_search_by_id(search_id)
        if search_exists is not None:
            category_val = (
                (payload.vehicle_category or payload.category).value
                if (payload.vehicle_category or payload.category) is not None
                else "all"
            )
            await repo.save_booking_redirect(
                search_id=search_id,
                quote_id=payload.quote_id or f"{payload.booking_mode}-{payload.provider.value}",
                category=category_val,
                platform=payload.platform,
                user_id=user.id if user else None,
                response=redirect_response,
            )

    return redirect_response
