# ArtisanConnect

**Artisan Finder & Booking Platform** — an SD-06 capstone project created by **Mustapha Ibrahim** (3MTT Nigeria).

> **Live demo** — `https://artisan-connect.vercel.app` *(placeholder: the URL
> is added once the public deployment is provisioned — see
> `docs/14-deployment-and-infrastructure.md`)*.

## About

ArtisanConnect is designed to connect people who need skilled local work done
with trusted Nigerian artisans. It is intended to help customers find, evaluate
and securely book verified tradespeople — such as electricians, plumbers and
carpenters — while giving artisans a professional digital presence, transparent
reviews and a simpler path to more work. Because it is a public web app that
works on phones, it can help bring informal tradespeople into a fairer digital
marketplace and support local economies.

- **Customers** discover and compare artisans, request bookings, track progress
  and leave reviews.
- **Artisans** build verifiable profiles, manage availability, handle bookings
  and grow a public reputation.
- **Admins** moderate users, reviews and categories, and audit platform activity.

The application is a **Progressive Web App (PWA)**: installable on phones and
desktops, with an offline app shell — a fixed requirement of the brief.

## Stack

| Layer | Technology |
|---|---|
| Frontend | React, TypeScript, Vite, Tailwind CSS, React Router, TanStack Query, Axios, React Hook Form, Zod |
| Backend | Node.js, Express, TypeScript, Prisma ORM |
| Database | PostgreSQL (Docker Compose locally, Neon for public deploy) |
| Auth | JWT access tokens + rotating refresh tokens (HttpOnly cookie), Argon2id |
| Email | Mailpit (dev) / SMTP adapter (Resend forward path) |
| Tests | Vitest, Supertest, React Testing Library, Playwright |
| CI/CD | GitHub Actions, Vercel (web), Render (API) |

## Screenshots

*Screenshots are added here once the live build is reachable (see `docs/14` §3–9).*

- Home / search: `[add screenshot]`
- Browse & filter: `[add screenshot]`
- Artisan profile & reviews: `[add screenshot]`
- Customer booking dashboard: `[add screenshot]`
- Admin console: `[add screenshot]`

## Repository layout

```
apps/api      Express + TypeScript REST API (Prisma + PostgreSQL)
apps/web      React + Vite + Tailwind frontend
packages/shared-types   Shared Zod schemas
packages/eslint-config  Shared ESLint config
packages/tsconfig       Shared TypeScript configs
docs/                  Requirements, design and traceability documents
```

## Quick start (local)

> **Node.js requirement (Windows).** This project requires **Node v24 on Windows**.
> The `argon2@0.45.1` prebuilt binary (`argon2.glibc.node`) segfaults when loaded
> under Node v20 on this host, taking down the API and the test workers with it. It is byte-identical to the pristine tarball — this is a prebuild 
> ABI quirk, not code. Install Node **v24** (see `docs/19-installation-guide.md`
> §1) and ensure `node --version` reports v24 before running install/test/dev
> commands. Node v20 defaults and will crash the API with no code being touched.

```bash
# 1. Start PostgreSQL + Mailpit
docker compose up -d

# 2. Install dependencies (from repo root)
pnpm install

# 3. Create the schema and seed demo data (API workspace)
pnpm --filter api run db:generate
pnpm --filter api run db:deploy      # applies formal migrations in apps/api/prisma/migrations
pnpm --filter api run db:seed

# 4. Run both apps
pnpm dev            # API on :4000, web on :5173
```

The API config is validated by Zod at startup in `apps/api/src/config/env.ts`.
Copy `apps/api/.env.example` to `apps/api/.env` and adjust values. A local
`apps/api/.env` is already tracked for development and matches the defaults.

## Local demonstration runbook (one laptop)

Full detail (firewall rules, HTTPS limits, no-internet preflight, phone access)
is in `docs/14-deployment-and-infrastructure.md` §2. Summary:

> **Prerequisite — Windows Node v24.** Run every command below with **Node v24**
> on `PATH`; Node v20 crashes the API via the `argon2` prebuilt segfault (see
> **Quick start** and `docs/19` §1).

```bash
docker compose up -d        # Postgres + Mailpit, loopback-only
pnpm install
pnpm --filter api run db:generate
pnpm --filter api run db:deploy
pnpm --filter api run db:seed
pnpm dev                    # API :4000 + web :5173
```

