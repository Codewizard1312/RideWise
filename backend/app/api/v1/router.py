"""Versioned API v1 router aggregating all RideWise endpoints."""

from fastapi import APIRouter

from app.api.v1.admin import router as admin_router
from app.api.v1.auth import router as auth_router
from app.api.v1.bookings import router as bookings_router
from app.api.v1.health import router as health_router
from app.api.v1.locations import router as locations_router
from app.api.v1.providers import router as providers_router
from app.api.v1.rides import router as rides_router
from app.api.v1.users import router as users_router

api_v1_router = APIRouter(prefix="/api/v1")
api_v1_router.include_router(health_router)
api_v1_router.include_router(auth_router)
api_v1_router.include_router(rides_router)
api_v1_router.include_router(providers_router)
api_v1_router.include_router(bookings_router)
api_v1_router.include_router(locations_router)
api_v1_router.include_router(users_router)
api_v1_router.include_router(admin_router)
