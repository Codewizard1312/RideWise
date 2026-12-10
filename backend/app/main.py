"""RideWise FastAPI application entrypoint with lifecycle schema initialization."""

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.v1.router import api_v1_router
from app.core.config import get_settings
from app.core.database import get_db_manager
from app.core.errors import register_exception_handlers
from app.core.logging import configure_logging
from app.middleware.request_id import RequestIdMiddleware
from app.repositories.ridewise_repo import RideWiseRepository


@asynccontextmanager
async def lifespan(_: FastAPI):
    settings = get_settings()
    db_manager = get_db_manager(settings)
    if not db_manager.is_async_pg:
        await db_manager.create_schema()
        async for session in db_manager.session():
            await RideWiseRepository(session).seed_default_providers()
    yield
    await db_manager.dispose()


def create_app() -> FastAPI:
    """Create and configure the FastAPI application instance."""
    settings = get_settings()
    configure_logging(settings.log_level)

    app = FastAPI(
        title="RideWise API",
        version=settings.app_version,
        description="Production-oriented ride price comparison API for India (Delhi NCR).",
        docs_url="/docs",
        redoc_url="/redoc",
        openapi_url="/openapi.json",
        lifespan=lifespan,
    )

    app.add_middleware(RequestIdMiddleware)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_origin_regex=r"https://.*\.vercel\.app",
        allow_credentials=True,
        allow_methods=["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
        allow_headers=["*"],
    )

    register_exception_handlers(app)
    app.include_router(api_v1_router)

    return app


app = create_app()
