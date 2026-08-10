# ArtisanConnect — Installation Guide

| Field | Value |
|---|---|
| **Project Name** | ArtisanConnect |
| **Document Title** | Installation Guide |
| **Document ID** | AC-DOC-019 |
| **Version** | 0.4 |
| **Status** | Draft |
| **Prepared By** | Technical Lead |

---

## Revision History

| Version | Date | Author | Description |
|---|---|---|---|
| 0.1 | 2026-08-02 | Technical Lead | Initial draft |
| 0.2 | 2026-08-08 | Technical Lead | Added §4 local demonstration notes (loopback-only binds, LAN firewall, HTTPS caveat) for Prompt 12 |
| 0.3 | 2026-08-08 | Technical Lead | Prompt 14: added `db:generate` prerequisite step, verification of the installation, and a common-problems subsection |
| 0.4 | 2026-08-09 | Technical Lead | Prompt 15 final audit: documented the mandatory **Node v24 on Windows** requirement (the `argon2` prebuilt binary segfaults under Node v20 on this host) and added the matching common-problems row |

---

## 1. Prerequisites
- **Node.js**: **v24 is required on Windows** (see warning below; v20 LTS fails to load the `argon2` prebuilt binary)
- **PNPM**: v9 (`npm install -g pnpm`)
- **Docker**: For running PostgreSQL locally

> **Windows / Node version warning (Prompt 15 audit).** On this development
> host, the `argon2@0.45.1` prebuilt native binding (`argon2.glibc.node`)
> **segfaults under Node v20** (crash code 139) the moment the module is loaded,
> even though it is byte-identical to the pristine published tarball. The same
> code runs cleanly under **Node v24** (`v24.18.0`). Every developer/evaluator on
> Windows must therefore run the project on **Node v24**, not the nvm/Windows
> default of v20. If your shell resolves `node --version` to `v20.x`, put the
> v24 install first on `PATH` (e.g. install Node v24 from
> `https://nodejs.org`/`nodejs.org` and prepend its install directory to `PATH`).
> Symptom when wrong: `pnpm --filter api test` aborts with "Worker exited
> unexpectedly", and the API process crashes at startup; npm/pnpm scripts fail
> with nonzero exit while the source code is untouched.

## 2. Local Setup Steps

1. **Clone the repository** (if not already local).
2. **Install dependencies**:
   ```bash
   pnpm install
   ```
3. **Start Infrastructure**:
   ```bash
   docker compose up -d
   ```
4. **Environment Variables**:
   Copy `.env.example` to `.env` in `apps/api` and `apps/web`.
5. **Generate the Prisma client and create the schema** (a fresh clone needs
   the client before `db:deploy`):
   ```bash
   pnpm db:generate
   ```
6. **Database Setup**:
   Apply the committed migrations, then optionally seed demo data:
   ```bash
   pnpm db:deploy       # applies apps/api/prisma/migrations to the database
   pnpm db:seed         # optional demo data
   ```
   When changing the schema during development, create a migration with `pnpm db:migrate`
   (do not use `prisma db push`).
7. **Start Application**:
   ```bash
   pnpm dev
   ```

## 3. Accessing the Application
- Web App: `http://localhost:5173`
- API Server: `http://localhost:4000`
- Mailpit UI (Local Emails): `http://localhost:8025`

## 4. Local demonstration notes (Prompt 12)

- PostgreSQL and Mailpit are bound to `127.0.0.1` only — never reachable from
  other devices. Only the app ports (4000/5173) are exposed to the LAN.
- To show the demo on a phone/second device: allow inbound TCP 5173/4000 in
  Windows Firewall and browse to `http://<LAPTOP-LAN-IP>:5173`.
- Local dev is plain HTTP; service-worker installability is verified on
  `http://localhost:5173` (localhost exemption) or the deployed HTTPS URL.
- See `docs/14-deployment-and-infrastructure.md` §2 for the full runbook
  (health checks, seed/reset, no-internet preflight).

## 5. Verifying the installation

1. Health endpoints respond `200`:
   ```bash
   curl http://localhost:4000/api/v1/health
   curl http://localhost:4000/api/v1/ready
   ```
2. The web app loads at `http://localhost:5173` and the Browse page returns
   seeded artisans.
3. Mailpit is reachable at `http://localhost:8025` (verification/reset emails).
4. (Optional) DB smoke check: `pnpm --filter api run test:smoke:db`.

## 6. Common problems

| Problem | Fix |
|---|---|
| `pnpm db:deploy` fails (client not generated) | Run `pnpm db:generate` first (step 5). |
| API boots but `/ready` fails | PostgreSQL is not running — `docker compose up -d` and wait for the health check. |
| Port already in use (4000/5173) | Stop the process using it; the API refuses to boot on a busy `PORT`. |
| No emails in Mailpit | `EMAIL_ADAPTER` must be `smtp` with `SMTP_HOST=localhost`, `SMTP_PORT=1025` (see `README.md` "Local email testing"). |
| Port 5432 unreachable | Postgres binds `127.0.0.1` only — run the DB on the same host (loopback), not a remote machine. |
| API crashes / tests die with "Worker exited unexpectedly" | **Wrong Node version** — the `argon2` prebuild segfaults under Node v20 on Windows. Run Node v24 (see §1 warning). |

> For deeper troubleshooting and operations, see
> `docs/15-operations-and-maintenance.md` §8.

---

*End of Installation Guide*
