"""Database engine and session management supporting PostgreSQL (asyncpg) and SQLite."""

from __future__ import annotations

import asyncio
from collections.abc import AsyncGenerator
from typing import Any

from sqlalchemy import create_engine, text
from sqlalchemy.ext.asyncio import AsyncEngine, AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.config import Settings, get_settings


class Base(DeclarativeBase):
    """Base SQLAlchemy ORM declarative class."""


class AsyncSyncSessionAdapter:
    """Async wrapper over a synchronous SQLAlchemy Session for SQLite fallback."""

    def __init__(self, session: Session) -> None:
        self._session = session

    def add(self, instance: Any) -> None:
        self._session.add(instance)

    def add_all(self, instances: list[Any]) -> None:
        self._session.add_all(instances)

    async def execute(self, statement: Any, params: Any = None) -> Any:
        if params is not None:
            return await asyncio.to_thread(self._session.execute, statement, params)
        return await asyncio.to_thread(self._session.execute, statement)

    async def get(self, entity: Any, ident: Any) -> Any:
        return await asyncio.to_thread(self._session.get, entity, ident)

    async def delete(self, instance: Any) -> None:
        await asyncio.to_thread(self._session.delete, instance)

    async def commit(self) -> None:
        await asyncio.to_thread(self._session.commit)

    async def rollback(self) -> None:
        await asyncio.to_thread(self._session.rollback)

    async def flush(self) -> None:
        await asyncio.to_thread(self._session.flush)

    async def refresh(self, instance: Any) -> None:
        await asyncio.to_thread(self._session.refresh, instance)

    async def close(self) -> None:
        await asyncio.to_thread(self._session.close)


class DatabaseManager:
    """Manages SQLAlchemy engines across async PostgreSQL and sync-bridged SQLite."""

    def __init__(self, database_url: str) -> None:
        self.database_url = database_url
        self.is_async_pg = database_url.startswith("postgresql+asyncpg")
        self.async_engine: AsyncEngine | None = None
        self.async_session_factory: async_sessionmaker[AsyncSession] | None = None
        self.sync_engine = None
        self.sync_session_factory: sessionmaker[Session] | None = None
        self._schema_ready = False

        if self.is_async_pg:
            pg_connect_args: dict[str, Any] = {}
            if "pooler.supabase.com" in database_url or ":6543/" in database_url:
                pg_connect_args["statement_cache_size"] = 0
            self.async_engine = create_async_engine(
                database_url,
                pool_pre_ping=True,
                pool_size=5,
                max_overflow=10,
                connect_args=pg_connect_args,
            )
            self.async_session_factory = async_sessionmaker(
                self.async_engine,
                expire_on_commit=False,
                class_=AsyncSession,
            )
        else:
            connect_args = {"check_same_thread": False} if database_url.startswith("sqlite") else {}
            engine_kwargs: dict[str, Any] = {"connect_args": connect_args, "future": True}
            if ":memory:" in database_url:
                engine_kwargs["poolclass"] = StaticPool
            self.sync_engine = create_engine(database_url, **engine_kwargs)
            self.sync_session_factory = sessionmaker(
                bind=self.sync_engine,
                expire_on_commit=False,
                autoflush=False,
            )

    async def create_schema(self) -> None:
        """Create ORM tables if they do not exist (for SQLite/local dev/tests)."""
        import app.models.entities  # noqa: F401

        if self.is_async_pg and self.async_engine is not None:
            async with self.async_engine.begin() as conn:
                await conn.run_sync(Base.metadata.create_all)
        elif self.sync_engine is not None:
            await asyncio.to_thread(Base.metadata.create_all, self.sync_engine)
        self._schema_ready = True

    async def check_connection(self) -> bool:
        """Return True if database connection is healthy."""
        try:
            if self.is_async_pg and self.async_engine is not None:
                async with self.async_engine.connect() as conn:
                    await conn.execute(text("SELECT 1"))
                return True
            if self.sync_engine is not None:
                def _ping() -> None:
                    with self.sync_engine.connect() as conn:
                        conn.execute(text("SELECT 1"))

                await asyncio.to_thread(_ping)
                return True
        except Exception:
            return False
        return False

    async def session(self) -> AsyncGenerator[AsyncSession | AsyncSyncSessionAdapter, None]:
        """Yield a database session and close cleanly."""
        if self.is_async_pg and self.async_session_factory is not None:
            async with self.async_session_factory() as session:
                yield session
        elif self.sync_session_factory is not None:
            sync_session = self.sync_session_factory()
            adapter = AsyncSyncSessionAdapter(sync_session)
            try:
                yield adapter
            finally:
                await adapter.close()

    async def dispose(self) -> None:
        if self.async_engine is not None:
            await self.async_engine.dispose()
        if self.sync_engine is not None:
            self.sync_engine.dispose()


_db_manager: DatabaseManager | None = None


def get_db_manager(settings: Settings | None = None) -> DatabaseManager:
    global _db_manager
    if _db_manager is None:
        resolved = settings or get_settings()
        _db_manager = DatabaseManager(resolved.database_url)
    return _db_manager


def reset_db_manager(database_url: str | None = None) -> DatabaseManager:
    """Reset the singleton DatabaseManager (primarily for test isolation)."""
    global _db_manager
    if database_url is not None:
        _db_manager = DatabaseManager(database_url)
    else:
        _db_manager = None
        _db_manager = DatabaseManager(get_settings().database_url)
    return _db_manager


async def get_db_session() -> AsyncGenerator[AsyncSession | AsyncSyncSessionAdapter, None]:
    """FastAPI dependency yielding a DB session."""
    manager = get_db_manager()
    if not manager.is_async_pg and not manager._schema_ready:
        await manager.create_schema()
    async for session in manager.session():
        yield session
