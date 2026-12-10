# RideWise Production Deployment & Operations Runbook

## 1. Local Docker Stack (Postgres + Redis + FastAPI + Next.js)

```bash
docker compose up --build
```

- Postgres automatically applies `database/migrations/001_initial_schema.sql`, `002_rls_policies.sql`, and `database/seed/001_seed_providers.sql` on first boot.
- Backend API & OpenAPI docs: `http://localhost:8000/docs`
- Web / PWA: `http://localhost:3000`

## 2. Cloud Deployment Targets

- **Database & Auth:** Supabase PostgreSQL (`database/migrations/001_initial_schema.sql` & `002_rls_policies.sql`) + Supabase Auth (Email + optional Google OAuth). Enable automated daily PITR backups in Supabase.
- **Backend:** Render (`infrastructure/deployment/render.yaml`) or Cloud Run using `infrastructure/docker/backend.Dockerfile`. Set `ENABLE_DEMO_QUOTES=false` and `ALLOW_DEV_AUTH_FALLBACK=false` until official Uber/Ola/Rapido API keys are provisioned.
- **Web / PWA:** Vercel (`infrastructure/deployment/vercel.json`) with `NEXT_PUBLIC_API_BASE_URL` pointing to the HTTPS backend URL.
- **Android APK / AAB:** Expo EAS (`apps/mobile/eas.json`):
  - Development APK: `npx eas build -p android --profile development`
  - Production AAB: `npx eas build -p android --profile production`
  - Test on physical Android devices (GPS permission grant/deny, Uber/Ola/Rapido deep links, hardware back button) before Play Store release.

## 3. Monitoring & Health Checks

- Backend readiness/liveness endpoint: `GET /api/v1/health` (checks SQL connectivity and returns `status: ok | degraded`).
- Admin telemetry endpoint (protected): `GET /api/v1/admin/overview` tracks quote distribution (`LIVE_API` vs `DEMO` vs `LINK_ONLY`), provider statuses, and recent activity without logging PII.
