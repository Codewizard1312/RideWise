"""Provider registry constructing configured Uber, Ola, and Rapido adapters."""

from __future__ import annotations

from app.core.config import Settings, get_settings
from app.providers.base import ProviderAdapter
from app.providers.ola import OlaAdapter
from app.providers.rapido import RapidoAdapter
from app.providers.uber import UberAdapter
from app.schemas.common import IntegrationStatus, ProviderId


class ProviderRegistry:
    """Holds active provider adapter instances keyed by ProviderId."""

    def __init__(self, adapters: dict[ProviderId, ProviderAdapter]) -> None:
        self._adapters = adapters

    @classmethod
    def from_settings(cls, settings: Settings | None = None) -> "ProviderRegistry":
        cfg = settings or get_settings()
        return cls(
            {
                ProviderId.UBER: UberAdapter(
                    integration_mode=IntegrationStatus(cfg.uber_integration_mode),
                    enable_demo_quotes=cfg.enable_demo_quotes,
                    timeout_seconds=cfg.provider_timeout_seconds,
                    server_token=cfg.uber_server_token,
                ),
                ProviderId.OLA: OlaAdapter(
                    integration_mode=IntegrationStatus(cfg.ola_integration_mode),
                    enable_demo_quotes=cfg.enable_demo_quotes,
                    timeout_seconds=cfg.provider_timeout_seconds,
                    app_token=cfg.ola_app_token,
                    api_key=cfg.ola_api_key,
                ),
                ProviderId.RAPIDO: RapidoAdapter(
                    integration_mode=IntegrationStatus(cfg.rapido_integration_mode),
                    enable_demo_quotes=cfg.enable_demo_quotes,
                    timeout_seconds=cfg.provider_timeout_seconds,
                    api_key=cfg.rapido_api_key,
                ),
            }
        )

    def all(self) -> list[ProviderAdapter]:
        return [
            self._adapters[pid]
            for pid in (ProviderId.UBER, ProviderId.OLA, ProviderId.RAPIDO)
            if pid in self._adapters
        ]

    def get(self, provider_id: ProviderId) -> ProviderAdapter:
        if provider_id not in self._adapters:
            raise KeyError(f"Unknown provider: {provider_id}")
        return self._adapters[provider_id]
