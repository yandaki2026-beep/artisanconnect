# ArtisanConnect — Issue and Decision Log

| Field | Value |
|---|---|
| **Project Name** | ArtisanConnect |
| **Document Title** | Issue and Decision Log |
| **Document ID** | AC-DOC-022 |
| **Version** | 0.7 |
| **Status** | Draft |
| **Prepared By** | Technical Lead |
| **Reviewed By** | — |
| **Approved By** | — |
| **Date Created** | 2026-08-02 |
| **Date Updated** | 2026-08-08 |
| **Confidentiality** | Internal |

---

## Revision History

| Version | Date | Author | Description |
|---|---|---|---|
| 0.1 | 2026-08-02 | Technical Lead | Initial draft |
| 0.2 | 2026-08-08 | Technical Lead | Added DEC-014..DEC-016 and ISS-007 |
| 0.3 | 2026-08-08 | Technical Lead | Added DEC-018..DEC-021 and ISS-008 (dashboards, notifications, hardening) |
| 0.4 | 2026-08-08 | Technical Lead | Added DEC-022 and ISS-009..ISS-011 (testing/QA stage, Prompt 11) |
| 0.5 | 2026-08-08 | Technical Lead | Added DEC-024..DEC-027 and ISS-012 (deployment & live-build readiness, Prompt 12) |
| 0.6 | 2026-08-08 | Technical Lead | Added DEC-028..DEC-029 and ISS-014 (README/GitHub/3MTT readiness, Prompt 13) |
| 0.7 | 2026-08-08 | Technical Lead | Added DEC-030 (professional manuals & handover, Prompt 14) |

---

## Approval

| Role | Name | Signature | Date |
|---|---|---|---|
| Prepared By | Technical Lead | — | — |
| Reviewed By | — | — | — |
| Approved By | — | — | — |

---

## 1. Purpose

This document tracks significant issues encountered during the project lifecycle and formally records key decisions made to resolve them. It serves as a historical record of project governance.

---

## 2. Decision Log

