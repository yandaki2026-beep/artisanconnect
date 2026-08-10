# ArtisanConnect — Operations, Maintenance, Backup, Restore & Incident Response

| Field | Value |
|---|---|
| **Project Name** | ArtisanConnect |
| **Document Title** | Operations and Maintenance |
| **Document ID** | AC-DOC-015 |
| **Version** | 0.1 |
| **Status** | Draft |
| **Prepared By** | DevOps Engineer |
| **Reviewed By** | — |
| **Approved By** | — |
| **Date Created** | 2026-08-08 |
| **Confidentiality** | Internal |

---

## Revision History

| Version | Date | Author | Description |
|---|---|---|---|
| 0.1 | 2026-08-08 | DevOps Engineer | Operations, maintenance, backup/restore, incident response and troubleshooting (Prompt 14) |

---

## 1. Scope and audience

**Audience:** DevOps / operations engineers and future maintainers of the
ArtisanConnect platform. Companion documents:

- Architecture, environments and deployment blueprints:
  `docs/14-deployment-and-infrastructure.md`
- Schema and data dictionary: `docs/09-database-design.md`
- Security design: `docs/12-security-design.md`
- Incident and decision log: `docs/22-issue-and-decision-log.md`

This document assumes the stack: web (`apps/web` Vite/React PWA) + API
(`apps/api` Express/Prisma) + PostgreSQL, running locally via docker-compose
and publicly on Vercel (web) / Render (API) / Neon (DB).

---

## 2. How the system is structured

```
web (Vite PWA)  --HTTPS-->  api (Express/Prisma)  --TCP-->  PostgreSQL
        \                        |                          \
         \-- SW cached app shell-|--> /api/v1/*  (never cached by SW)
                                +-- local media storage (uploads)
```

- The service worker caches the app shell and static assets but **never** caches
  `/api/**` traffic or requests carrying `Authorization` headers.
- Media: avatar/portfolio uploads go to a storage the **local** adapter writes
  to a local directory; served through a controlled media route.

---

## 3. Runbooks

### 3.1 Local development start

```
docker compose up -d            # Postgres + Mailpit (loopback-only)
pnpm install
pnpm --filter api run db:generate
pnpm --filter api run db:deploy
pnpm --filter api run db:seed
pnpm dev                         # API :4000, web :5173
```

Health: `curl localhost:4000/api/v1/health` and `/api/v1/ready`.

### 3.2 Production deployment (Vercel + Render + Neon)

Full guide in `docs/14-deployment-and-infrastructure.md` §3–9. Highlights:

- Set real secrets: `JWT_SECRET`, `REFRESH_SECRET` (≥32 chars, random), and a
  production `DATABASE_URL` (Neon). Set `COOKIE_SECURE=true` and
  `COOKIE_SAME_SITE=none` when web and API are cross-site.
- Run the migration: `pnpm --filter api run db:deploy` (the `render.yaml`
  migrate job does this).
- Health check path: `/api/v1/health`.

---

## 4. Database operations

### 4.1 Migrations

- Migrations are the single source of schema truth (`apps/api/prisma/migrations`).
- **Apply** committed migrations: `pnpm --filter api run db:deploy`.
- **Create** a new migration during development: `pnpm --filter api run db:migrate`.
  Never use `prisma db push` in production.
- Migration files must be reviewed (they alter live data).

### 4.2 Seeding

- `pnpm --filter api run db:seed` (via `prisma/seed.ts`) inserts demo locations,
  categories, skills, users, bookings, reviews and notifications.
- Demo users all use password `Password123!` — **rotate or remove these before
  production use**.

### 4.3 Backup

PostgreSQL backup (basic logical dump):

```bash
# From the container (local):
docker compose exec db pg_dump -U postgres artisan_connect > backup_$(date +%F).sql
# Restore:
cat backup.sql | docker compose exec -T db psql -U postgres -d artisan_connect
```

For Neon, use their built-in backups/snapshots (see Neon docs). Take a
snapshot **before** every risky migration and retain backups for at least 7
days (e.g. the last 7 daily dumps).

### 4.4 Restore verification

- Restore into a **throwaway** database first and confirm row counts.
- Verify a restored DB with `pnpm --filter api run test:smoke:db` (migrate
  deploy + seed + count assertions) after setting `DATABASE_URL` to the
  restored database.

---

## 5. Backup, retention and restore (production)

