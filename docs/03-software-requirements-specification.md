# ArtisanConnect — Software Requirements Specification

| Field | Value |
|---|---|
| **Project Name** | ArtisanConnect |
| **Document Title** | Software Requirements Specification |
| **Document ID** | AC-DOC-003 |
| **Version** | 0.1 |
| **Status** | Draft |
| **Prepared By** | Technical Lead |
| **Reviewed By** | — |
| **Approved By** | — |
| **Date Created** | 2026-08-02 |
| **Date Updated** | 2026-08-02 |
| **Confidentiality** | Internal |

---

## Revision History

| Version | Date | Author | Description |
|---|---|---|---|
| 0.1 | 2026-08-02 | Technical Lead | Initial draft |

---

## Approval

| Role | Name | Signature | Date |
|---|---|---|---|
| Prepared By | Technical Lead | — | — |
| Reviewed By | — | — | — |
| Approved By | — | — | — |

---

## 1. Introduction

### 1.1 Purpose

This Software Requirements Specification (SRS) defines the complete technical and functional requirements for the ArtisanConnect platform. It serves as the contract between business requirements (AC-DOC-002) and technical implementation. Every requirement here is traceable to a business requirement and to a test case.

### 1.2 Scope

This SRS covers the ArtisanConnect monorepo comprising:
- `apps/web` — React/Vite/TypeScript frontend
- `apps/api` — Express/TypeScript/Prisma backend
- `packages/shared` — shared Zod schemas, TypeScript types, and constants

### 1.3 Intended Audience

- Lead Architect
- Frontend and backend engineers
- QA engineers
- Security engineers
- Documentation and compliance reviewers

### 1.4 Definitions

| Term | Definition |
|---|---|
| Customer | A registered user with the CUSTOMER role seeking artisan services |
| Artisan | A registered user with the ARTISAN role providing skilled services |
| Admin | A registered user with the ADMIN role managing the platform |
| Booking | A formal service request from a customer to an artisan |
| Verification | The platform's confirmation that an artisan's profile meets minimum quality standards |
| Access Token | A short-lived JWT used to authenticate API requests |
| Refresh Token | A long-lived token used to obtain new access tokens; stored hashed |
| Booking Lifecycle | The set of defined statuses and allowed transitions for a booking record |

---

## 2. System Overview

ArtisanConnect is a three-tier web application:

| Tier | Technology | Hosting |
|---|---|---|
| Presentation | React 18 + Vite + TypeScript + Tailwind CSS | Vercel |
| Application | Node.js 20 + Express + TypeScript + Prisma | Render |
| Data | PostgreSQL 16 | Neon |

Supporting services:
- **Cloudinary** — image storage and transformation
- **Resend** — transactional email
- **GitHub Actions** — CI/CD

Local development substitutes:
- **Docker Compose** — PostgreSQL + Mailpit
- **Local filesystem** — image adapter

---

## 3. Functional Requirements Overview

Detailed functional requirements are in AC-DOC-004. This section provides the reference map.

| Module | Requirement Range | Document Reference |
|---|---|---|
| Authentication | FR-AUTH-001 to FR-AUTH-030 | AC-DOC-004 §2 |
| Artisan Profile | FR-ART-001 to FR-ART-030 | AC-DOC-004 §3 |
| Search and Discovery | FR-SRCH-001 to FR-SRCH-020 | AC-DOC-004 §4 |
| Booking | FR-BOOK-001 to FR-BOOK-040 | AC-DOC-004 §5 |
| Reviews and Ratings | FR-REV-001 to FR-REV-020 | AC-DOC-004 §6 |
| Admin | FR-ADMIN-001 to FR-ADMIN-030 | AC-DOC-004 §7 |
| Notifications | FR-NOTIF-001 to FR-NOTIF-020 | AC-DOC-004 §8 |

---

## 4. Non-Functional Requirements Overview

Detailed non-functional requirements are in AC-DOC-005. This section provides the reference map.

| Category | Requirement Range | Document Reference |
|---|---|---|
| Security | NFR-SEC-001 to NFR-SEC-030 | AC-DOC-005 §2 |
| Performance | NFR-PERF-001 to NFR-PERF-010 | AC-DOC-005 §3 |
| Accessibility | NFR-ACCESS-001 to NFR-ACCESS-010 | AC-DOC-005 §4 |
| Reliability | NFR-REL-001 to NFR-REL-010 | AC-DOC-005 §5 |
| Maintainability | NFR-MAINT-001 to NFR-MAINT-010 | AC-DOC-005 §6 |
| Localisation | NFR-L10N-001 to NFR-L10N-010 | AC-DOC-005 §7 |

---

## 5. User Roles and Permissions

### 5.1 Role Definitions

| Role | Token | Description |
|---|---|---|
| CUSTOMER | `CUSTOMER` | A registered user who discovers and books artisans |
| ARTISAN | `ARTISAN` | A registered user who provides services and manages bookings |
| ADMIN | `ADMIN` | An internal operator who manages the platform |

### 5.2 Permission Matrix (Summary)

| Action | CUSTOMER | ARTISAN | ADMIN |
|---|---|---|---|
| Browse public artisan listings | ✓ (unauthenticated) | ✓ | ✓ |
| View public artisan profile | ✓ (unauthenticated) | ✓ | ✓ |
| Register as customer | ✓ | — | — |
| Register as artisan | — | ✓ | — |
| Complete artisan onboarding | — | ✓ (own) | — |
| Submit booking request | ✓ | — | — |
| Accept / reject booking | — | ✓ (own) | — |
| Cancel booking | ✓ (own) | ✓ (own) | ✓ (any) |
| Mark booking IN_PROGRESS | — | ✓ (own) | — |
| Mark booking COMPLETED | — | ✓ (own) | — |
| Raise dispute on booking | ✓ (own) | ✓ (own) | — |
| Submit review | ✓ (own completed booking) | — | — |
| Manage artisan verification | — | — | ✓ |
| Manage user accounts | — | — | ✓ |
| View audit logs | — | — | ✓ |
| Manage categories/skills | — | — | ✓ |

