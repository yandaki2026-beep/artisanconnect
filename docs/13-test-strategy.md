# ArtisanConnect — Test Strategy

| Field | Value |
|---|---|
| **Project Name** | ArtisanConnect |
| **Document Title** | Test Strategy |
| **Document ID** | AC-DOC-013 |
| **Version** | 0.1 |
| **Status** | Draft |
| **Prepared By** | QA Lead |

---

## 1. Testing Layers

### 1.1 Unit Testing (Vitest)
- **Backend Services**: Isolate business logic from database (mock Prisma). Focus on state transitions, validation, and role checks.
- **Frontend Components**: React Testing Library for isolated component rendering and interaction (e.g., forms, UI state).

### 1.2 Integration / Unit Testing (Vitest + Supertest)
- **API Endpoints**: Real requests against a dedicated test PostgreSQL database instance (`artisan_connect_test`). Validates the full request lifecycle from Zod validation, through controllers and services, to the DB.
- **Database**: Verifies Prisma queries and transactions.
- **Business rules (unit)**: Isolated rule/helper tests run without a server (see §4).

### 1.3 End-to-End Testing (Playwright)
- Tests critical user journeys across the full stack (Frontend -> API -> DB) against the real Vite dev server and API.
- Key flows: Public discovery (home, browse, profiles), Authentication/role guards, Booking lifecycle, Reviews, PWA installability/service-worker, and axe-core accessibility scans.
- Test DB is reset and re-seeded once per run via `e2e/global-setup.ts`; servers are booted by the Playwright `webServer` config (API via `tsx`, web via Vite on a strict port).

### 1.4 Database Smoke Check (`test:smoke:db`)
- `apps/api/src/test/db-smoke.ts` runs `prisma migrate deploy` + `prisma db seed` against `TEST_DATABASE_URL`, then asserts seeded counts. Proves migrations apply cleanly and the seed is reproducible from scratch.

## 2. CI/CD Integration
- GitHub Actions automatically runs `pnpm test` on every PR to main.
- Merges are blocked if test suites fail.

## 3. Test Data Management
- Dedicated test database schema or instance.
- Prisma seeding scripts to generate consistent test states (e.g., users, categories, locations).

## 4. Current API Test Suites (`apps/api/src/test/`)
- `auth`, `authorization`, `artisan` (onboarding/uploads/verification), `public`, `discovery` (search), `booking` (lifecycle/transitions/access/notifications).
- `review` — eligibility (RULE-REV-001), completed-only (RULE-REV-002), one-per-booking (RULE-REV-003), rating bounds (RULE-REV-004), aggregate recalculation (RULE-REV-005), edit-window, hidden-review exclusion.
- `admin` — ADMIN role guard (RULE-ADMIN-001), user search/suspend/reactivate, taxonomy CRUD, review hide/unhide + aggregate effects, audit log immutability, settings read/write, stats.
- `ops-health` — liveness/readiness endpoints return 200, leak no secrets, and report DB connectivity.

## 4.1 Business-rule unit tests (`apps/api/src/test/`)
- `booking-rules.test.ts` — allowed/denied lifecycle transitions against the shared transition map.
- `review-rules.test.ts` — RULE-REV-004 payload bounds (rating 1–5 integer, comment 10–2000 chars).
- `cookies.test.ts` — refresh cookie name/path, `COOKIE_SECURE`/`COOKIE_SAME_SITE` propagation, clearing on the same path.
- `refresh-tokens.test.ts` — JWT claims (`sub`/`sid`/`jti`/`typ`), rotation uniqueness, wrong-`typ` and forged/tampered-token rejection.
- `upload-validation.test.ts` — extension/MIME/size rules.

## 5. Frontend Test Files (`apps/web/src/`)
- `ArtisanCard.test.tsx`, `useAsync.test.ts`, `HomePage.test.tsx`, `lib/pwa.test.ts`.

## 6. End-to-End Test Files (`e2e/`)
- `public.spec.ts` — home, category navigation, hero search, browse server-side search, artisan profile, not-found state.
- `auth.spec.ts` — per-role sign-in, wrong-password, role guards, sign-out.
- `booking.spec.ts` — customer booking request flow, artisan pending queue.
- `reviews.spec.ts` — seeded profile review summary and comments.
- `pwa.spec.ts` — manifest install fields, service-worker registration, offline app-shell reachability, API-not-cached security boundary.
- `a11y.spec.ts` — axe-core scans (critical-level only) of `/`, `/browse`, `/how-it-works`, `/categories`, `/login`.

## 7. Known coverage gaps
- PWA install prompt and offline reconnection are not exercised end-to-end; offline reachability is covered at the service-worker level.
- A11y scans assert only `critical`-impact rules; `serious`/`moderate` findings are triaged separately.
- Admin journey and notification inbox have API-level coverage but no dedicated E2E spec yet.

---
*End of Test Strategy*
