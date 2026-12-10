# RideWise — Compare. Choose. Save.

RideWise is a multi-platform ride fare comparison platform built for India (initial launch: **Delhi NCR**), helping commuters compare ride options across **Uber**, **Ola**, and **Rapido** across **Bike**, **Auto**, **Mini**, **Sedan**, and **SUV** categories.

## Tech Stack

- **Web & PWA:** Next.js, React, TypeScript, Tailwind CSS, Framer Motion, Lucide Icons, Zustand, TanStack Query
- **Android Mobile:** React Native, Expo, Expo Router, TypeScript, NativeWind
- **Backend:** Python, FastAPI, Pydantic, SQLAlchemy, REST API (`/api/v1`)
- **Database & Auth:** Supabase PostgreSQL, Supabase Auth, Row Level Security
- **Maps:** Google Maps Platform (Places Autocomplete, Routes API, Geocoding)
- **Infra & Testing:** Docker, GitHub Actions, Pytest, Vitest, React Testing Library, Playwright

## Repository Structure

```text
ridewise/
  apps/
    web/              # Next.js web app & PWA
    mobile/           # Expo React Native Android app
  backend/            # FastAPI backend & pytest suite
  packages/
    shared-types/     # Shared TypeScript DTOs & enums
    shared-validation/# Shared Zod validation schemas
    api-client/       # Typed REST client
  database/           # SQL migrations & seeds
  infrastructure/     # Dockerfiles & deployment configs
  docs/               # Architecture, plan, provider notes
  .github/workflows/  # CI workflows
```

## Quickstart (Phase 1)

1. Copy `.env.example` to `.env` and fill in local values.
2. Run backend tests:
   ```bash
   python -m pytest backend/tests
   ```
3. Start the backend locally:
   ```bash
   uvicorn app.main:app --app-dir backend --reload --port 8000
   ```
4. Install Node workspace dependencies and run checks:
   ```bash
   npm install
   npm run typecheck
   npm run test:packages
   ```

See [docs/architecture.md](docs/architecture.md) and [docs/implementation-plan.md](docs/implementation-plan.md) for full details.