| ID | Date | Topic | Decision | Rationale | Owner | Status |
|---|---|---|---|---|---|---|
| DEC-001 | 2026-08-02 | Architecture | Adopt a PNPM Monorepo structure with separate `web` and `api` applications. | Simplifies dependency management and code sharing (e.g., types, Zod schemas) between frontend and backend while maintaining clear deployment boundaries. | Technical Lead | Approved |
| DEC-002 | 2026-08-02 | Scope | Exclude online payments and escrow from the first release. | Significant regulatory and technical complexity not required to demonstrate the core SD-06 requirements. | Business Analyst | Approved |
| DEC-003 | 2026-08-02 | Tech Stack | Use Render for API and Vercel for Web hosting. | Render provides robust Node.js support; Vercel is optimal for Vite/React applications. Both offer adequate free tiers for demonstration. | DevOps Engineer | Approved |
| DEC-004 | 2026-08-07 | Auth | Sign refresh tokens as HS256 JWTs carrying a session id (`sid`) and a per-issuance `jti`, storing only the SHA-256 hash; rotate on every refresh and revoke the whole family on reuse. | A replayed rotated token cannot match the current stored hash, so the backend can revoke every session of that user (`REUSED_REFRESH_TOKEN`); the random `jti` guarantees each issued token differs. | Security Engineer | Approved |
| DEC-005 | 2026-08-07 | Auth | Email is delivered through `EMAIL_ADAPTER`: `local` (logged to console) or `smtp` (e.g. Mailpit). No delivery is claimed unless an adapter handled it. | Keeps local development useful without external providers and avoids false delivery claims. | Security Engineer | Approved |
| DEC-006 | 2026-08-07 | Uploads | Introduce a `StorageAdapter` interface with a `local` filesystem implementation; uploads are written to a storage directory OUTSIDE the public web root and streamed through controlled `/media` routes that validate MIME type and ownership. Cloudinary is deferred behind the same interface. | Keeps a single seam for a production provider, prevents path traversal and arbitrary file execution, and keeps verification documents private. | Security Engineer | Approved |
| DEC-007 | 2026-08-07 | Verification | Verification documents are stored under a `verification/` namespace never served by the public media route; they are streamed only via `/artisan/verification-documents/:id` (owner) and `/admin/verification-documents/:id` (ADMIN). | Enforces FR-FILE-005 that verification documents are accessible only to the artisan and admins. | Security Engineer | Approved |
| DEC-008 | 2026-08-07 | Search | Implement server-side discovery at `GET /api/v1/search/artisans` with Zod-validated query params, an allowlisted sort enum, pagination via `skip/take` + `count`, and `@@index` directives on every filter/sort field. | The browser must never load the full artisan table; validated queries and allowlisted ORDER BY prevent expensive or injected sorts. | Technical Lead | Approved |
| DEC-009 | 2026-08-07 | Relevance | Define transparent relevance as `isVerified desc → averageRating desc → totalReviews desc → createdAt desc`, with keyword matched case-insensitively across name, business name, bio, category and skill; the effective rule is returned as `sortApplied`. | Provides a deterministic, explainable ranking without a dedicated full-text index in this release; a `tsvector` upgrade can be swapped in behind the same service boundary. | Technical Lead | Approved |
| DEC-010 | 2026-08-07 | Booking disputes | Enforce the 48-hour COMPLETED→DISPUTED window by reading the timestamp of the most recent COMPLETED status-history entry rather than a booking-level `completedAt` column. | Keeps the audit trail single-sourced (history is the record of truth) and avoids a redundant writable column. Applied only for CUSTOMER-initiated disputes on COMPLETED. | Technical Lead | Approved |
| DEC-011 | 2026-08-07 | Booking concurrency | Optimistically guard every status change with a `version` integer on Booking: the transition uses `updateMany({ where: { id, status, version }, data: { status, version+1 } })` and returns `409 CONFLICT` when zero rows match. | Prevents double-accept and similar races under concurrent requests without heavyweight row locks. | Technical Lead | Approved |
| DEC-012 | 2026-08-07 | Booking notifications | In-app notifications resolve profile IDs → user IDs via the owning CustomerProfile/ArtisanProfile so the Notification table's FK-to-User is always satisfied on transitions. | The booking only stores profile IDs for the two parties; a direct insert would violate FK constraints (observed in tests). | Security Engineer | Approved |
| DEC-013 | 2026-08-07 | Booking deprecation | Expose a shared public-state enum for status changes; each successful transition writes one `BookingStatusHistory` row and one `AuditLog` row inside the same transaction. | Guarantees history and audit are never more than one state ahead of the booking itself. | Technical Lead | Approved |
| DEC-014 | 2026-08-08 | Reviews | Reviews carry an `isVisible` flag managed by the admin: hiding a review keeps its audit of history intact but excludes it from `averageRating`/`totalReviews` aggregates and the public list. | FR-REV-009 requires moderation of policy-violating reviews while the audit trail must be retained; a soft visible/hidden flag satisfies both without destructive deletes. | Security Engineer | Approved |
| DEC-015 | 2026-08-08 | Reviews | Aggregate rating fields (`averageRating`, `totalReviews`) are recomputed in the same transaction from every review create/edit/hide/unhide, counting **visible** reviews only. | Prevents the stored rating drifting from the review list and keeps the displayed star average consistent with what reviewers can see. | Technical Lead | Approved |
| DEC-016 | 2026-08-08 | Settings | Introduce a single-row-kv `AppSetting` table for runtime tunables (e.g. the review edit window) exposed through the admin Settings tab. | Lets admins adjust behaviour without code changes or per-flag migrations. | Technical Lead | Approved |
| DEC-017 | 2026-08-08 | Schema management | Adopt a formal Prisma Migrate history under `apps/api/prisma/migrations` (initial migration `init_and_review_moderation` recorded via `migrate resolve` because the dev DB was created with `db push`); retire `db push` everywhere. | Schema changes must be reviewed, versioned and reproducible in CI/test/prod; an empty migrate status proved the existing dev DB matched the schema before baselining, so no data was lost. | Technical Lead | Approved |
| DEC-018 | 2026-08-08 | Dashboards | Add role-scoped summary endpoints `GET /api/v1/dashboard/customer` and `GET /api/v1/dashboard/artisan`; every query is scoped by the caller's own profile ID (CustomerProfile / ArtisanProfile), and role-gated frontends aggregate the summaries into Overview tabs. | Dashboards must be role-aware and data-isolated: a client may never receive aggregate rows belonging to other accounts (verified by AC-TEST-DASH-001/002). | Technical Lead | Approved |
| DEC-019 | 2026-08-08 | Notifications | Add a Notifications inbox (`GET /api/v1/notifications`, `PATCH /api/v1/notifications/:id/read`, `POST /api/v1/notifications/read-all`) that reads the in-app rows the booking flow already produces; read mutations enforce ownership. | Completes the notifications lifecycle end-to-end (write → list → read) and covers FR-NOTIF-007/008 for the dashboard. | Technical Lead | Approved |
| DEC-020 | 2026-08-08 | Customer profile | Expose `GET/PATCH /api/v1/customer/profile` (CUSTOMER-only) so customers can self-serve edits to name and phone; phone is updated on the User row inside the same transaction with audit. | Customers previously had no self-service profile surface; the change is isolated and audited. | Technical Lead | Approved |
| DEC-021 | 2026-08-08 | Hardening | Harden the HTTP surface: disable `x-powered-by`; Helmet with a `cross-origin` static-resource policy (for avatar media); 256 kb JSON parse cap (413); a general API rate limiter beside the auth ones; magic-byte sniffing for uploads (denies PDF/GIF/executable/ZIP/HTML signatures even with spoofed MIME); pino redaction of Authorization/cookies/tokens; a `x-request-id` correlation echo. | NFR security: tokens must never reach logs, oversized/malformed bodies must fail cleanly, and obvious polyglot uploads must be rejected. Verified by AC-TEST-SEC-001. | Security Engineer | Approved |
| DEC-022 | 2026-08-08 | Testing | Add a root Playwright E2E layer (`e2e/`) with its own `webServer` config that boots the API and the Vite dev server, and a `globalSetup` that resets + seeds the test DB once per run; seed-credential sign-in helper waits for the login POST so hard navigations after login rely on the refresh-cookie session restore rather than the in-memory access token. | E2E must exercise the real full stack (SPA -> API -> DB) against deterministic seed data; the in-memory-only access token cannot survive a full page reload, so tests must let the refresh cookie establish the session before navigating. | QA Lead | Approved |
| DEC-023 | 2026-08-08 | Frontend auth | The 401 interceptor in `apps/web/src/lib/api.ts` only hard-redirects to `/login` when the current pathname starts with `/app`. Public routes (`/`, `/browse`, `/how-it-works`, `/categories`) render for guests without a bounce. | The previous guard excluded only `/login`/`/register`/`/verify-email`, so any unauthenticated visit to a public page (e.g. `/browse`) triggered `/auth/me` 401 → failed refresh → hard redirect to `/login`, breaking public discovery and corrupting axe scans (they analysed the login form instead of the intended page). | Frontend | Approved |
| DEC-024 | 2026-08-08 | CI database | Add a PostgreSQL 16 service container to `.github/workflows/ci.yml` and run `prisma generate` before the build/test steps; the API integration suite sets `DATABASE_URL` to `TEST_DATABASE_URL` and replays migrations in globalSetup. | The workflow previously ran `pnpm test` with no database, so the API suite would fail on every PR and block merges — a blocker for the GitHub-ready deliverable. | DevOps Engineer | Approved |
| DEC-025 | 2026-08-08 | Local infra | Docker Compose binds PostgreSQL and Mailpit to `127.0.0.1` only; only the app ports (API 4000, web 5173) are exposed to the LAN for local demonstration. | The database must never be reachable from other network devices; the demo laptop alone needs the app ports open. | DevOps Engineer | Approved |
| DEC-026 | 2026-08-08 | Media URLs | Add `apps/web/src/lib/media.ts` (`resolveMediaUrl`) so relative `/media/...` URIs returned by the API are prefixed with `VITE_API_BASE_URL` when rendered by the browser. | Uploaded avatar/portfolio URLs were stored relative and served under the API base, so they would 404 from a different web origin (local web:5173 ↔ api:4000, and Vercel ↔ Render). Absolute seeded placeholder URLs pass through unchanged. | Frontend | Approved |
| DEC-027 | 2026-08-08 | Deployment | Provide `apps/web/vercel.json` (SPA fallback + SW no-cache) and `render.yaml` (web service + migrate job, secrets `sync:false`); document the cookie/CORS matrix, health checks, rollback and troubleshooting in `docs/14-deployment-and-infrastructure.md`. | Live deployment on free tiers is demonstration infra; until credentials exist, the verified guide + placeholders satisfy the deliverable without guessing at live URLs. | DevOps Engineer | Approved |
| DEC-028 | 2026-08-08 | Repository readiness | Harden `.gitignore` (cover `.env.*` variants, storage dirs, TS build info, IDE files), and add `SECURITY.md`, `CONTRIBUTING.md`, a `LICENSE` placeholder, issue templates + PR template, and `docs/33-public-repository-checklist.md` with release/tag notes. | The repo becomes public only after the maintainer authorises it; artefacts must be ready and secrets/artifacts scanned before that. | Technical Lead | Approved |
| DEC-029 | 2026-08-08 | 3MTT content | Produce the submission package: 100–180 word theme statement (Digital Inclusion and Local Economic Empowerment + 4 alternatives), non-technical/technical problem-solution-impact-technology narratives, labelled submission fields, demo-credential set, and a timestamped 2:30 demo script (`docs/30`, `docs/31`, `docs/32`). | Submission needs one authoritative text source with real seeded demo accounts and placeholders for live links rather than fabricated URLs. | Technical Lead | Approved |
| DEC-030 | 2026-08-08 | Manuals | Create the professional-manual set (`docs/15-24` series): customer (16), artisan (34, new id), admin (17), install (19), developer + API reference (18), ops/maintenance/backup/restore/incident (15), release notes (20), handover & credentials-transfer (24). Cross-reference README and the API spec (`docs/10`) rather than duplicating endpoints. | Handover-worthy ops documentation must reflect the real UI/API and avoid propagating conflicting instructions; screenshots are labeled as pending until a live build exists. | Technical Lead | Approved |

