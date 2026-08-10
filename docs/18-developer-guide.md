# ArtisanConnect — Developer Guide & API Documentation

| Field | Value |
|---|---|
| **Project Name** | ArtisanConnect |
| **Document Title** | Developer Guide |
| **Document ID** | AC-DOC-018 |
| **Version** | 0.3 |
| **Status** | Draft |
| **Prepared By** | Technical Lead |
| **Reviewed By** | — |
| **Approved By** | — |
| **Date Created** | 2026-08-02 |
| **Confidentiality** | Internal |

---

## Revision History

| Version | Date | Author | Description |
|---|---|---|---|
| 0.1 | 2026-08-02 | Technical Lead | Initial draft |
| 0.2 | 2026-08-08 | Technical Lead | Added §5 deployment notes (vercel.json, render.yaml, CI Postgres service, media URL resolution) for Prompt 12 |
| 0.3 | 2026-08-08 | Technical Lead | Prompt 14: expanded to a full developer + API reference; cross-references `docs/10-api-specification.md` |

---

## 1. Monorepo Structure

```
apps/web            Vite + React + Tailwind PWA (customer/artisan/admin UIs)
apps/api            Node.js + Express + Prisma REST API
packages/shared-types  Zod schemas + TS types shared by web and api
packages/tsconfig     Shared TypeScript configs
packages/eslint-config Shared ESLint configs
e2e/                Playwright end-to-end suite
docs/               Requirements, design, security, manuals, traceability
```

## 2. Key Commands

Run from the repository root:

| Command | Purpose |
|---|---|
| `pnpm install` | install all workspace dependencies |
| `pnpm dev` | start web (`:5173`) and api (`:4000`) concurrently |
| `pnpm lint` | lint the whole workspace |
| `pnpm typecheck` | TypeScript compiler checks (strict) |
| `pnpm run build` | build api (`tsc`) and web (`tsc && vite build`) |
| `pnpm --filter api run test` | API integration suite (Vitest + Supertest) |
| `pnpm --filter web run test` | web unit tests (Vitest + Testing Library) |
| `pnpm run test:e2e` | Playwright E2E (boots API + Vite, resets/seeds test DB) |
| `pnpm --filter api run test:smoke:db` | DB smoke: migrate deploy + seed + counts |
| `pnpm db:migrate` | create + apply a new migration |
| `pnpm db:deploy` | apply committed migrations |
| `pnpm db:seed` | seed demo data |
| `pnpm db:generate` | generate the Prisma client |

## 3. Development Workflow

1. Update `packages/shared-types` first if you change a shared schema/contract.
2. Change `schema.prisma`, then create a **migration** (`pnpm db:migrate`) —
   never `prisma db push` in production.
3. Backend logic belongs in `apps/api/src/services`; controllers stay thin and
   validate inputs with Zod.
4. Enforce roles/ownership on the server (`authenticate`, `requireRoles`,
   `assertOwner`), never in the UI alone.
5. Consume in the frontend with TanStack Query + Axios through
   `apps/web/src/lib/*Api.ts` wrappers.
6. Add tests for business-critical behaviour and run the full verification set
   (see `CONTRIBUTING.md`).

## 4. Environment Variables

- Copy `apps/api/.env.example` → `apps/api/.env` and
  `apps/web/.env.example` → `apps/web/.env`.
- Full local-vs-production matrix and cookie/CORS rules:
  `docs/14-deployment-and-infrastructure.md` §5.

## 5. API Documentation

The authoritative API specification is **`docs/10-api-specification.md`** —
methods, request/response shapes, status codes, validation and error codes.
This section is the quick map; deep-dive in the spec.

### 5.1 Base URL and conventions

- Base path: `/api/v1` (all routes below are relative to it).
- Authentication: `Authorization: Bearer <JWT>` for bearer-authed routes;
  refresh flow uses the `HttpOnly` cookie on `/auth` routes.
- Responses are JSON; errors use a structured shape with a machine `code`
  (e.g. `INVALID_FILE`, `REUSED_REFRESH_TOKEN`, `PAYLOAD_TOO_LARGE`).
- Every response returns `x-request-id` (correlation).

### 5.2 Module map

