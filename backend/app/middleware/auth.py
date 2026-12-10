"""Authentication dependencies for guest-capable, user-protected, and admin-protected routes."""

from __future__ import annotations

from dataclasses import dataclass

from fastapi import Depends, Header, status

from app.core.config import Settings, get_settings
from app.core.database import get_db_session
from app.core.errors import AppError
from app.repositories.ridewise_repo import RideWiseRepository
from app.services.auth_service import decode_access_token


@dataclass(frozen=True)
class AuthenticatedUser:
    id: str
    email: str
    role: str


async def get_optional_user(
    authorization: str | None = Header(default=None),
    settings: Settings = Depends(get_settings),
    session=Depends(get_db_session),
) -> AuthenticatedUser | None:
    """Resolve authenticated user from Bearer token, or return None for guest comparisons."""
    if not authorization:
        return None
    if not authorization.lower().startswith("bearer "):
        raise AppError(
            message="Invalid authorization header format",
            code="UNAUTHORIZED",
            status_code=status.HTTP_401_UNAUTHORIZED,
        )
    token = authorization.split(" ", 1)[1].strip()
    try:
        claims = decode_access_token(token, settings)
    except ValueError as exc:
        raise AppError(
            message=str(exc),
            code="UNAUTHORIZED",
            status_code=status.HTTP_401_UNAUTHORIZED,
        ) from exc

    user_id = str(claims.get("sub") or "")
    email = str(claims.get("email") or f"{user_id}@ridewise.local")
    role = str(claims.get("app_role") or claims.get("role") or "user")
    if role == "authenticated":
        role = "user"

    if not user_id:
        raise AppError(
            message="Token missing subject claim",
            code="UNAUTHORIZED",
            status_code=status.HTTP_401_UNAUTHORIZED,
        )

    repo = RideWiseRepository(session)
    db_user = await repo.get_user_by_id(user_id)
    if db_user is not None:
        role = db_user.role
        email = db_user.email
    else:
        await repo.ensure_user_exists(user_id=user_id, email=email, role=role)

    return AuthenticatedUser(id=user_id, email=email, role=role)


async def require_user(
    user: AuthenticatedUser | None = Depends(get_optional_user),
) -> AuthenticatedUser:
    """Require an authenticated user."""
    if user is None:
        raise AppError(
            message="Authentication required",
            code="UNAUTHORIZED",
            status_code=status.HTTP_401_UNAUTHORIZED,
        )
    return user


async def require_admin(
    user: AuthenticatedUser = Depends(require_user),
) -> AuthenticatedUser:
    """Require an authenticated admin user."""
    if user.role != "admin":
        raise AppError(
            message="Administrator privileges required",
            code="FORBIDDEN",
            status_code=status.HTTP_403_FORBIDDEN,
        )
    return user
