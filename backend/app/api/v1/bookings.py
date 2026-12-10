"""Booking redirection endpoint validating quote freshness and recording redirects."""

from __future__ import annotations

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
    summary="Generate verified provider booking deep link and web fallback",
)
async def create_booking_redirect(
    payload: BookingRedirectRequestSchema,
    user: AuthenticatedUser | None = Depends(get_optional_user),
    booking_service: BookingRedirectService = Depends(get_booking_service),
    session=Depends(get_db_session),
) -> BookingRedirectResponseSchema:
    repo = RideWiseRepository(session)
    quote = await repo.get_quote_by_id(payload.search_id, payload.quote_id)
    if quote is None:
        raise AppError(
            message="Selected quote was not found for this search.",
            code="QUOTE_NOT_FOUND",
            status_code=status.HTTP_404_NOT_FOUND,
        )

    if quote.provider_id != payload.provider.value or quote.category != payload.category.value:
        raise AppError(
            message="Selected quote does not match the requested provider or category.",
            code="QUOTE_MISMATCH",
            status_code=status.HTTP_400_BAD_REQUEST,
        )

    redirect_response = booking_service.build_redirect(
        request=payload,
        quote_expires_at=quote.expires_at,
    )
    await repo.save_booking_redirect(
        search_id=payload.search_id,
        quote_id=payload.quote_id,
        category=payload.category.value,
        platform=payload.platform,
        user_id=user.id if user else None,
        response=redirect_response,
    )
    return redirect_response
