# RideWise Implementation Plan (10 Phases)

| Phase | Scope | Key Deliverables | Verification Gate |
| --- | --- | --- | --- |
| **1** | Architecture & Project Setup | Monorepo structure, root configs, `.env.example`, `shared-types`, `shared-validation`, `api-client`, FastAPI skeleton (`/api/v1/health`), Next.js & Expo scaffolds, Docker/CI skeletons, docs | `pytest backend/tests`, package tests/typecheck |
| **2** | Design System & Frontend | Brand tokens (Deep Purple, Navy, Fresh Green), light/dark theme, responsive web (all 15 pages) & Expo Android navigation/screens, skeletons, empty/error/offline states | Web build, component unit tests |
| **3** | Backend & Database | SQLAlchemy models, PostgreSQL/Supabase migrations (9 normalized tables + RLS), seed configs, repositories, core API CRUD scaffolding | Migration dry-run / SQL schema validation & backend tests |
| **4** | Maps & Location | Google Places Autocomplete, Routes API, reverse geocoding proxy, GPS permission handling (web + Android), manual fallback, route polyline preview | Maps service unit tests & integration mocks |
| **5** | Fare Comparison Engine | Concurrent adapter orchestration, normalization, category grouping (`bike`, `auto`, `mini`, `sedan`, `suv`), sorting, cheapest ride & savings calculation, `DEMO` labeling | Comprehensive Pytest suite covering edge cases & demo math |
| **6** | Provider Integrations | `UberAdapter`, `OlaAdapter`, `RapidoAdapter` supporting `LIVE_API`, `LINK_ONLY`, `MOCK`, `UNAVAILABLE`, retries, timeouts, deduplication, error logging | Separate LIVE vs MOCK vs LINK_ONLY adapter tests |
| **7** | Booking Redirection | `POST /api/v1/bookings/redirect`, quote freshness verification, deep-link + web fallback generation, Android app launch & fallback, provider disclaimer | Redirect API tests & deep-link format tests |
| **8** | Authentication & User History | Supabase Auth (email, Google OAuth, password reset), guest rate limiting, search history, saved locations, profile/settings, protected admin dashboard | Auth/RLS isolation tests & E2E user flows |
| **9** | Security & Testing | Rate-limiting hardening, CORS/headers, secret scanning, PII-free logging audit, Playwright web E2E, mobile integration tests | Full Pytest + Vitest + Playwright suite |
| **10** | Deployment & Release | Production Dockerfiles, Vercel + Render/Cloud Run + Supabase configs, GitHub Actions CD, EAS Android build config, monitoring & backup runbooks | Full production build verification & checklist |
