"""In-memory sliding-window rate limiter with guest vs authenticated quotas."""

from __future__ import annotations

import time
from collections import defaultdict, deque

from fastapi import Depends, Request, status

from app.core.config import Settings, get_settings
from app.core.errors import AppError
from app.middleware.auth import AuthenticatedUser, get_optional_user


class SlidingWindowRateLimiter:
    """Thread-safe/async-safe per-key sliding window rate limiter."""

    def __init__(self) -> None:
        self._buckets: dict[str, deque[float]] = defaultdict(deque)

    def check(self, key: str, limit: int, window_seconds: int = 60) -> tuple[bool, int]:
        now = time.monotonic()
        cutoff = now - window_seconds
        bucket = self._buckets[key]
        while bucket and bucket[0] < cutoff:
            bucket.popleft()
        if len(bucket) >= limit:
            retry_after = max(1, int(window_seconds - (now - bucket[0])))
            return False, retry_after
        bucket.append(now)
        return True, 0

    def reset(self) -> None:
        self._buckets.clear()


rate_limiter = SlidingWindowRateLimiter()


async def enforce_compare_rate_limit(
    request: Request,
    user: AuthenticatedUser | None = Depends(get_optional_user),
    settings: Settings = Depends(get_settings),
) -> None:
    """Apply stricter rate limits to guest searches than authenticated users."""
    client_ip = request.client.host if request.client else "unknown"
    if user is not None:
        key = f"user:{user.id}"
        limit = settings.rate_limit_user_per_min
    else:
        key = f"guest:{client_ip}"
        limit = settings.rate_limit_guest_per_min

    allowed, retry_after = rate_limiter.check(key=key, limit=limit, window_seconds=60)
    if not allowed:
        raise AppError(
            message=f"Rate limit exceeded. Try again in {retry_after}s.",
            code="RATE_LIMITED",
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            details=[{"message": f"Retry after {retry_after} seconds", "code": "rate_limit"}],
        )