| DEC-031 | 2026-08-08 | Prompt 15 audit reconciliation | From the brutal audit: enforce RULE-ART-001 on the public `/api/v1/artisans` listing (add `onboardingCompleted: true` filter + regression test), document the ADMIN-only `IN_PROGRESS → CANCELLED` transition (FR-BOOK-017) in the business-rules catalogue, and correct doc drift: `manifest.webmanifest`→`manifest.json`, reviews path `/artisan/:id/reviews`→`/artisans/:id/reviews`, and remove the unimplemented `GET /api/v1/admin/skills` (skills are listed via GET `/admin/categories`). | Search (`RULE-ART-001`) and the public listing must not diverge, and every documented endpoint/asset claim must match the shipped code before the final Word pack is generated. | Technical Lead | Approved |
| DEC-032 | 2026-08-09 | National location taxonomy | Expand locations to all 36 states + FCT and 768 LGAs: new JSON dataset (`prisma/data/nigeria-locations.json`), transactional upsert seed, data migration `20260809115035_add_all_nigerian_states_and_lgas`, new endpoints `GET /locations/states` and `GET /locations/states/:stateId/lgas`, and a reusable cascading `LocationSelector` used in BrowsePage + CreateBookingPage. | The existing `City` model already satisfied the required LGA shape (`@@unique([name, stateId])`, `@@index([stateId])`), so it was kept as the de-facto LGA table rather than renamed (avoids ~15-file churn for zero functional gain); the migration is data-only, so `prisma migrate dev` would not generate it automatically. | Technical Lead | Approved |

