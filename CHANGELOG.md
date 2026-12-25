# Changelog

## [Unreleased] — Seamless Provider Booking, JourneyContext & Official Brand Assets

### Added
- **Centralized `JourneyContext`** in `packages/shared-types/src/booking.ts` and Zod schema `journeyContextSchema` in `packages/shared-validation/src/schemas.ts`, persisted across reloads in Web (`apps/web/src/store/search-store.ts`) and across `AppState` resume in Android (`apps/mobile/src/store/mobile-store.ts`, `apps/mobile/app/_layout.tsx`).
- **Provider Capability Registry** (`backend/app/providers/capabilities.py`) and `GET /api/v1/providers/capabilities` endpoint (`backend/app/api/v1/providers.py`, `packages/api-client/src/client.ts`).
- **Independent Provider Booking Adapters** (`UberBookingAdapter`, `OlaBookingAdapter`, `RapidoBookingAdapter`) in `backend/app/providers/booking_adapters.py` with strict `validate_provider_url` scheme/host allowlist enforcement.
- **Official Brand Assets** in `assets/providers/{uber,ola,rapido}.svg`, `apps/web/public/assets/providers/{uber,ola,rapido}.svg`, and lossless 4x renders in `apps/mobile/assets/providers/{uber,ola,rapido}.png`.
- **Android Manifest `<queries>` Plugin** (`apps/mobile/plugins/withProviderQueries.js`, registered in `apps/mobile/app.json`) declaring package & URI scheme visibility strictly for Uber, Ola, and Rapido.
- **Documentation & Verification Suites**: `BRAND_ASSETS.md`, `PROVIDER_INTEGRATION_REPORT.md`, `MANUAL_TESTING_GUIDE.md`, and `backend/tests/test_booking_adapters.py`.

### Changed
- **Upgraded `POST /api/v1/bookings/redirect`** (`backend/app/api/v1/bookings.py`, `backend/app/services/booking_service.py`) to accept `journeyId`, `bookingMode` (`view_all` | `selected_vehicle`), `vehicleCategory`, `productId`, and return truthful capability flags (`integrationStatus`, `bookingUrl`, `fallbackUrl`, `pickupTransferSupported`, `destinationTransferSupported`, `vehicleSelectionSupported`, `quoteStatus`, `userMessage`) while keeping backward compatibility.
- **Upgraded Web & Mobile Booking UX** (`ComparisonCard.tsx`, `/compare/[searchId]`, `/rides/[searchId]/[quoteId]`, `/booking`, `apps/mobile/app/compare/[searchId].tsx`, `ride-details.tsx`, `booking-redirect.tsx`) with capability-driven buttons (**Book Selected Ride** / **View All Rides** / **Open Provider**) and one-tap **Copy Journey Details** fallback.
- **Replaced placeholder/custom SVG approximations** in `ProviderLogo.tsx` (web) and `ProviderBadge.tsx` (mobile) with genuine official brand artwork.
