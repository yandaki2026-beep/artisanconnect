# ArtisanConnect — 3MTT Submission Content

| Field | Value |
|---|---|
| **Project Name** | ArtisanConnect |
| **Project Author** | Mustapha Ibrahim |
| **Document Title** | 3MTT Submission Content |
| **Document ID** | AC-DOC-031 |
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
| 0.2 | 2026-08-08 | Technical Lead | Prompt 13: theme statement, non-technical/technical narratives, labelled submission fields, demo credentials |

---

## Approval

| Role | Name | Signature | Date |
|---|---|---|---|
| Prepared By | Technical Lead | — | — |
| Reviewed By | — | — | — |
| Approved By | — | — | — |

---

## 1. Purpose

This document prepares the exact text and links required for the final 3MTT
program submission portal. It is the authoritative source for the submission
summary, theme statement and access details.

---

## 2. Submission Details

### 2.1 Project Title
**ArtisanConnect: Artisan Finder and Booking Platform**

### 2.2 Project Description *(max ~250 words)*

ArtisanConnect is a digital marketplace that connects Nigerian households and
businesses with trusted, vetted local artisans. The platform lets customers
search, compare and book verified tradespeople — electricians, plumbers,
carpenters, and more — by location, trade, rating and price. Artisans get a
professional public profile with a portfolio, transparent reviews and a full
booking pipeline that turns enquiries into confirmed paid work. A structured,
audited booking lifecycle with guaranteed status transitions, role-based
dashboards for customers, artisans and administrators, and a transparent
review/ratings engine bring trust and accountability to a traditionally
informal sector.
Built on React, Express, PostgreSQL and Prisma, and delivered as an installable
Progressive Web App, ArtisanConnect is designed to give every artisan a
professional digital presence and every customer a safer way to hire locally.

### 2.3 Theme Statement (100–180 words)

> **Primary Theme: Digital Inclusion and Local Economic Empowerment**

ArtisanConnect has the potential to advance digital inclusion and local
economic empowerment by bringing one of Nigeria's largest and least visible
workforces — the artisan sector — into a fair, transparent digital
marketplace. Many skilled craftspeople run their businesses entirely offline,
relying on word of mouth and cash-based payments in uncertain economies. This
platform is intended to give them a publicly discoverable professional identity,
a verifiable track record and a simpler path from enquiry to paid work, so that
proven ability, not personal connection, wins the job. For customers, it is
designed to reduce the search and trust cost of hiring locally: searches by
location and trade, verified profiles, structured bookings and independent
reviews help formalise an informal market. By making work visible, reviewable
and fairly distributed, ArtisanConnect can help transform informal trades into
dependable local businesses, support a more inclusive digital economy and
strengthen the local economic ecosystem one skilled job at a time. Statistical
impact is not yet measured; the claims above are intended outcomes.

### 2.4 Alternative Themes

- **Digital Marketplace** — a two-sided marketplace platform model with
  booking, review and trust mechanics.
- **Future of Work** — how digital reputation and verified skill profiles
  formalise independent work.
- **Entrepreneurship** — helping artisan businesses grow through visibility,
  pricing and reliability.
- **Community Development** — strengthening local employment and service
  ecosystems.

---

## 3. Problem & Solution (two forms)

### 3.1 Non-technical

**Problem:** Millions of skilled Nigerian artisans work informally. Customers
find them by word of mouth, cannot reliably compare prices or quality, and have
no recourse when a job goes wrong; artisans in return often miss work because
their reputation does not travel beyond their street — the platform is designed
to close that trust gap.

**Solution:** A website, usable on phones, where customers search for local
artisans, see their work and reviews, request a booking and track it to
completion, and where artisans publish a profile, manage bookings and build a
reputation — all inside a transparent review rail.

### 3.2 Technical

**Problem:** The discovery-to-payment loop for informal trades is fragmented,
unstructured and untrusted: no canonical search surface, no booking contract, no
reputable review with checks, and no auditability.

**Solution:** A monorepo (PNPM workspaces) running a React + Vite + Tailwind PWA
(`apps/web`) and an Express + TypeScript + Prisma REST API (`apps/api`) on
PostgreSQL. Server-side discovery (`GET /api/v1/search/artisans`) exposes
filterable, paginated, relevance-sorted artisan search over indexed columns, with
PII-leakage-controlled responses. A booking service enforces a closed lifecycle
(PENDING → ACCEPTED/REJECTED/CANCELLED → IN_PROGRESS → COMPLETED/DISPUTED) using
transactions, optimistic concurrency (`version`), and an immutable
`BookingStatusHistory`. Security includes Argon2id password hashing, rotating
refresh tokens stored SHA-256-hashed in HttpOnly cookies with reuse-detection,
RBAC + ownership checks server-side, rate limiting, magic-byte upload sniffing and
auditing of admin actions.

---

## 4. Innovation / Impact / Technology

| Area | Non-technical | Technical |
|---|---|---|
| **Innovation** | Formalises informal hiring: reviews, bookings and a track record for artisans who otherwise work invisibly. | Auditable booking lifecycle + recalculation engine; verified reputation; PWA offline shell. |
| **Impact** | Can help artisans win more work through performance, and customers hire more confidently; local economies benefit. | Architecture and rules support fairness (ownership, moderation, auditability). Measurable outcomes are to be confirmed in a later study. |
| **Technology** | An installable web app on phones linking a website to a secure server and database. | React/Vite/Tailwind PWA; Express/Prisma/PostgreSQL; JWT + rotating refresh tokens; Playwright + Vitest verification. |

---

## 5. Submission Fields

| Field | Value |
|---|---|
| **Live Build URL** | `[URL TBD — placeholder until a public deploy is authorised — see docs/14 §3–9]` |
| **Source Code (GitHub)** | `[URL TBD — placeholder; repository is local only, `git init`/push pending maintainer authorisation]` |
| **Demo Video (2–3 min)** | `[URL TBD — placeholder; script in `docs/30-demo-video-script.md`]` |
| **Documentation** | `docs/` in the repository + `README.md` (this document is part of the source package) |
| **Contact / Maintainer** | Mustapha Ibrahim |

---

## 6. Access Instructions for Evaluators

- The application is publicly accessible at the Live Application URL provided.
- No local installation, Docker setup or terminal commands are required to evaluate it.
- Evaluators may register a new account or browse public artisan listings
  without logging in.

### 6.1 Demo Accounts (all password `Password123!`)

| Role | Email |
|---|---|
| Admin | `admin@artisanconnect.test` |
| Customer | `customer1@artisanconnect.test` … `customer5@artisanconnect.test` |
| Artisan | `artisan1@artisanconnect.test` … `artisan10@artisanconnect.test` |

> The demo accounts above are the **real seeded credentials** (not placeholders —
> seed data in `apps/api/prisma/seed.ts`). Avoid using them for anything but the
> demonstration, and rotate them before any further public exposure.

---

*End of 3MTT Submission Content*