---

## 3. Issue Log

| ID | Date Raised | Description | Impact | Priority | Owner | Resolution | Status |
|---|---|---|---|---|---|---|---|
| ISS-001 | 2026-08-02 | Clarification needed on handling overlapping roles (e.g., a user wanting to be both customer and artisan). | Medium | High | Business Analyst | Decided: A user has one primary role (CUSTOMER or ARTISAN) per account to simplify auth and UI in the first release. | Closed |
| ISS-002 | 2026-08-07 | ArtisanProfile gained onboarding columns (yearsOfExperience, minimumCharge, maxChargeRate, availability, preferredContact, phone, stateId, onboardingCompleted); note that `hourlyRate` predates it. | Low | Medium | Technical Lead | Columns added and seeded; `onboardingCompleted` recomputed in a service (`refreshOnboardingCompleted`) rather than a DB trigger to keep booking-gating logic in application code. Verified via `db push` on dev + test DBs. | Closed |
| ISS-003 | 2026-08-07 | FR-ART-010 (public 4-state verification badge: UNVERIFIED/PENDING_REVIEW/VERIFIED/REJECTED) not surfaced on the public artisan profile yet. | Low | Medium | Frontend | Backend stores `isVerified` and VerificationRequest.status; the 4-state badge is left for the frontend profile/review UI and remains Not Started in the RTM. | Open |
| ISS-004 | 2026-08-07 | Existing `/browse` did client-side filtering by loading all artisans (violates "never load all artisans for browser-only filtering"). | Medium | Medium | Frontend | Rebuilt `BrowsePage` to query the new `GET /api/v1/search/artisans` endpoint with URL-driven, debounced keyword and server-side pagination. | Closed |
| ISS-005 | 2026-08-07 | Dev DB `artisan_connect` was empty after `db push` (no relations), so search results could not be smoke-tested locally; test DB was fine. | Medium | Medium | DevOps | `db push` succeeded and tables were later verified; ran `db seed` to repopulate demo artisans, then confirmed indexes exist on the dev DB. | Closed |
| ISS-006 | 2026-08-07 | Booking integration test initially failed with `Notification_userId_fkey` FK violations because the transition service targeted customer/artisan profile IDs instead of user IDs. | Critical | High | Backend | `notificationTargets` now resolves profiles to user IDs inside the transaction; covered by the booking notification test (AC-TEST-BOOKING-001). | Closed |