| Area | Routes (prefix `/api/v1`) | Roles |
|---|---|---|
| Auth | `/auth/register/*`, `/login`, `/refresh`, `/logout(-all)`, `/me`, `/verify-email`, `/forgot-password`, `/reset-password`, `/change-password`, `/send-verification` | public / cookie / Bearer |
| Health | `/health`, `/ready` | public |
| Discovery | `/search/artisans`, `/categories`, `/locations` | public |
| Public | `/artisans/:id`, `/artisans/:id/reviews` | public |
| Customer | `/dashboard/customer`, `/customer/profile`, `/bookings/customer/bookings*` | CUSTOMER |
| Artisan | `/dashboard/artisan`, `/artisan/*` (profile, avatar, portfolio, verification), `/bookings/artisan/bookings*` | ARTISAN |
| Booking | `/bookings/transition/:id`, `/admin/bookings*` | CUSTOMER/ARTISAN + ADMIN paths |
| Reviews | `/reviews` (POST/PUT) | CUSTOMER (owner) |
| Notifications | `/notifications`, `/notifications/:id/read`, `/notifications/read-all` | any (owner) |
| Media | `/media/:folder/:filename` | streamed with validation |
| Admin | `/admin/stats`, `/admin/users*`, `/admin/reviews*`, `/admin/categories`, `/admin/skills`, `/admin/audit`, `/admin/settings`, `/admin/verification-documents*` | ADMIN |

> For exact paths, params, bodies and responses, open
> `docs/10-api-specification.md`. The README `## Endpoints` tables mirror the
> headline routes for the auth/search/booking/review/admin surfaces.

### 5.3 Important API invariants

- Booking status changes are validated against the allowed transition graph
  and guarded by optimistic concurrency (`version`); every change appends to
  `BookingStatusHistory` and the audit log.
- Reviews recalculate `averageRating`/`totalReviews` in the same transaction,
  counting only **visible** reviews.
- Search never returns incomplete/suspended artisans (RULE-ART-001).
- Admin and ownership gates are enforced server-side; the frontend roles are
  UI-only.

## 6. Testing Strategy

- **API tests** (`apps/api/src/test/`): auth, authorization, artisan
  (onboarding/uploads/verification), public, discovery, booking, review,
  admin, dashboard, notifications, security, crypto, refresh tokens, media.
  They run against a real PostgreSQL test DB (`artisan_connect_test`) reset in
  `globalSetup`; rate limiters are relaxed in test mode.
- **Web tests** (`apps/web/src/**/*.test.tsx`): components/hooks/pages/pwa,
  jsdom + Testing Library.
- **E2E** (`e2e/`): Playwright boots API + Vite and resets/seeds the test DB;
  covers auth, role guards, public discovery, booking, reviews, PWA and a11y
  (axe-core). The `login()` helper waits for the login POST so the refresh
  cookie is committed before navigation.

> Note: a single E2E cold-start flake was observed at the login step under a
> fresh parallel run (22/23); re-run passes 23/23 (ISS-014). If you see it,
> re-run once before investigating a regression.

## 7. Deployment notes (Prompt 12–13)

- `apps/web/vercel.json` — Vite framework, SPA fallback rewrite, `/sw.js`
  no-cache + `Service-Worker-Allowed` header.
- `render.yaml` — Render Blueprint: `web` (API) + `job` (prisma migrate
  deploy); health check `/api/v1/health`; secrets `sync:false`.
- CI at `.github/workflows/ci.yml` runs the API suite against a Postgres 16
  service container.
- Public media URIs are relative (`/media/...`); the frontend resolves them
  against `VITE_API_BASE_URL` via `apps/web/src/lib/media.ts`.
- Full deployment/ops runbook: `docs/15-operations-and-maintenance.md` and
  `docs/14-deployment-and-infrastructure.md`.

## 8. Contribution rules

- Preserve completed prompts; no unrelated refactors.
- Migration over `db push`; server-side rules; validate all external inputs.
- Run the full verification set before opening a PR; report actual results.
- Update `docs/23` (traceability), `docs/21` (risks) and `docs/22` (decisions)
  when behaviour changes. See `CONTRIBUTING.md`.

---

*End of Developer Guide*