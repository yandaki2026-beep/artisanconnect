# ArtisanConnect — Deployment and Infrastructure

| Field | Value |
|---|---|
| **Project Name** | ArtisanConnect |
| **Document Title** | Deployment and Infrastructure |
| **Document ID** | AC-DOC-014 |
| **Version** | 0.3 |
| **Status** | Draft |
| **Prepared By** | DevOps Engineer |

---

## 1. Production Architecture (Free Tier — demonstration only)

The live site is a **demonstration** built entirely on free tiers. It is not a
guaranteed-uptime production service: instances may cold-start or spin down.

| Layer | Host | Notes |
|---|---|---|
| Frontend (SPA + PWA) | **Vercel** (`apps/web`) | Static site/CDN, auto HTTPS |
| Backend API | **Render Web Service** (`apps/api`) | Free plan spins down after ~15 min idle; first request after idle is a ~30–60 s cold start |
| Database | **Neon Serverless Postgres** | Auto-scaled, connection string injected as `DATABASE_URL` |
| Uploads | local disk adapter (default) | Cloudinary behind `StorageAdapter` interface, not yet wired |
| Email | local/log adapter or SMTP | Resend can be added later behind `EMAIL_ADAPTER=smtp` |

### 1.1 Repository-level config added in this prompt

- `apps/web/vercel.json` — Vite framework, SPA fallback rewrite (so `/app/...`
  deep links reload correctly), and no-cache for `/sw.js`.
- `render.yaml` — Render Blueprint: a **web** service (build + `node dist`) and
  a **job** that runs `prisma migrate deploy` so the schema exists before the
  API boots. Secrets are `sync: false` (set in the dashboard, never committed).
- `.github/workflows/ci.yml` — lint, typecheck, build, and both test suites
  against a PostgreSQL 16 service container (the API integration suite needs a
  real database; this was the pre-existing blocker).

## 2. Local demonstration runbook (one laptop)

> Requirements: Node 20 LTS, pnpm 9, Docker Desktop (or a native PostgreSQL 16
> + Mailpit on ports 5432/1025).

### 2.1 Start infrastructure and apps

```bash
# 1. Start the local Postgres + Mailpit (loopback-only by design)
docker compose up -d
#    db  -> 127.0.0.1:5432 (never exposed to the LAN)
#    mailpit UI -> http://localhost:8025   SMTP -> localhost:1025

# 2. Install dependencies (repo root)
pnpm install

# 3. Schema + seed (API workspace)
pnpm --filter api run db:generate
pnpm --filter api run db:deploy     # applies apps/api/prisma/migrations
pnpm --filter api run db:seed       # demo data (16 users + bookings/reviews)

# 4. Run both apps
pnpm dev                            # API :4000, web :5173 (Vite HMR)
```

Health checks:

```bash
curl http://localhost:4000/api/v1/health   # {"status":"ok", ...}
curl http://localhost:4000/api/v1/ready      # {"status":"ready","database":"connected"}
```

### 2.2 Demo accounts (all password `Password123!`)

| Role | Email |
|---|---|
| Admin | `admin@artisanconnect.test` |
| Customer | `customer1@artisanconnect.test` … `customer5@artisanconnect.test` |
| Artisan | `artisan1@artisanconnect.test` … `artisan10@artisanconnect.test` |

### 2.3 Seed / reset

```bash
pnpm --filter api run db:seed        # re-seed (idempotent clear+insert)
# Full reset of the dev database from pristine migrations + seed:
pnpm exec prisma migrate reset --force   # run inside apps/api or with DATABASE_URL set
```

The database is created by `docker compose up`; no extra provisioning needed.

### 2.4 Local-network access (show on a phone/second laptop)

The API and web currently bind all interfaces (`app.listen(env.PORT)` /
Vite default), so on the demo laptop the other device can browse to:

```
http://<LAPTOP-LAN-IP>:5173
```

- Find the IP: `ipconfig` (Windows, adapter "IPv4 Address").
- **Windows Firewall**: you must allow inbound TCP 5173 (and 4000 for API
  calls from that device). Run PowerShell as Administrator:

  ```powershell
  New-NetFirewallRule -DisplayName "ArtisanConnect Web" -Direction Inbound -Protocol TCP -LocalPort 5173 -Action Allow
  New-NetFirewallRule -DisplayName "ArtisanConnect API" -Direction Inbound -Protocol TCP -LocalPort 4000 -Action Allow
  ```

  Vite may need `vite --host` (or set `server.host: '0.0.0.0'`) to accept LAN
  connections — see `apps/web/vite.config.ts`.