- **Health**: `curl localhost:4000/api/v1/health`, `/api/v1/ready`.
- **Demo logins**: see the table below (all use `Password123!`).
- **Showing it on a phone / second laptop**: browse to
  `http://<LAPTOP-LAN-IP>:5173`; allow inbound TCP 5173 (and 4000) in Windows
  Firewall (`New-NetFirewallRule … -LocalPort 5173,4000 -Action Allow`). The
  database is never exposed to the LAN — port 5432 is bound to `127.0.0.1`.
- **HTTPS**: local dev is HTTP; PWA/service worker installability is verified
  either on `http://localhost:5173` (exempt) or on the deployed HTTPS URL. On a
  physical phone, use the deployed HTTPS site instead of local LAN HTTP.
- **No-internet venue**: everything runs locally; only the API↔web loopback is
  used. See the preflight checklist in `docs/14-deployment-and-infrastructure.md` §2.6.

## Public demonstration deployment (Vercel + Render + Neon)

Targets a live demo site on free tiers: web → **Vercel**, API → **Render**,
database → **Neon**, uploads → local-adapter (Cloudinary later), email →
SMTP/Resend (local/log fallback). Blueprints: `apps/web/vercel.json` and
`render.yaml`; full guide (cookie/CORS matrix, health checks, rollback,
troubleshooting) in `docs/14-deployment-and-infrastructure.md` §3–9.

> The live links are placeholders until credentials authorize a deploy.

## Authentication architecture

### Token model
- **Access token**: short-lived JWT (`JWT_EXPIRES_IN`, default `15m`), sent as
  `Authorization: Bearer <token>`, signed with `JWT_SECRET`.
- **Refresh token**: signed JWT (marks itself `typ: refresh`), long-lived
  (`REFRESH_TOKEN_TTL_DAYS`, default 7 days), signed with `REFRESH_SECRET`,
  carrying a random `jti` per issuance.
- **Storage**: the refresh token is delivered only as an **HttpOnly, Secure,
  SameSite=Strict** cookie (`COOKIE_NAME`, default `ac_refresh`) on the
  `/api/v1/auth` path. Only a **SHA-256 hash** of the refresh token is stored in
  `UserSession` — the plaintext is never persisted.

### Refresh rotation & reuse detection
On every `/auth/refresh` the session’s stored token hash is replaced by the hash
of a newly issued token (same session id, new `jti`, refreshed expiry). A signed
session id (`sid`) lets the backend identify the session from a replay.

If a previously rotated token is replayed (**reuse detection**), the mismatch
between the stored hash and the presented hash triggers **revocation of the
entire token family** (all of that user’s sessions) and returns `401` with code
`REUSED_REFRESH_TOKEN`.

### Session & password lifecycle
- **Logout** deletes the session row and clears the cookie.
- **Logout all** deletes every session for the user.
- **Reset password** hashes the new password, revokes all sessions and consumes
  the reset token.
- **Change password** verifies the current password first.
- **Verify email** consumes a hashed, time-boxed token and flags the account.
- **Forgot password** always returns the same response for known/unknown emails
  (anti-enumeration).

### Authorization
- Backend middleware `authenticate` (JWT verify + account-status check) and
  `requireRoles(...)` enforce RBAC; `assertOwner(...)` enforces ownership.
- Roles `CUSTOMER`, `ARTISAN`, `ADMIN` are embedded in the JWT and checked on the
  server. The frontend uses roles only for UI, **not** as a security boundary.

## Endpoints (Prompt 4)

All under `/api/v1/auth` (rate-limited on login/register/refresh/password).

| Method | Path | Auth | Purpose |
|---|---|---|---|
| POST | `/register/customer` | – | register customer |
| POST | `/register/artisan` | – | register artisan |
| POST | `/login` | – | login (sets refresh cookie) |
| POST | `/refresh` | cookie | rotate access token |
| POST | `/logout` | cookie | end current session |
| POST | `/logout-all` | Bearer | end all sessions |
| GET | `/me` | Bearer | current user |
| POST | `/send-verification` | Bearer | re-send verify email |
| POST | `/verify-email` | – | confirm email token |
| POST | `/forgot-password` | – | send reset link |
| POST | `/reset-password` | – | set new password |
| POST | `/change-password` | Bearer | change password |
| GET | `/health`, `/ready` | – | liveness/readiness |

