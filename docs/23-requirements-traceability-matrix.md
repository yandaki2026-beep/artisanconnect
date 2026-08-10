# ArtisanConnect — Requirements Traceability Matrix

| Field | Value |
|---|---|
| **Project Name** | ArtisanConnect |
| **Document Title** | Requirements Traceability Matrix |
| **Document ID** | AC-DOC-023 |
| **Version** | 0.6 |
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
| 0.2 | 2026-08-08 | Technical Lead | Added dashboard, notifications, customer-profile and hardening rows (Prompt 5) |
| 0.3 | 2026-08-08 | Technical Lead | Added E2E/PWA/accessibility test mapping and marked BR-001 Implemented (Prompt 11) |
| 0.4 | 2026-08-08 | Technical Lead | Added deployment/CI rows (Prompt 12) |
| 0.5 | 2026-08-08 | Technical Lead | Added public-repository-readiness and 3MTT-submission rows (Prompt 13) |
| 0.6 | 2026-08-08 | Technical Lead | Added professional-manuals/handover row (Prompt 14) |

---

## Approval

| Role | Name | Signature | Date |
|---|---|---|---|
| Prepared By | Technical Lead | — | — |
| Reviewed By | — | — | — |
| Approved By | — | — | — |

---

## 1. Purpose

The Requirements Traceability Matrix (RTM) links business requirements to functional requirements, and eventually to design components, code artifacts, and test cases. This ensures all requirements are met and verified.

---

## 2. Traceability Matrix