| Asset | Where | Backup strategy |
|---|---|---|
| PostgreSQL data | Neon (prod) / local docker (dev) | Neon managed backups + periodic `pg_dump` (local) |
| Uploaded media | local `storage/` (dev) / ephemeral (Render free) | **Not backed up automatically** on free tier; Cloudinary adapter is the forward path (RSK-008). In DR, uploads may need re-provisioning. |
| `.env` | dev files, gitignored | Store production secrets in the platform's secret manager (Render/Vercel/Neon) |
| Source | Git | Git history (plus tag `v1.0.0`) |

**Retention policy (dev):** keep at least the last 7 daily backups locally.

---

## 6. Monitoring and health checks

- **Health** endpoint: `GET /api/v1/health` (liveness).
- **Readiness**: `GET /api/v1/ready` (DB connectivity is checked).
- Check in CI/CD: the GitHub Actions workflow runs tests against a Postgres
  service container on every PR.
- There is **no** production metrics/alerting stack in this release (see
  Known limitations). Operator should poll the health endpoints periodically,
  especially after deploys.

---

## 7. Incident response

Severity guide:

| Severity | Examples | Response |
|---|---|---|
| **SEV-1** | API down, data loss, security breach | Immediate: stop the world, engage maintainers, assess blast radius, then heal (restore, redeploy) and post-mortem. |
| **SEV-2** | Search/booking intermittent, high latency | Investigate within hours; check logs (correlated by `x-request-id`), health endpoints, DB load. |
| **SEV-3** | cosmetic/varnish issue | Normal queue; fix in next patch. |

Incident procedure:

1. **Detect** — health check fails, users report, or monitor fires.
2. **Assess** — get `x-request-id` from the affected request, current status
   `GET /api/v1/health`, `GET /api/v1/ready`, check logs.
3. **Contain** — if an unknown surface is exposed, remove/rotate secrets first;
   if DB is corrupt, restore from backup.
4. **Remediate** — apply the rollback (previous `v1.x.x` tag) or redeploy.
5. **Learn** — add an issue in `docs/22-issue-and-decision-log.md`.

### Rollback

- API: redeploy the previous Render deploy or the previous image.
- Schema: data migrations are forward-only; to truly roll back a destructive
  migration, restore the Postgres backup taken before it.
- Frontend: Vercel instant rollback to a previous deployment is supported.

---

## 8. Common troubleshooting

| Symptom | Likely cause / action |
|---|---|
| API won't boot in production | `NODE_ENV=production` with placeholder token secrets — set real `JWT_SECRET`/`REFRESH_SECRET`; missing `DATABASE_URL`. |
| Health OK but /ready fails | DB unreachable or migrations not applied; run `db:deploy` and check the DB reachability + auth. |
| Login fails across origins | Cross-site cookie settings: set `COOKIE_SAME_SITE=none` + `COOKIE_SECURE=true` (see `docs/14` §5). |
| Broken images in UI | Relative `/media/...` resolved against `VITE_API_BASE_URL`; verify the API URL is correct and the file exists in storage (re-uploads on ephemeral disks). |
| CI failing on API tests | Check the Postgres service container health in the workflow; `TEST_DATABASE_URL` must point at the service name `postgres:5432`. |
| Rate limiting (429) in production | Legit load? See NFR; check the `apiLimiter` config; test-mode relaxation must not be enabled in production. |
| `413 PAYLOAD_TOO_LARGE` | Request body exceeded 256 kb cap — client error, not an outage. |

---

## 9. Maintenance windows and change management

- Use the GitHub PR → CI (lint/typecheck/build/tests) → review flow for every
  change; deploy through CI/pipeline, not manual.
- Tag releases (`git tag v1.0.0`) and record release notes
  (`docs/20-release-notes.md` is reserved for this).
- Prefer **migrations + backward-compatible** changes; tests must pass before
  merging.
- On the free tiers / demos, prefer deploying out of the normal hours to
  minimise impact. Always snapshot the DB before a schema change.

---

## 10. Known limitations relevant to operations

See also `docs/24-client-handover-checklist.md` (limitations register) and
`docs/21-risk-register.md`:

- Uploads on Render free tier use ephemeral storage; media can be lost on
  redeploy (RSK-008).
- No payment integration (payments out of scope).
- Only dev-grade email (Mailpit/SMTP); Resend is the forward path.
- No dedicated production alerting/monitoring stack.
- Free-tier cold starts; not an SLA.

---

*End of Operations and Maintenance*