## Dashboards, notifications & hardening (Prompt 5)

Role-based dashboards are served from `apps/api/src/services/dashboard.service.ts`.
Every summary query is scoped by the caller's own profile id, so an account can
never read another account's bookings, earnings or ratings (enforced by role
gates on the routes and verified by isolation tests).

| Endpoint | Role | Purpose |
|---|---|---|
| `GET /api/v1/dashboard/customer` | CUSTOMER | profile, booking status counts, review reminders, recent bookings, notifications + unread count |
| `GET /api/v1/dashboard/artisan` | ARTISAN | profile, queue/earnings/rating/portfolio metrics, onboarding completeness, verification status, notifications |
| `GET /api/v1/notifications` | any | paginated inbox + `unreadCount` |
| `PATCH /api/v1/notifications/:id/read` | any (owner) | mark one notification read |
| `POST /api/v1/notifications/read-all` | any | mark all notifications read |
| `GET /api/v1/customer/profile` | CUSTOMER | own account + profile details |
| `PATCH /api/v1/customer/profile` | CUSTOMER | update own name / phone |

The dashboard pages at `/app/customer` and `/app/artisan` are now tabbed
(**Overview · Bookings · Profile**). Overview tabs surface the metrics above,
an availability toggle (artisan), a verification status card, onboarding
completeness, review reminders (customer) and an in-place Notifications panel
with per-item and "mark all read" actions.

### API hardening

- `x-powered-by` disabled; Helmet on with a `cross-origin` static-resource
  policy so `/media` images can be embedded by the frontend.
- JSON bodies capped at **256 kb** (`413 PAYLOAD_TOO_LARGE`); malformed JSON
  returns `400 BAD_JSON`.
- A general API rate limiter (`apiLimiter`) now complements the tighter
  login/register/refresh/password limiters (still lifted only in `NODE_ENV=test`).
- Uploads are magic-byte sniffed (`assertImageMagic`): PDF/GIF/executable/ZIP
  and HTML/script signatures are rejected (`400 INVALID_FILE`) even when the
  declared MIME type is `image/*`.
