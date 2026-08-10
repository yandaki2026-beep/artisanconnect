# ArtisanConnect Agent Instructions

## Project

ArtisanConnect is an SD-06 Artisan Finder and Booking Platform being built as a 3MTT Nigeria capstone project.

The application must ultimately provide:

- A publicly accessible live website
- A mobile-ready **Progressive Web App (PWA)** — **mandatory, fixed requirement (Prompt 0)**. Never remove, downgrade or skip PWA requirements (manifest, service worker, installability, offline resilience).
- Artisan profiles
- Server-side artisan search and filtering
- Booking lifecycle management
- Reviews and ratings
- Customer, artisan and administrator dashboards
- Professional documentation
- A GitHub-ready repository
- A 2–3 minute demonstration-video package

## Current status

Prompts 1–10 have already been completed and verified:

1. Discovery, requirements and documentation foundation
2. Architecture and monorepo setup
3. Database design, Prisma migrations and demonstration seed data
4. Authentication and Authorization
5. Dashboards, notifications and API hardening
6. Artisan profile onboarding, uploads and verification
7. Server-side search, filtering and discovery
8. Booking lifecycle management
9. Reviews, ratings and administration
10. (Completed — the most recent stage)

Do not restart or recreate these stages. Treat all completed work (including the PWA scaffold under `apps/web/public/` and `apps/web/src/lib/pwa.ts`) as valid and keep it intact.

The exact scope of the next stage is to be confirmed with the maintainer before any new implementation begins.

## Approved stack

### Monorepo

- PNPM workspaces

### Frontend

- React
- TypeScript
- Vite
- Tailwind CSS
- React Router
- TanStack Query
- Axios
- React Hook Form
- Zod
- Vitest
- React Testing Library
- Playwright

### Backend

- Node.js
- Express
- TypeScript
- Prisma ORM
- PostgreSQL
- Zod
- JWT access tokens
- Rotating refresh tokens
- Argon2 or bcrypt
- Vitest or Jest
- Supertest

### Local development

- PostgreSQL through Docker Compose
- Local filesystem image-storage adapter
- Mailpit or a safe development email adapter

### Future public demonstration deployment

- Vercel frontend
- Render backend
- Neon PostgreSQL
- Cloudinary image storage
- Resend email
- GitHub Actions

## User roles

- CUSTOMER
- ARTISAN
- ADMIN

Authorization must always be enforced in the backend.

## Booking lifecycle

Statuses:

- PENDING
- ACCEPTED
- REJECTED
- CANCELLED
- IN_PROGRESS
- COMPLETED
- DISPUTED

Allowed transitions:

- PENDING → ACCEPTED
- PENDING → REJECTED
- PENDING → CANCELLED
- ACCEPTED → IN_PROGRESS
- ACCEPTED → CANCELLED
- IN_PROGRESS → COMPLETED
- IN_PROGRESS → DISPUTED
- COMPLETED → DISPUTED

Do not permit unrestricted status updates.

## Development rules

1. Inspect existing code before making changes.
2. Preserve valid existing work.
3. Preserve unrelated changes.
4. Do not rebuild the project from scratch.
5. Use strict TypeScript.
6. Avoid `any` unless genuinely justified.
7. Keep controllers thin.
8. Put business rules in services.
9. Validate all external inputs.
10. Enforce role and ownership rules in the backend.
11. Use transactions for multi-step operations.
12. Add tests for business-critical behaviour.
13. Do not commit secrets.
14. Do not claim tests passed unless they were run.
15. Do not claim deployment succeeded unless it was verified.
16. Keep documentation consistent with actual implementation.
17. Update the requirements traceability matrix, decision log and risk register when relevant.
18. Stop after the requested prompt and provide a factual completion report.

## Documentation source of truth

Read the existing files under `/docs`, especially:

- `03-software-requirements-specification.md`
- `04-functional-requirements.md`
- `06-business-rules-catalogue.md`
- `08-system-architecture.md`
- `09-database-design.md`
- `10-api-specification.md`
- `12-security-design.md`
- `13-test-strategy.md`
- `22-issue-and-decision-log.md`
- `23-requirements-traceability-matrix.md`

Do not mark planned features as implemented.

## Required completion report

At the end of each stage report:

- Work completed
- Files created
- Files modified
- Database changes
- API changes
- UI changes
- Security controls added
- Tests added
- Commands run
- Test results
- Build results
- Documentation updated
- Risks
- Known limitations
- Outstanding work
- Recommended next prompt

Do not continue automatically.