- **Never expose Postgres to the LAN**: already handled — `docker-compose.yml`
  binds port 5432 to `127.0.0.1` only.
- If the phone shows a blank page, open the device's browser console; the most
  common cause is **HTTP on a modern phone** — see §2.5.

### 2.5 HTTPS limitations & the exact tested client

- Development runs on **plain HTTP** (`http://localhost:5173`). Cookies are
  therefore `SameSite=Lax/Strict` with `COOKIE_SECURE=false` — fine demo.
- On a physical phone the page must be reachable over the web or a trusted
  local HTTP setup; service worker registration often requires HTTPS (or
  `localhost`). For the **exact tested presentation** we run the PWA in the
  **desktop Chrome** session of the demo laptop against `http://localhost:5173`
  (same-origin HTTP is exempt from the service-worker HTTPS rule), or a
  deployed HTTPS URL (see §6).
- Offline resilience for the demo: DevTools → Application → Service Workers →
  "Offline", then reload — the app-shell offline page appears.

### 2.6 No-internet preflight checklist

Before the live demo (in case the venue has no internet):

1. Start Docker (`docker compose up -d`) — local images only, no pulls needed
   after the first `docker pull`.
2. `pnpm dev` — Vite dev server must already have its dependencies installed
   (`pnpm install` offline via the pnpm store).
3. Health checks return 200 (`/health`, `/ready`).
4. `curl http://localhost:5173/` returns HTML (dev server).
5. Login as `customer1@…` and open `/browse`, an artisan profile, and the
   customer dashboard — all data is served from the local Postgres.
6. Try PWA install + offline fallback in DevTools.

Internet is **not** required at runtime if the app and DB are running locally;
the only network dependency is the API ↔ web loopback (same machine).

## 3. Public demonstration deployment (Vercel + Render + Neon)

> Deployment steps require credentials/authorization. Until they those are
> available, treat this section as the verified guide and the live link as a
> placeholder (see §9).

### 3.1 Neon

1. Create a Neon project (free tier). Copy the pooled connection string.
2. Store it as the Render **Secret** `DATABASE_URL` (never in git).

### 3.2 Render (API)

1. Dashboard → New → Blueprint. Point at the repo and pick `render.yaml`.
2. Secrets to set per environment (sync:false in `render.yaml`):
   `DATABASE_URL`, `JWT_SECRET`, `REFRESH_SECRET`,
   `STORAGE_PUBLIC_BASE_URL` (the API's own public base, if media must be
   absolute), `SMTP_*` if email via SMTP is used.
3. The blueprint builds from repo root: `pnpm install … db:generate … build`,
   starts `node dist/index.js`, and wires `/api/v1/health` as the health check.
   The `migrate` job runs `prisma migrate deploy` so schema is ready.
4. HTTPS: Render terminates TLS on `https://<your-app>.onrender.com`. The API
   never needs its own TLS; cookies are `Secure`.

### 3.3 Vercel (web)

1. Import the repo. Framework = Vite, Build command = `pnpm --filter @artisan-connect/web run build`, Output directory = `apps/web/dist`.
2. Env var: `VITE_API_BASE_URL=https://<your-api>.onrender.com/api/v1`.
3. `apps/web/vercel.json` handles SPA fallback + sw no-cache.

### 3.4 CORS / cookie matrix (must match deployment)

| Layout | Cookie works? | Required settings |
|---|---|---|
| Frontend & API same apex domain (e.g. `example.com`, `api.example.com`) | `SameSite=Lax` or `Strict` | preferred |
| Frontend (Vercel `*.vercel.app`) ≠ API (Render `*.onrender.com`) | **cross-site** | `COOKIE_SAME_SITE=none` + `COOKIE_SECURE=true` |

The blueprint ships `none`/true since the demo uses distinct free domains. If
you migrate to a shared apex, tighten SameSite.

### 3.5 Migrations & rollback

- **Migrations**: the `migrate` job auto-deploys on push (
  `prisma migrate deploy` is idempotent). Never `prisma push` on the live DB.
