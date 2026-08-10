# ArtisanConnect — Risk Register

| Field | Value |
|---|---|
| **Project Name** | ArtisanConnect |
| **Document Title** | Risk Register |
| **Document ID** | AC-DOC-021 |
| **Version** | 0.2 |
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
| 0.2 | 2026-08-08 | Technical Lead | Added RSK-007 (cross-site cookie), RSK-008 (ephemeral storage), RSK-009 (CI no-DB, closed); refreshed RSK-004/005/006 mitigations for Prompt 12 |

---

## Approval

| Role | Name | Signature | Date |
|---|---|---|---|
| Prepared By | Technical Lead | — | — |
| Reviewed By | — | — | — |
| Approved By | — | — | — |

---

## 1. Purpose

This document identifies, assesses, and tracks risks that could impact the successful delivery of the ArtisanConnect project. Risks are evaluated based on their Probability and Impact to determine their overall Risk Rating, and mitigation strategies are outlined for each.

## 2. Risk Assessment Matrix

**Probability:**
- High (3)
- Medium (2)
- Low (1)

**Impact:**
- High (3)
- Medium (2)
- Low (1)

**Risk Rating = Probability × Impact:**
- 1-2: Low Risk (Monitor)
- 3-4: Medium Risk (Mitigate)
- 6-9: High Risk (Immediate Action)

---

## 3. Risk Log

| ID | Description | Category | Prob. | Impact | Rating | Mitigation Strategy | Owner | Status |
|---|---|---|---|---|---|---|---|---|
| ID | Description | Category | Prob. | Impact | Rating | Mitigation Strategy | Owner | Status |
|---|---|---|---|---|---|---|---|---|
| RSK-001 | Free tier limitations on Render (cold starts, memory limits) cause demo performance issues. | Infrastructure | High | Medium | 6 (High) | Document expected slow startup times for evaluators. Optimize backend payload sizes and memory usage. | DevOps Engineer | Open |
| RSK-002 | Free tier limitations on Neon Postgres cause database connection exhaustion. | Infrastructure | Medium | High | 6 (High) | Use Prisma connection pooling. Monitor active connections during development. | Database Engineer | Open |
| RSK-003 | Scope creep pushes delivery past 3MTT submission deadline. | Project Management | Medium | High | 6 (High) | Strictly enforce "First Release" scope. Document enhancements as future features only. | Technical Lead | Open |
| RSK-004 | Email delivery via Resend fails due to unverified sender domain restrictions on free tier. | Integration | High | Medium | 6 (High) | Use `EMAIL_ADAPTER=local` (log) or Mailpit/SMTP for local demos; keep Resend behind `EMAIL_ADAPTER=smtp` and document provider setup. | Technical Lead | Open |
| RSK-005 | Security vulnerability in handling user uploads (e.g., malicious file upload). | Security | Low | High | 3 (Med) | Magic-byte validation, size caps, and local storage outside the web root implemented; Cloudinary remains a deferred adapter. | Security Engineer | Open |
| RSK-006 | Insufficient test coverage leads to regressions during late-stage development. | Quality | Medium | Medium | 4 (Med) | Enforce test-driven development for critical paths (Auth, Booking); CI now runs the API suite against a Postgres service container. | QA Lead | Open |
| RSK-007 | Cross-site cookie (Vercel `.vercel.app` ≠ Render `.onrender.com`) silently breaks the refresh/session flow for demo evaluators. | Security | Medium | High | 6 (High) | Blueprint ships `COOKIE_SAME_SITE=none` + `COOKIE_SECURE=true`; swap to SameSite=Lax/Strict once both services share an apex domain. Documented in §3.4. | DevOps Engineer | Open |
| RSK-008 | Storage is the local filesystem adapter: free-tier Render disk is ephemeral (uploads lost on restart). | Infrastructure | High | Medium | 6 (High) | Document ephemeral storage; seed data does not depend on uploads. Cloudinary adapter is the forward path. | DevOps Engineer | Open |
| RSK-009 | CI previously ran the API test suite with no database, which would block every PR merge. | Quality | High | High | 9 (High) | `.github/workflows/ci.yml` now provisions a Postgres 16 service container and runs `prisma migrate deploy`/seed via the test setup; verified locally. | DevOps Engineer | Closed |

---

*End of Risk Register*
