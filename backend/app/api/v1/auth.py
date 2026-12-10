"""Authentication endpoints for email registration, login, logout, and password reset."""

from __future__ import annotations

from fastapi import APIRouter, Depends, status

from app.core.config import Settings, get_settings
from app.core.database import get_db_session
from app.core.errors import AppError
from app.repositories.ridewise_repo import RideWiseRepository
from app.schemas.api import AuthLoginRequest, AuthRegisterRequest, AuthTokenResponse
from app.services.auth_service import create_access_token, verify_password

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post(
    "/register",
    response_model=AuthTokenResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Register a new RideWise account",
)
async def register_user(
    payload: AuthRegisterRequest,
    settings: Settings = Depends(get_settings),
    session=Depends(get_db_session),
) -> AuthTokenResponse:
    repo = RideWiseRepository(session)
    existing = await repo.get_user_by_email(payload.email)
    if existing is not None:
        raise AppError(
            message="An account with this email already exists.",
            code="EMAIL_ALREADY_REGISTERED",
            status_code=status.HTTP_409_CONFLICT,
        )

    user = await repo.create_user(
        email=payload.email,
        password=payload.password,
        full_name=payload.full_name,
        role="user",
    )
    token = create_access_token(user.id, user.email, user.role, settings)
    return AuthTokenResponse(
        accessToken=token,
        tokenType="bearer",
        user=repo.user_to_schema(user),
    )


@router.post("/login", response_model=AuthTokenResponse, summary="Login with email and password")
async def login_user(
    payload: AuthLoginRequest,
    settings: Settings = Depends(get_settings),
    session=Depends(get_db_session),
) -> AuthTokenResponse:
    repo = RideWiseRepository(session)
    user = await repo.get_user_by_email(payload.email)
    if user is None or not user.password_hash or not verify_password(payload.password, user.password_hash):
        raise AppError(
            message="Invalid email or password.",
            code="INVALID_CREDENTIALS",
            status_code=status.HTTP_401_UNAUTHORIZED,
        )

    token = create_access_token(user.id, user.email, user.role, settings)
    return AuthTokenResponse(
        accessToken=token,
        tokenType="bearer",
        user=repo.user_to_schema(user),
    )


@router.post("/logout", summary="Logout current session")
async def logout_user() -> dict[str, bool]:
    return {"loggedOut": True}


@router.post("/password-reset", summary="Request password reset link")
async def request_password_reset(payload: dict[str, str]) -> dict[str, str]:
    _ = payload.get("email", "")
    # Never disclose whether an email exists in the system
    return {
        "message": "If an account exists for that email, password reset instructions have been queued."
    }