- Logs redact `Authorization`, cookies and token fields; every response carries
  `x-request-id` (generated, or the client's `x-correlation-id` echoed back) so
  support can correlate requests with log lines.

## Search, filtering & discovery (Prompt 7)

Artisan discovery runs **server-side** (`apps/api/src/services/discovery.service.ts`)
with validated query params, allowlisted sorting, indexed columns and
pagination. The browser never loads the full artisan table.

### `GET /api/v1/search/artisans`

| Query param | Type | Meaning |
|---|---|---|
| `q` | string (≤100) | free-text across name, business name, bio, category, skill |
| `categoryId` | uuid | must be an artisan's primary/secondary category |
| `skillId` | uuid | must be one of the artisan's skills |
| `stateId` | uuid | artisan serves a city in this state |
| `cityId` | uuid | artisan serves this city |
| `minRating` | 0–5 | `averageRating >=` |
| `verified` | `true`/`false` | verified-only or unverified-only |
| `availability` | `AVAILABLE`/`UNAVAILABLE` | current availability |
| `minExperience` / `maxExperience` | int 0–60 | years of experience range |
| `minCharge` / `maxCharge` | int | minimum-charge (price) range |
| `sort` | `relevance`\|`rating`\|`reviews`\|`experience`\|`newest` | ordering |
| `page` | int ≥1 | page number (default 1) |
| `limit` | int 1–50 | page size (default 20) |

**Eligibility (hard rule):** only profiles that are `onboardingCompleted`
**and** whose `user.isActive` is true are returned. Suspended, deactivated and
incomplete profiles are always excluded (RULE-ART-001).

**Relevance (transparent):** `relevance` sorts by `isVerified desc →
averageRating desc → totalReviews desc → createdAt desc`; the keyword is matched
case-insensitively across name, business name, bio, category and skill.

Example — verified plumbers serving Ikeja, budget ≤ ₦17,000, sorted by rating:

```bash
curl "http://localhost:4000/api/v1/search/artisans?q=plumber&cityId=<cityId>&verified=true&maxCharge=17000&sort=rating&limit=10"
```

Response shape:

```json
{
  "data": {
    "items": [{ "id": "...", "businessName": "...", "isVerified": true, "category": { "id": "...", "name": "Plumber" }, "serviceAreas": [{ "cityId": "...", "city": "Ikeja", "stateId": "...", "state": "Lagos" }], "averageRating": 4.8, "totalReviews": 40 }],
    "sortApplied": "sort=rating",
    "pagination": { "page": 1, "limit": 10, "total": 3, "totalPages": 1, "hasNextPage": false }
  }
}
```

Supporting endpoints: `GET /api/v1/categories` (with skills) and
`GET /api/v1/locations` (states with cities) power the filter controls.

## Bookings (Prompt 8)

Booking management is served by `apps/api/src/services/booking.service.ts`
and mounted under `/api/v1/bookings`. All endpoints require authentication
(the artisan/customer paths enforce role + ownership, the admin paths enforce
the `ADMIN` role).

### Booking lifecycle

Statuses: `PENDING → ACCEPTED/REJECTED/CANCELLED → IN_PROGRESS → COMPLETED`,
plus `DISPUTED` (from IN_PROGRESS or COMPLETED within 48h). Transitions are
enforced in the backend (no unrestricted updates) and each transition appends a
row to `BookingStatusHistory` recording `fromStatus`, `toStatus`, actor and
optional `reason`/`notes`. A `version` column provides optimistic concurrency
so a second concurrent transition fails with `409 CONFLICT`.

### Booking endpoints

| Method | Path | Role | Purpose |
|---|---|---|---|
| POST | `/api/v1/bookings/customer/bookings` | CUSTOMER | create a booking request |
| GET | `/api/v1/bookings/customer/bookings` | CUSTOMER | list own bookings |
| GET | `/api/v1/bookings/customer/bookings/:id` | CUSTOMER | booking detail + history |
| GET | `/api/v1/bookings/artisan/bookings` | ARTISAN | list assigned bookings |
| GET | `/api/v1/bookings/artisan/bookings/:id` | ARTISAN | booking detail + history |
| POST | `/api/v1/bookings/transition/:id` | CUSTOMER/ARTISAN | accept / reject / cancel / start / complete / dispute |
| GET | `/api/v1/admin/bookings` | ADMIN | admin booking list (status/customer/artisan filters) |
| POST | `/api/v1/admin/bookings/:id/transition` | ADMIN | admin transition |
| POST | `/api/v1/admin/bookings/:id/cancel` | ADMIN | admin cancel of non-terminal booking |

Rules enforced in the service (RULE-BOOK catalogue):

- Rejecting requires a reason ≥ 10 characters (422 `REASON_REQUIRED`).
- An artisan cancelling an accepted booking must provide a reason.
- Customers may dispute IN_PROGRESS or COMPLETED bookings; COMPLETED disputes
  are only allowed within a 48-hour window (422 `DISPUTE_WINDOW_EXPIRED`).
- Customers cannot book themselves (400 `SELF_BOOKING`) or an `UNAVAILABLE`
  or inactive/incomplete artisan (422 `UNAVAILABLE_ARTISAN`).
- Ownership is enforced server-side: booking detail and transitions return
  403 for non-participants.

Customers and artisans get booking lists on their dashboards
(`/app/customer`, `/app/artisan`) with live status, cost, address, action
buttons and an expandable history timeline. A "New booking" wizard
(`/app/customer/bookings/new`) collects the artisan, description, preferred
time, estimated cost and a validated service address. Public artisan profiles
expose a "Request this artisan" button that pre-fills the wizard.

## Reviews, ratings & administration (Prompt 9)

### Reviews

| Endpoint | Auth | Purpose |
|---|---|---|
| `GET /api/v1/artisan/:id/reviews` | public | visible reviews, aggregate + star distribution |
| `POST /api/v1/reviews` | CUSTOMER | submit review for own **COMPLETED** booking (rating 1–5, comment ≥ 10 chars) |
| `PUT /api/v1/reviews/:id` | CUSTOMER (owner) | edit own review inside the configurable window |

Eligibility rules (RULE-REV-001..006): only the customer of a booking may
review it, only after `COMPLETED`, at most one review per booking, rating must
be an integer 1–5, and the artisan's stored `averageRating`/`totalReviews` are
**recalculated in the same transaction** from *visible* reviews only. The
review-edit window is configurable in the admin Settings tab
(`REVIEW_EDIT_WINDOW_HOURS`). Suspended customers are blocked from creating or
editing reviews by the existing `isActive` guard.

### Administration

`/app/admin` now contains a functional admin console with Overview stats,
Users, Reviews, Categories, Audit log and Settings tabs (admin credentials
below). Backend endpoints (all `ADMIN`-only, all audited):

| Endpoint | Purpose |
|---|---|
| `GET /api/v1/admin/stats` | platform summary (users/artisans/bookings/reviews/…) |
| `GET /api/v1/admin/users` | paginated user list (role/status/search filters) |
| `GET /api/v1/admin/users/:id` | full user profile (no password hash / tokens) |
| `POST /api/v1/admin/users/:id/suspend` · `/reactivate` | suspend/activate accounts (403 guard on suspend self/admin) |
| `GET /api/v1/admin/categories` · `POST` · `PATCH /:id` | taxonomy CRUD + active/inactive |
| `POST /api/v1/admin/skills` · `PATCH /:id` | skill create/edit/deactivate |
| `GET /api/v1/admin/reviews` | review list with visible/hidden filter |
| `POST /api/v1/admin/reviews/:id/hide` · `/unhide` | moderate policy-violating reviews (kept in history, excluded from aggregates) |
| `GET /api/v1/admin/audit` | paginated audit log with filters |
| `GET /api/v1/admin/settings` · `PATCH` | read/update application settings |

## Frontend (Prompt 4 + PWA)

The `apps/web` client is a React + Vite + Tailwind SPA. It is fully
**Progressive Web App** enabled (manifest, service worker, offline fallback).

### Public routes

Public pages render inside a shared `PublicLayout` (header + footer) and fetch
artisan/category data from the API without authentication:

| Route | Page | Notes |
|---|---|---|
| `/` | Home | search hero, categories, featured verified artisans |
| `/browse` | Browse | server-side search + filters + pagination |
| `/categories` | Categories | full category list with skills |
| `/artisans/:id` | Artisan profile | public profile: bio, skills, portfolio |
| `/how-it-works` | How it works | steps |
| `/about` | About | mission |
| `/contact` | Contact | demo contact form |
| `/privacy` | Privacy | privacy policy |
| `/terms` | Terms | terms of service |
| `*` | 404 | catch-all inside `PublicLayout` |

Auth pages (`/login`, `/register`, `/forgot-password`, `/reset-password`,
`/verify-email`) render standalone (no public header/footer), and role-gated
dashboards live under `/app/{customer,artisan,admin}` behind `ProtectedRoute` +
`RoleRoute`.

### Design-system tokens

UI primitives live in `apps/web/src/components/ui/` (Button, Badge, Card,
Dialog, Form fields, Toast, Spinner/Empty/Error states, Alert). Tokens are
defined in `apps/web/tailwind.config.js`:

| Token | Value | Usage |
|---|---|---|
| `brand` | `#3b82f6`/`#2563eb` palette | primary actions & links |
| `ink` | `#0f172a`…`#94a3b8` | text hierarchy |
| `surface` | `#f8fafc` | alternating section background |
| `line` | `#e2e8f0` | borders / dividers |
| `ok` / `warn` / `danger` | `#16a34a` / `#d97706` / `#dc2626` | status colors |
| `shadow-card` / `shadow-pop` | | card vs hover elevation |

### PWA offline behavior

A standards-compliant `manifest.json` (`display: standalone`, `start_url: /`,
theme/background colors, SVG icons) and a service worker are served from
`apps/web/public/`:

- **Registration**: `src/lib/pwa.ts` calls `registerServiceWorker()` from
  `src/main.tsx` (skips when service workers are unsupported; never crashes the
  app on failure).
- **Conservative caching** (`public/sw.js`): precaches the app shell, caches
  static assets cache-first with background refresh, and runs navigations
  **network-first** so users always get the newest content online.
- **Offline fallback**: `public/offline.html` is returned when a navigation
  fails without a cached page.
- **Sensitive traffic is never cached**: the worker ignores non-`GET`
  (mutation) requests, `/api/...` routes, requests carrying an `Authorization`
  header, and URLs containing access/refresh tokens. Tokens are never written
  to a cache, and refresh tokens are not stored in the browser at all (they are
  HttpOnly cookies handled by the API).

## Local email testing

Email delivery is via **Mailpit** (in `docker-compose.yml`):

- Web UI to read sent mail: http://localhost:8025
- SMTP on port `1025`.

By default `EMAIL_ADAPTER=local` logs emails to the API console instead of
sending. To use Mailpit end-to-end set:

```
EMAIL_ADAPTER=smtp
SMTP_HOST=localhost
SMTP_PORT=1025
```

> Local adapter / Mailpit are **development-only** — do not rely on them for
> delivery in production. A production provider (e.g. Resend) is deferred.

## Demo logins

Seed users all use password **`Password123!`**:

| Role | Email |
|---|---|
| Admin | `admin@artisanconnect.test` |
| Customer | `customer1@artisanconnect.test` … `customer5@artisanconnect.test` |
| Artisan | `artisan1@artisanconnect.test` … `artisan10@artisanconnect.test` |

`customer1@artisanconnect.test` is a good general login for UI exploration.
Artisans 1–5 each have several completed bookings (with seeded customer reviews
and aggregate ratings), so you can also log in as `customer1@…`…`customer5@…`
to submit a review for those bookings or browse `/artisans/1` for a profile
with public reviews, ratings and a star-distribution chart.

## Testing

> Run the suite with **Node v24 on Windows** — Node v20 triggers the `argon2`
> prebuilt segfault that kills the API test workers (`docs/19-installation-guide.md` §6).

```bash
pnpm --filter api run test         # Vitest + Supertest (integration, test DB)
pnpm --filter api run lint
pnpm --filter api run typecheck
pnpm --filter web run test         # Vitest + Testing Library + jsdom
pnpm --filter web run lint
pnpm --filter web run typecheck
pnpm run build                     # builds api + web
pnpm test:e2e                      # Playwright (boots API + Vite, resets/seeds test DB)
pnpm --filter api run test:smoke:db # DB smoke: migrate deploy + seed + count assertions
```

API tests use the separate database `artisan_connect_test`, recreated via
`prisma migrate reset --force --skip-seed` (drops it and replays
`apps/api/prisma/migrations`) in `globalSetup`. Rate limiters are relaxed in
test mode so the suite can run without hitting brute-force counters.

Web tests run under Vitest with `jsdom` (`apps/web/vitest.config.ts`), using
`@testing-library/react`, `@testing-library/jest-dom` and `@testing-library/user-event`:

- `src/components/artisan/ArtisanCard.test.tsx` — card rendering/formatting
- `src/hooks/useAsync.test.ts` — data-fetch hook (loading/success/error/reload)
- `src/pages/HomePage.test.tsx` — public page with mocked API
- `src/lib/pwa.test.ts` — manifest schema, SW never-caching, SW registration

API integration tests (`apps/api/src/test/`): `auth`, `authorization`, `artisan`
(onboarding/uploads/verification), `public`, `discovery` (search filters,
sorting, pagination, hidden profiles, verified-only, no PII leakage),
`booking` (lifecycle/transitions/access rules), `review`
(eligibility, one-per-booking, window editing, aggregate recalculation),
`admin` (role guard, users, taxonomy, review moderation, audit, stats),
`dashboard` (role gates, per-role stats and cross-account isolation),
`notifications` (inbox, mark read, ownership) and `security`
(helmet headers, request-id echo, body limits, malformed JSON, upload
magic-byte sniffing, CORS).

TypeScript is configured with `noEmit: true` for the web app so `tsc` in the
`build` step type-checks without emitting `.js` into `src/`.

## Environment variables

Full matrix (local vs. production) and cookie/CORS rules are in
`docs/14-deployment-and-infrastructure.md` §5. Key ones:

| Variable | Default | Purpose |
|---|---|---|
| `DATABASE_URL` | – (required) | PostgreSQL connection |
| `JWT_SECRET` | dev-only (min 32) | signs access tokens; must be overridden in production |
| `REFRESH_SECRET` | dev-only (min 32) | signs refresh tokens; must be overridden in production |
| `JWT_EXPIRES_IN` | `15m` | access token lifetime |
| `REFRESH_TOKEN_TTL_DAYS` | `7` | refresh/session lifetime |
| `CORS_ORIGIN` | `http://localhost:5173` | allowed frontend origin (credentials) |
| `FRONTEND_URL` | `http://localhost:5173` | used for builder links etc. |
| `COOKIE_SECURE` | `false` | set `true` in production |
| `COOKIE_SAME_SITE` | `strict` | `none` (with Secure) when frontend/API are cross-site |
| `EMAIL_ADAPTER` | `local` | `local` or `smtp` |
| `STORAGE_ADAPTER` | `local` | `local` (Cloudinary deferred) |
| `VITE_API_BASE_URL` (web) | `http://localhost:4000/api/v1` | API base the browser calls |

## Security caveats

- Production **must** set nontrivial `JWT_SECRET`/`REFRESH_SECRET` — the API
  refuses to boot in `NODE_ENV=production` with the dev placeholder secrets.
- Enable `COOKIE_SECURE=true` under HTTPS in production.
- Rate limiting protects `login`, `register`, `refresh` and password endpoints,
  plus a general `apiLimiter` on the whole `/api/v1` surface. Limits are
  intentionally lifted only when `NODE_ENV=test`.
- JSON request bodies are capped at 256 kb and uploads are magic-byte checked;
  log output redacts `Authorization`, cookie and token values; every response
  returns a `x-request-id` correlation id.
- Access tokens are held only in memory on the frontend; the refresh cookie is
  HttpOnly so it is not readable by JavaScript. **Never** store refresh tokens
  in `localStorage`.
- All passwords are hashed with **Argon2id**; only hashes are stored, and only
  the SHA-256 hash of a refresh token is persisted in the database.

## Installing as a PWA

1. Open the deployed site (or `http://localhost:5173` in a supporting browser)
   in Chrome, Edge or a phone browser.
2. Click the install icon in the address bar (Chrome/Edge) or use the browser
   menu → **Install app / Add to Home Screen**.
3. Launch from the home screen/desktop: the app opens in **standalone** mode
   (no browser chrome) and keeps an offline shell (`offline.html`) with cached
   static assets.

The manifest (`apps/web/public/manifest.json`) declares `display: standalone`
and the icons; the service worker (`apps/web/public/sw.js`) uses network-first
navigations and never caches `/api` traffic or `Authorization`-bearing requests
(see the PWA section above for the exact security boundary).

## Roadmap

| Status | Item |
|---|---|
| Done | Prompts 1–13: requirements, architecture, DB, auth, dashboards, artisan onboarding & verification, search, bookings, reviews & admin, testing/QA, deployment readiness, README & 3MTT submission |
| Next (deferred) | Public deploy to Vercel + Render + Neon (configs ready, needs credentials) |
| Deferred | Payment integration for bookings |
| Deferred | In-app chat between customer and artisan |
| Deferred | Cloudinary storage adapter (local adapter used today) |
| Deferred | Resend (or equivalent) email adapter |
| Deferred | Real licence decision, screenshots, demo-video upload |

## Known limitations

- Uploads use the local filesystem adapter; on Render's free tier disk is
  ephemeral, so uploaded media is lost on redeploy (seed data is unaffected).
  Cloudinary is the forward path (`RSK-008`).
- Cross-site cookie flow (Vercel `.vercel.app` ↔ Render `.onrender.com`) requires
  `COOKIE_SAME_SITE=none` + `COOKIE_SECURE=true`; see `docs/14` §5 matrix.
- No production email provider yet — Mailpit/SMTP only in dev (`RSK-004`).
- Free-tier cloud services may cold-start slowly and are not an SLA.

## Contributing

See [`CONTRIBUTING.md`](CONTRIBUTING.md). In short: preserve completed prompts,
no unrelated refactors, server-side rules, migrations over `db push`, and run
the full verification set before opening a PR.

## Security

See [`SECURITY.md`](SECURITY.md) for the supported-versions policy and how to
report a vulnerability privately. The security design is documented in
`docs/12-security-design.md`.

## License

See [`LICENSE`](LICENSE) — a licence has not yet been selected by the
maintainer (placeholder; rights reserved until then).

## Acknowledgements

- **Mustapha Ibrahim** — Author and Lead Full-Stack Developer.
- **3MTT Nigeria** — programme and capstone brief (SD-06).
- The maintainer and reviewers recorded in `docs/00-document-register.md`.
- Open-source libraries this project depends on (see each `package.json`).