| Business Req (BR) | Functional Req (FR) / Non-Functional (NFR) | UI/Design Component | API Endpoint | Test Case ID | Status |
|---|---|---|---|---|---|
| BR-020 (Registration) | FR-AUTH-001, FR-AUTH-002, FR-AUTH-003 | TBD | TBD | TBD | Not Started |
| BR-070 (Passwords) | FR-AUTH-005, FR-AUTH-006, NFR-SEC-001 | TBD | TBD | TBD | Not Started |
| BR-071 (Sessions) | FR-AUTH-007, FR-AUTH-008, FR-AUTH-012 | TBD | TBD | TBD | Not Started |
| FR-21 | Artisan service area filtering | Search API (Planned) | - |
| FR-22 | Safe deletion behaviour | Database constraints (RESTRICT on Bookings) | AC-DOC-009 |
| FR-23 | Audit trail of booking statuses | BookingStatusHistory entity | AC-DOC-009 |
| FR-24 | One review per booking | Unique constraint on Review.bookingId | AC-DOC-009 |ART-002, FR-ART-013 | TBD | TBD | TBD | Not Started |
| BR-010 (Search/Category) | FR-SRCH-004, FR-SRCH-007, FR-SRCH-012 | BrowsePage (server-side search) + GET /api/v1/search/artisans | AC-TEST-DISCOVERY-001 | Implemented |
| BR-011 (Location hierarchy) | FR-SRCH-005, FR-SRCH-006, FR-SRCH-003 | 37 states + FCT, 768 LGAs; cascading LocationSelector + GET /locations/states, /locations/states/:stateId/lgas, GET /api/v1/locations | AC-TEST-DISCOVERY-001 | Implemented |
| BR-014 (Ratings) | FR-SRCH-008 | minRating filter | AC-TEST-DISCOVERY-001 | Implemented |
| FR-ART-017 (Availability) | FR-SRCH-009 | availability filter | AC-TEST-DISCOVERY-001 | Implemented |
| BR-003 (Results surface) | FR-SRCH-010, FR-SRCH-011 | server-side pagination + card grid | AC-TEST-DISCOVERY-001 | Implemented |
| BR-010 (Ranking) | FR-SRCH-013 | allowlisted sort (relevance default) | AC-TEST-DISCOVERY-002 | Implemented |
| BR-012 (Verified badge) | FR-SRCH-010 (verified column) | verified filter + badge | AC-TEST-DISCOVERY-003 | Implemented |
| BR-030 (Booking Request) | FR-BOOK-001, FR-BOOK-002, FR-BOOK-003 | POST /api/v1/bookings/customer/bookings + new-booking wizard | AC-TEST-BOOKING-001 | Implemented |
| BR-032 (Booking Lifecycle) | FR-BOOK-003, FR-BOOK-010, FR-BOOK-011 | booking.service transition engine + POST /api/v1/bookings/transition/:id | AC-TEST-BOOKING-002 | Implemented |
| BR-031 (Transition rules) | FR-BOOK-005..FR-BOOK-009, FR-BOOK-014 | TRANSITIONS map in booking.service.ts, 409/422 guards | AC-TEST-BOOKING-002 | Implemented |
| BR-036 (History/audit) | FR-BOOK-015, FR-BOOK-018, FR-BOOK-019 | BookingStatusHistory + audit log + timeline UI | AC-TEST-BOOKING-003 | Implemented |
| BR-050 (Notifications) | FR-BOOK-004, FR-BOOK-020..FR-BOOK-022 | in-app Notification rows on create/transition | AC-TEST-BOOKING-001 | Implemented |
| BR-040 (Reviews) | FR-REV-001, FR-REV-002 | POST /api/v1/reviews (submit), PUT /api/v1/reviews/:id (edit) | AC-TEST-REVIEW-001 | Implemented |
| BR-060 (Admin Users) | FR-ADMIN-002, FR-ADMIN-004 | GET /api/v1/admin/users, POST /admin/users/:id/suspend, /reactivate + admin Users tab | AC-TEST-ADMIN-002 | Implemented |
| BR-075 (Audit Logging) | FR-AUDIT-001, FR-AUDIT-002, FR-ADMIN-009 | logAudit service + GET /api/v1/admin/audit + admin Audit tab | AC-TEST-ADMIN-004 | Implemented |
| BR-063 (Taxonomy) | FR-ADMIN-012, FR-ADMIN-013 | GET/PATCH /api/v1/admin/categories, POST/PATCH /api/v1/admin/skills (skills listed via GET /admin/categories) + admin Categories tab | AC-TEST-ADMIN-003 | Implemented |
| BR-044/045 (Rating aggregates & public display) | FR-REV-006, FR-REV-007, FR-REV-008 | review.service recalc + GET /api/v1/artisans/:id/reviews + ReviewsSection UI | AC-TEST-REVIEW-002 | Implemented |
| BR-001 (Accessibility) | NFR-ACCESS-001, NFR-ACCESS-002 | TBD | N/A | TBD | Not Started |
| BR-081 (Documentation) | (Implicit in project structure) | N/A | N/A | N/A | In Progress |
| BR-020..BR-024 (Artisan onboarding) | FR-ART-001..FR-ART-009, FR-ART-013, FR-ART-017 | GET /api/v1/artisan/me, PATCH /api/v1/artisan/profile, POST /api/v1/artisan/avatar, GET/POST/DELETE /api/v1/artisan/portfolio, PATCH /api/v1/artisan/availability | AC-TEST-ART-001 | Implemented |
| BR-024 (Verification) | FR-ART-011 (submit/hold docs) | POST /api/v1/artisan/verification/submit, GET /api/v1/artisan/verification | AC-TEST-ART-002 | Implemented |
| BR-010..BR-024 (Verify badge) | FR-ART-010 (public 4-state badge display) | TBD (public profile status surface) | TBD | Not Started |
| BR-061 (Admin review) | FR-ADMIN-006, FR-ADMIN-007, FR-ADMIN-008 | Admin verification endpoints above + GET /api/v1/admin/verification-documents/:documentId | AC-TEST-ART-002 | Implemented |
| BR-074 (Uploads) | FR-FILE-001..FR-FILE-005 | /api/v1/artisan/avatar, /portfolio, /verification/submit | AC-TEST-ART-001, AC-TEST-ART-002 | Implemented |
| BR-050..BR-052 (Customer dashboard) | FR-BOOK-004, FR-NOTIF-007, FR-NOTIF-008 | GET /api/v1/dashboard/customer + Overview/Bookings/Profile tabs | AC-TEST-DASH-001 | Implemented |
| BR-072..BR-073 (Artisan dashboard) | FR-ART-013, FR-ART-014, FR-ART-017 | GET /api/v1/dashboard/artisan + Overview/Bookings/Profile tabs + availability toggle | AC-TEST-DASH-002 | Implemented |
| BR-052 (Notifications inbox) | FR-NOTIF-007, FR-NOTIF-008 | GET /api/v1/notifications, PATCH /:id/read, POST /read-all + Notifications panel | AC-TEST-NOTIF-001 | Implemented |
| BR-020..BR-024 (Customer profile mgmt) | FR-AUTH-002 (own-account updates) | GET/PATCH /api/v1/customer/profile + Profile tab | AC-TEST-PROFILE-001 | Implemented |
| NFR-SEC (API hardening) | NFR-SEC-001, NFR-SEC-002, FR-FILE-001 | app.ts (helmet, payload limit, API rate limiter, log redaction, x-request-id) + upload magic-byte sniffing | AC-TEST-SEC-001 | Implemented |
| BR-001 (Accessibility) | NFR-ACCESS-001, NFR-ACCESS-002 | semantic headings/labels across public pages + axe-core scans in `e2e/a11y.spec.ts` | AC-TEST-A11Y-001 | Implemented |
| Prompt 0 (PWA, mandatory) | ADR-005: installable PWA (web app manifest + service worker + app-shell offline resilience, API traffic never cached) | `public/manifest.json` + `public/sw.js` + `src/lib/pwa.ts` + `e2e/pwa.spec.ts` | AC-TEST-PWA-001 | Implemented |
| E2E journeys | Auth, role guards, public discovery, booking, reviews | `e2e/*.spec.ts` (Playwright) | AC-TEST-E2E (auth/public/booking/reviews) | Implemented |
| Deployment & CI | Prompt 12: local demo runbook, CI DB, deploy config | `docker-compose.yml`, `.github/workflows/ci.yml`, `apps/web/vercel.json`, `render.yaml`, `docs/14-deployment-and-infrastructure.md` | AC-DEPLOY-001 | Implemented |
| Public repository readiness | Prompt 13: README finalization, .gitignore hardening, SECURITY.md, PUBLIC_TEMPLATE collection, release checklist | `README.md`, `.gitignore`, `SECURITY.md`, `CONTRIBUTING.md`, `LICENSE` placeholder, `.github/ISSUE_TEMPLATE/*`, `.github/PULL_REQUEST_TEMPLATE.md`, `docs/33-public-repository-checklist.md` | AC-PUBLIC-001 | Implemented |
| 3MTT submission content | Prompt 13: theme statement, non/technical narratives, demo script, submission checklist | `docs/31-3mtt-submission-content.md`, `docs/30-demo-video-script.md`, `docs/32-3mtt-final-submission-checklist.md` | AC-SUBMIT-001 | Implemented |
| Professional manuals & handover | Prompt 14: customer/artisan/admin manuals, install guide, developer+API doc, ops/maintenance, backup/restore/incident, handover & credentials transfer | `docs/16-user-manual.md`, `docs/34-artisan-user-manual.md`, `docs/17-administrator-manual.md`, `docs/19-installation-guide.md`, `docs/18-developer-guide.md`, `docs/15-operations-and-maintenance.md`, `docs/20-release-notes.md`, `docs/24-client-handover-checklist.md` | AC-MANUAL-001 | Implemented |

> *Note: This matrix will be updated continuously as development progresses, filling in the TBD values.*

---

*End of Requirements Traceability Matrix*
