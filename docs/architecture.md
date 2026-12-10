# RideWise System Architecture

**Product:** RideWise — *Compare. Choose. Save.*  
**Initial Market:** India (Delhi NCR)  
**Platforms:** Responsive Web, Progressive Web App (PWA), Android (Expo / React Native)

## 1. Architectural Principles

1. **Centralized Business Logic:** Fare comparison, provider orchestration, route resolution, quote normalization, savings math, and booking link generation live in the FastAPI backend (`backend/app/`). Web and mobile clients remain thin presentation and state layers.
2. **Shared Contracts Across Monorepo:**
   - `@ridewise/shared-types` defines domain enums and DTOs mirrored by Pydantic schemas in `backend/app/schemas/`.
   - `@ridewise/shared-validation` provides Zod schemas for client-side pre-validation before API requests.
   - `@ridewise/api-client` provides a typed HTTP client shared by Web and Android.
3. **Provider Honesty & Compliance:**
   - Every provider adapter (`UberAdapter`, `OlaAdapter`, `RapidoAdapter`) implements `ProviderAdapter`.
   - Integration modes are strictly typed: `LIVE_API`, `LINK_ONLY`, `UNAVAILABLE`, `MOCK`.
   - No scraping of private APIs, mobile traffic, or protected websites.
   - Demo/mock estimates are always explicitly flagged `isDemo = true` / `quoteSource = 'DEMO'` and visibly labeled **DEMO** in UI surfaces.
4. **Credential & Data Isolation:**
   - Server-side Google Maps Platform keys and provider credentials never leave the backend.
   - Supabase PostgreSQL enforces Row Level Security (`auth.uid() = user_id`) on user-owned tables.

## 2. Monorepo Topology

```text
ridewise/
  apps/
    web/            # Next.js (App Router, Tailwind CSS, Framer Motion, Lucide, PWA)
    mobile/         # Expo + Expo Router + React Native + NativeWind (Android)
  backend/
    app/
      api/          # Versioned REST endpoints (/api/v1)
      core/         # Settings, structured JSON logging, global error handlers
      models/       # SQLAlchemy ORM models
      schemas/      # Pydantic request/response contracts
      services/     # Comparison engine, maps orchestration, booking redirects
      providers/    # ProviderAdapter interface + Uber/Ola/Rapido adapters
      repositories/ # Data access repositories
      middleware/   # Request ID, auth verification, rate limiting
      main.py       # FastAPI factory
    tests/          # Pytest unit and integration tests
  packages/
    shared-types/
    shared-validation/
    api-client/
  database/
    migrations/
    seed/
  infrastructure/
    docker/
    deployment/
  docs/
  .github/workflows/
```

## 3. High-Level Request Flow

1. User enters pickup and destination via Google Places Autocomplete or device GPS + map pin.
2. Client validates input using `@ridewise/shared-validation` and submits `POST /api/v1/rides/compare` via `@ridewise/api-client`.
3. Backend computes route summary (Google Routes API with secure server key), fans out concurrent async calls to eligible `ProviderAdapter` implementations with timeouts, normalizes quotes, filters expired/unavailable quotes, groups strictly within matching `RideCategory` (`bike`, `auto`, `mini`, `sedan`, `suv`), identifies cheapest ride, and computes INR & percentage savings.
4. Client displays grouped results, highlights cheapest ride, and labels `DEMO` vs `LIVE_API` vs `LINK_ONLY`.
5. On `BOOK NOW`, `POST /api/v1/bookings/redirect` validates quote freshness, records the redirect event, and returns verified deep links + web fallback URLs without claiming a completed booking.
