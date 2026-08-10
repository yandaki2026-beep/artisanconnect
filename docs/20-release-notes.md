# ArtisanConnect — Release Notes

| Field | Value |
|---|---|
| **Project Name** | ArtisanConnect |
| **Document Title** | Release Notes |
| **Document ID** | AC-DOC-020 |
| **Version** | 0.1 |
| **Status** | Draft |
| **Prepared By** | Technical Lead |
| **Date Created** | 2026-08-08 |
| **Confidentiality** | Internal |

---

## Revision History

| Version | Date | Author | Description |
|---|---|---|---|
| 0.1 | 2026-08-08 | Technical Lead | Initial release notes (Prompt 14) |

---

## 1. Purpose

Records user-facing changes for each release. Actual tagged releases will be
appended here as they are published (`git tag` + GitHub Release). No public
release has been published yet; this document is the template with the
pre-release state.

---

## 2. Pre-release status

**Current state:** development milestone (Prompts 1–14). Not yet deployed
publicly; live-build and repository links are placeholders.

### New in this milestone (Prompts 12–14)

- Deployment readiness: `vercel.json`, `render.yaml`, CI Postgres service,
  deployment runbook (`docs/14`).
- Media URL resolution fix for cross-origin image rendering.
- Professional manuals: customer (`docs/16`), artisan (`docs/34`),
  administrator (`docs/17`), developer + API reference (`docs/18`),
  installation (`docs/19`), operations/backup/incident (`docs/15`),
  handover & credentials (`docs/24`).
- 3MTT submission package: theme statement, demo script (`docs/30`),
  submission content (`docs/31`), final-submission checklist (`docs/32`).

### Earlier milestones (Prompts 4–11)

- Auth (JWT + rotating refresh tokens, Argon2id), dashboards, notifications,
  API hardening.
- Artisan onboarding, uploads, verification.
- Server-side search/discovery.
- Booking lifecycle with audited transitions.
- Reviews, ratings, admin console.

---

## 3. Template for future releases

### v1.0.0 (planned)

**Highlights:**
- Live build (Vercel + Render + Neon) with real secrets.
- Public GitHub repository, tagged `v1.0.0`.
- Demo video published.

**Breaking changes:** none (pre-1.0).

**Migration:** `pnpm --filter api run db:deploy`.

**Notes:** rotate demo credentials before going public.

---

*End of Release Notes*