> All permissions are enforced on the API. Frontend visibility is not a security control.

---

## 6. System Interfaces

### 6.1 Frontend to Backend API

- Protocol: HTTPS REST
- Data format: JSON
- Authentication: Bearer Access Token in `Authorization` header
- Session management: HTTP-only refresh-token cookie
- Base URL (production): configured via `VITE_API_BASE_URL` environment variable

### 6.2 Backend to Database

- ORM: Prisma
- Protocol: PostgreSQL wire protocol over TLS (Neon in production)
- Connection pooling: Prisma connection pool

### 6.3 Backend to Cloudinary

- SDK: `cloudinary` npm package
- Operation: upload on validated file receipt; return secure URL
- Adapter pattern: `IStorageAdapter` interface with `LocalStorageAdapter` and `CloudinaryAdapter` implementations

### 6.4 Backend to Resend

- SDK: `resend` npm package
- Adapter pattern: `IEmailAdapter` interface with `MailpitAdapter` and `ResendAdapter` implementations
- Triggered by: registration, booking events, password reset, email verification

### 6.5 Backend Environment Variables

All environment variables validated at startup using Zod. Missing or invalid variables cause the process to exit with a clear error. Secrets never logged.

---

## 7. Data Requirements

### 7.1 Core Entities (Summary)

Full schema in AC-DOC-009. Summary here for traceability:

| Entity | Description |
|---|---|
| `User` | All user accounts regardless of role |
| `ArtisanProfile` | Extended artisan data linked 1:1 to User |
| `Category` | Top-level trade category (e.g., Electrician) |
| `Skill` | A specific skill within a category |
| `Location` | Nigerian state and city/LGA hierarchy |
| `ServiceArea` | Artisan's declared service coverage areas |
| `PortfolioItem` | Images of artisan's past work |
| `Booking` | A service request from customer to artisan |
| `BookingStatusHistory` | Immutable audit log of booking status changes |
| `Review` | Customer review of a completed booking |
| `Notification` | In-app notification record |
| `AuditLog` | Platform-wide security event log |
| `RefreshToken` | Hashed refresh token storage |
| `VerificationDocument` | Documents submitted for artisan verification |
| `AppSetting` | Key-value application configuration |

### 7.2 Data Integrity Rules

- Every `Booking` must reference a valid `User` (customer) and a valid `ArtisanProfile`
- A `Review` must reference a `Booking` with status `COMPLETED`
- A `BookingStatusHistory` entry is immutable after creation
- A `RefreshToken` record is hashed; the plaintext is never stored
- `AuditLog` entries are immutable
- `VerificationDocument` files are only accessible by the artisan who owns them and by admins

---

## 8. Technology Constraints

| Area | Constraint |
|---|---|
| Language | TypeScript strict mode throughout; `any` is forbidden |
| Frontend | React 18, Vite 5, Tailwind CSS 3, React Router v6, TanStack Query v5, React Hook Form v7, Zod, Axios, Lucide React |
| Backend | Node.js 20 LTS, Express 4, Prisma 5, PostgreSQL 16 |
| Auth | JWT (access token ≤ 15 min), rotating refresh tokens (≥ 7 days), Argon2 or bcrypt |
| Testing | Vitest + React Testing Library (frontend), Vitest + Supertest (backend), Playwright (E2E) |
| Package manager | PNPM workspaces |
| Containerisation | Docker Compose for local development |
| CI/CD | GitHub Actions |
| Hosting | Vercel (web), Render (API), Neon (DB), Cloudinary (images), Resend (email) |

---

## 9. Quality Requirements Summary

| Quality Attribute | Requirement |
|---|---|
| Correctness | All business rules enforced; status transitions validated |
| Security | All controls in NFR-SEC-001 to NFR-SEC-030 implemented |
| Testability | All critical paths have automated test coverage |
| Maintainability | Controllers thin; business logic in services; no circular dependencies |
| Localisation | Nigerian locations, Naira, +234 phone format |
| Portability | Provider abstractions allow swap of Cloudinary, Resend without logic changes |

---

## 10. Constraints and Assumptions

This section inherits all constraints and assumptions from AC-DOC-001 §9 and §10.

Additional software-specific constraints:

| ID | Constraint |
|---|---|
| SWC-001 | The `any` TypeScript type is forbidden; use `unknown` and narrow types |
| SWC-002 | Environment variables must not be accessed without validation; use the validated `env` object |
| SWC-003 | Database queries touching multiple tables must use Prisma transactions |
| SWC-004 | All API routes must have a Zod validation middleware applied before the controller |
| SWC-005 | All file uploads must pass virus-safe validation (type, size, MIME) before processing |
| SWC-006 | No password hashes, refresh-token hashes, or reset-token hashes may appear in API responses |

---

## 11. Traceability

Every requirement in this SRS is linked to:
- A business requirement in AC-DOC-002
- A functional requirement in AC-DOC-004 or non-functional requirement in AC-DOC-005
- A test case in AC-DOC-013
- An implementation status recorded in AC-DOC-023

---

*End of Software Requirements Specification*
