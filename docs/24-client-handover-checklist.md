# ArtisanConnect — Client Handover & Credentials Transfer Checklist

| Field | Value |
|---|---|
| **Project Name** | ArtisanConnect |
| **Document Title** | Client Handover Checklist |
| **Document ID** | AC-DOC-024 |
| **Version** | 0.1 |
| **Status** | Draft |
| **Prepared By** | Technical Lead |
| **Reviewed By** | — |
| **Approved By** | — |
| **Date Created** | 2026-08-08 |
| **Confidentiality** | Internal |

---

## Revision History

| Version | Date | Author | Description |
|---|---|---|---|
| 0.1 | 2026-08-08 | Technical Lead | Client handover, credentials-transfer checklist and known-limitations register (Prompt 14) |

---

## 0. Purpose

This document wraps the system for a client or a future maintainer. It
contains the **handover checklist**, the **credentials-transfer checklist**
(never transmit secrets in plaintext), and the **known-limitations register**.
Companion manuals: `docs/15-operations-and-maintenance.md` (ops),
`docs/16-user-manual.md` (customer), `docs/17-administrator-manual.md`
(admin), `docs/18-developer-guide.md` (developer), `docs/19-installation-guide.md`
(installation), `docs/34-artisan-user-manual.md` (artisan).

---

## 1. Handover checklist

Execute in order; tick only once verified. Anything unverified stays
outstanding and is reported to the client.

### 1.1 Code and repository

- [ ] Source committed in a Git repository (init + push is pending maintainer
      authorisation — see `docs/33-public-repository-checklist.md`).
- [ ] `README.md` and the full `docs/` set transferred (they ship with the repo).
- [ ] Tag `v1.0.0` applied after the final release.

### 1.2 Environments

- [ ] `.env.example` files shipped; placeholders only — no real secrets.
- [ ] Production environment fully provisioned (Vercel/Render/Neon) with the
      secret values configured in the platforms' secret managers (not in the
      repo).
- [ ] The live URL works from a clean browser (no localhost dependency).

### 1.3 Data and verification

- [ ] Demo data seeded on the target DB.
- [ ] Demo accounts created/rotated with the handover password (see §2.5).
- [ ] A DB backup (production) taken.
- [ ] All automated suites pass at the time of handover (see `docs/13`).

### 1.4 Documentation inventory handed over

- [ ] This handover document.
- [ ] `docs/15-operations-and-maintenance.md` (ops) — operator must confirm they can start/stop/deploy.
- [ ] `docs/16-user-manual.md`, `docs/17-administrator-manual.md`, `docs/34-artisan-user-manual.md` (customer/admin/artisan manuals).
- [ ] `docs/18-developer-guide.md` (developer) and `docs/19-installation-guide.md` (install).
- [ ] `docs/14-deployment-and-infrastructure.md` (deployment) — live links and providers filled in.

---

## 2. Credentials-transfer checklist

**Golden rule:** never put passwords, tokens, private keys or `.env` in chat,
email, commits, or screen-recording captions. Transfer with a password manager
(or share a link to the platform secret managers).

| Item | Has value | Stored where | Transfer method |
|---|---|---|---|
| Vercel account access | yes | account holder | team invite (email) |
| Render account access | yes | account holder | team invite |
| Neon account + `DATABASE_URL` | yes | Neon secret store | editor invite to the project |
| `JWT_SECRET` / `REFRESH_SECRET` | yes | prod platform secret managers | regenerate with `openssl rand -hex 32`; never paste in chat |
| `SMTP_PASS` / `EMAIL_FROM` | only if configured | settings | secret manager |
| `STORAGE_*` / media | yes | platform | documentation only |
| Admin demo account | rotated | `docs/17` | via the handover password file |
| Contact details of the maintainer | yes | Mustapha Ibrahim (`docs/31` §5) | in the report |

- [ ] All demo passwords updated to a value that is not the seed default before
      shipping publicly.
- [ ] No `.env` file is committed to the repository at handover.

### 2.5 Demo account rotation (example)

Since seed uses `Password123!`, at handover either remove the seed data or
rotate every demo account to a fresh random password with password reset.
Document the rotation in the ops register.

---

## 3. Known-limitations register (Prompt 14)

The following are intentional and **not** owed under the current scope:

| # | Limitation | Implication | Reference |
|---|---|---|---|
| KL-001 | No online payments / escrow | Discovery→booking is the scope; money matters off-platform. | DEC-002 |
| KL-002 | Email is dev-grade (Mailpit/SMTP) | Real delivery needs Resend/production SMTP. | DEC-005, RSK-004 |
| KL-003 | Uploads local-adapter, ephemeral on free Render | Media lost on redeploy; Cloudinary forward path. | RSK-008 |
| KL-004 | No production alerting/monitoring stack | Ops must poll health; SEV-1 detection is manual. | `docs/15` §6 |
| KL-005 | Free-tier cold starts; no SLA | Slow first request on idle services. | — |
| KL-006 | No physical-device testing (iOS/Android hardware) | PWA verified on desktop web anyway; see `docs/13-test-strategy.md`. | `docs/13` |
| KL-007 | No screenshots embedded yet | Manuals label pending screenshots; add after deploy. | Prompt 16 |
| KL-008 | Single *primary role* per account | A user wanting both customer & artisan needs two accounts. | ISS-001 |

---

## 4. Sign-off

| Role | Name | Signature | Date |
|---|---|---|---|
| Handover prepared by | Mustapha Ibrahim | — | — |
| Client acceptance | | | — |

---

*End of Client Handover Checklist*