| ISS-007 | 2026-08-08 | Seed data for Prompt 2 predated the review feature and created no completed bookings with reviews, so the public profile UI, ratings and aggregates could not be demonstrated. | Medium | High | Backend | Seed rewritten: artisans 1–5 now have several `COMPLETED` bookings (2026-03–2026-06) with seeded customer reviews and recalculated aggregate ratings + star distributions. | Closed |
| ISS-008 | 2026-08-08 | In-app booking notification text used a naive `label + "ed"` past tense, producing ungrammatical messages ("Booking X was completeed.") on customer/artisan dashboards. | Low | Medium | Backend | Replaced with an explicit `ACTION_PAST` map (accepted/rejected/cancelled/started/completed/disputed) in `booking.service.ts`; covered by the dashboard notification assertion. | Closed |
| ISS-009 | 2026-08-08 | Access token is held only in memory, so a full page reload after sign-in (any hard `page.goto`) lost the session; dashboards and booking flows would land back on `/login`. | High | High | Backend | Confirmed refresh-cookie session restore works (probe: `/auth/refresh` 200 → `/auth/me` 200 after reload). E2E `login()` helper now waits for the login POST so the HttpOnly cookie is committed before any navigation. | Closed |
| ISS-010 | 2026-08-08 | Dashboard pages crashed client-side with "useToast must be used within a ToastProvider" because `ToastProvider` was never mounted in the root. | Critical | High | Frontend | Wrapped the app in `<ToastProvider>` in `main.tsx` (import from `./components/ui/toast`, not `./components/ui` — a file/dir name clash resolves to the legacy file). | Closed |
| ISS-011 | 2026-08-08 | Unauthenticated visits to public pages (`/`, `/browse`, `/how-it-works`, `/categories`) bounced to `/login` and axe E2E scans returned `label` violations on the login form instead of the intended page. | High | High | Frontend | Interceptor now redirects to `/login` only on `/app*` paths (DEC-023). All 23 E2E tests pass; axe critical-scan clean. | Closed |
| ISS-012 | 2026-08-08 | Uploaded avatar/portfolio media URLs rendered as broken links from the web origin because they were stored relative (`/media/...`) while the API serves them under `VITE_API_BASE_URL`. | Medium | Medium | Frontend | Added `apps/web/src/lib/media.ts` (`resolveMediaUrl`) applied on the artisan profile portfolio; absolute seeded URLs pass through. Covered by `media.test.ts` (DEC-026). | Closed |
| ISS-013 | 2026-08-08 | CI workflow ran the API integration suite with no database, so `prisma migrate reset`/tests would fail on the first push and block the GitHub-ready deliverable. | Critical | High | DevOps | Added a Postgres 16 service container and an explicit Prisma generate step to `.github/workflows/ci.yml`; verified equivalent flow locally (DEC-024). | Closed |
| ISS-014 | 2026-08-08 | First full E2E run of the booking suite timed out at the login step (`input[type="email"]` never appeared within 60 s) while 22/23 passed; the isolated re-run and a full second run both passed 23/23. | Medium | Medium | QA Lead | Diagnosed as a cold-start/timing flake at `page.goto('/login')` under a fresh parallel run, not a product defect; no code change needed. Noted for consideration in `docs/13-test-strategy.md` flake handling. | Closed |

---

*End of Issue and Decision Log*