- **Rollback**: each migration is a committed file in `apps/api/prisma/migrations`.
  To revert, add a **new** migration that reverses the schema (never edit a
  deployed file). A Neon branch can also be cloned for a point-in-time
  recovery. API rollback: Render "Deploy" → previous deploy; web: Vercel →
  promote a previous deployment.

## 4. CI/CD

`.github/workflows/ci.yml` (Push/PR to `main`):

- Postgres 16 service (`artisan_connect_test`) so API integration tests run.
- Generate Prisma client → lint → typecheck → build → `pnpm test`.
- on-server deploy via Vercel (web) + Render (API) automations linked to the
  GitHub repo.

## 5. Environment matrix

See `apps/api/.env.example` and `apps/web/.env.example` for defaults; a
production overlay (values below are illustrative — **secrets never committed**):

| Variable | Local | Render/Neon |
|---|---|---|
| `DATABASE_URL` | local Postgres (artisan_connect / test) | Neon pooled URL (secret) |
| `NODE_ENV` | `development` | `production` |
| `PORT` | `4000` | `10000` (Render) |
| `CORS_ORIGIN` | `http://localhost:5173` | `https://…vercel.app` |
| `FRONTEND_URL` | `http://localhost:5173` | `https://….vercel.app` |
| `JWT_SECRET` | dev placeholder | 32+ random chars (secret) |
| `REFRESH_SECRET` | dev placeholder | 32+ random chars (secret) |
| `JWT_EXPIRES_IN` | `15m` | `15m` |
| `REFRESH_TOKEN_TTL_DAYS` | `7` | `7` |
| `COOKIE_NAME` | `ac_refresh` | `ac_refresh` |
| `COOKIE_SECURE` | `false` | `true` |
| `COOKIE_SAME_SITE` | `strict` | `none` (or `lax` when shared domain) |
| `EMAIL_ADAPTER` | `local` | `smtp` (Resend) or `local` (log) fallback |
| `STORAGE_ADAPTER` | `local` | `local` (ephemeral) or eager Cloudinary later |
| `STORAGE_PUBLIC_BASE_URL` | (empty) | API public URL if used |
| `VITE_API_BASE_URL` (web) | `http://localhost:4000/api/v1` | `https://…onrender.com/api/v1` |

## 6. Health checks

- `GET /api/v1/health` → `200 { status:'ok' }` — liveness, no DB touch.
- `GET /api/v1/ready` → `200 { status:'ready', database:'connected' }` or
  `503` — readiness incl. DB connectivity (`SELECT 1`).
- Render probes `/api/v1/health` on deploys; both are rate-limit relaxed.

## 7. Troubleshooting

- **Blank page on LAN phone**: HTTP + SW restrictions; use the tested Chrome
  desktop path (§2.5) or the deployed HTTPS URL.
- **CORS errors** in console: the API `CORS_ORIGIN` must match the frontend
  origin exactly. The frontend must talk to the API over the base that matches
  `CORS_ORIGIN`.
- **Cookies not attached / 401 on refresh**: `SameSite` blocked — see §3.4.
- **API cold start**: first request after idle is slow; refresh once.
- **Uploads show broken images**: storage is a relative `/media/…` path; the
  web client now prefixes `VITE_API_BASE_URL` via `src/lib/media.ts` (fixed in
  this prompt). Ensure `VITE_API_BASE_URL` is set on Vercel.
- **Migration apply failed on Render**: run the `migrate` job manually /
  inspect `DATABASE_URL` (Neon creds must match the selected branch).

## 8. Rollback notes

1. Database → new migration reverting schema change (never edit deployed
   migration files), or Neon branch restore.
2. API → Render previous deploy.
3. Web → Vercel previous deployment.
4. Kill any risky feature behind a config flag so a deploy is O(1) to revert.

## 9. Live link placeholder

- 🔴 **Frontend (live)** : `[pwa-artisan-connect-vs.vercel.app]` — awaiting
  credentials to remove the placeholder (`<YOUR-WEB-URL>`).
- 🔴 **API (live)** — `[artisan-connect-api.onrender.com]` (placeholder).

Update the README "Live demo" section with the real URLs once deployed.

---

*End of Deployment and Infrastructure*