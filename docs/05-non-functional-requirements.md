# ArtisanConnect — Non-Functional Requirements

| Field | Value |
|---|---|
| **Project Name** | ArtisanConnect |
| **Document Title** | Non-Functional Requirements |
| **Document ID** | AC-DOC-005 |
| **Version** | 0.1 |
| **Status** | Draft |
| **Prepared By** | Technical Lead / Security Engineer |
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

Non-functional requirements (NFRs) define the quality attributes, constraints, and standards that the ArtisanConnect system must satisfy. They are distinct from what the system does (functional requirements) and define how well the system must do it.

---

## 2. Security (NFR-SEC)

| ID | Requirement | Priority | Verification |
|---|---|---|---|
| NFR-SEC-001 | All user passwords must be hashed using Argon2id with recommended memory and iteration parameters before storage | Must Have | Code review; no plaintext passwords in database |
| NFR-SEC-002 | Password hashes must never appear in any API response, log entry, or audit record | Must Have | Automated test + code review |
| NFR-SEC-003 | All tokens (refresh, reset, verification) must be stored as hashed values only; plaintext is single-use and never persisted | Must Have | Code review |
| NFR-SEC-004 | Access tokens (JWT) must expire within 15 minutes of issue | Must Have | Token decode test |
| NFR-SEC-005 | Refresh tokens must expire within 7 days of issue | Must Have | Database record inspection |
| NFR-SEC-006 | Refresh tokens must be rotated on every use; the previous token is immediately invalidated | Must Have | Integration test |
| NFR-SEC-007 | Refresh tokens must be delivered exclusively via HTTP-only, Secure, SameSite=Strict cookies | Must Have | Response header inspection |
| NFR-SEC-008 | All authenticated API routes must validate the JWT access token and reject invalid or expired tokens with HTTP 401 | Must Have | Integration test |
| NFR-SEC-009 | Password-reset tokens must be cryptographically random (minimum 32 bytes) and valid for no longer than 30 minutes | Must Have | Code review |
| NFR-SEC-010 | The login endpoint must be protected by rate limiting; maximum 10 attempts per 15-minute window per IP | Must Have | Integration test |
| NFR-SEC-011 | Registration and password-reset endpoints must be protected by rate limiting | Must Have | Integration test |
| NFR-SEC-012 | Password-reset and registration responses must not reveal whether an email address exists in the system | Must Have | Response inspection |
| NFR-SEC-013 | All API responses for authenticated routes must include role-based access control; the backend enforces all permissions | Must Have | Integration test; Postman / Supertest |
| NFR-SEC-014 | All incoming request bodies and query parameters must be validated with Zod schemas before processing | Must Have | Code review; unit test |
| NFR-SEC-015 | API responses must never include internal stack traces, database error messages, or Prisma error details in production | Must Have | Integration test with invalid input |
| NFR-SEC-016 | The backend must apply Helmet.js security headers on all responses | Must Have | Response header inspection |
| NFR-SEC-017 | CORS must be configured to allow only the approved frontend origin(s); wildcard origin is forbidden in production | Must Have | CORS test |
| NFR-SEC-018 | All file uploads must be validated for MIME type, file extension, and size before processing; no executable files accepted | Must Have | Integration test |
| NFR-SEC-019 | User-uploaded filenames must not be used directly in file paths or database queries; use platform-generated identifiers | Must Have | Code review |
| NFR-SEC-020 | Audit log entries must redact all sensitive values; no passwords, tokens, or hashes in any log | Must Have | Code review + unit test |
| NFR-SEC-021 | All environment secrets must be configured via environment variables; no secrets in source code or committed to the repository | Must Have | Repository audit |
| NFR-SEC-022 | Environment variables must be validated using Zod at application startup; the server must not start with missing required secrets | Must Have | Code review; startup test |
| NFR-SEC-023 | Artisan verification documents must only be readable by the submitting artisan and ADMIN users; no public URL access | Must Have | Integration test |
| NFR-SEC-024 | Ownership checks must be performed for all resource-access operations; a user may not access another user's private resources | Must Have | Integration test |
| NFR-SEC-025 | All database writes involving multiple tables must use Prisma transactions to prevent partial updates | Must Have | Code review |
| NFR-SEC-026 | Mass-assignment attacks must be prevented; controllers must explicitly select and map input fields to model fields | Must Have | Code review |
| NFR-SEC-027 | All production error responses must use a generic message; internal errors must be logged server-side only | Must Have | Integration test |
| NFR-SEC-028 | HTTPS must be enforced in production; HTTP traffic must redirect to HTTPS | Must Have | Deployment verification |
| NFR-SEC-029 | The .env file must be listed in .gitignore; a .env.example must be committed with placeholder values only | Must Have | Repository inspection |
| NFR-SEC-030 | Session logout must delete the refresh-token cookie and invalidate the server-side record atomically | Must Have | Integration test |

---

## 3. Performance (NFR-PERF)

| ID | Requirement | Priority | Verification |
|---|---|---|---|
| NFR-PERF-001 | The artisan search API must return results within 2 seconds for a dataset of 1,000 artisan records under normal conditions | Should Have | Load test |
| NFR-PERF-002 | The frontend initial page load (First Contentful Paint) must complete within 3 seconds on a 4G connection | Should Have | Lighthouse audit |
| NFR-PERF-003 | Images must be served at appropriate sizes; profile images must not exceed 200 KB and portfolio images not exceed 500 KB after processing | Must Have | Cloudinary transformation configuration |
| NFR-PERF-004 | All database queries must use indexed columns for filtering; unindexed full-table scans on the artisan search path are not acceptable | Must Have | Database query plan review |
| NFR-PERF-005 | Paginated endpoints must not return more than 50 records per request by default; maximum configurable limit is 100 | Must Have | Code review + integration test |
| NFR-PERF-006 | The frontend must implement React Query caching so repeated identical requests do not hit the server unnecessarily | Should Have | Code review |
| NFR-PERF-007 | Lazy loading must be applied to portfolio images and artisan profile images on listing pages | Should Have | Code review |
| NFR-PERF-008 | API response payloads must not include sensitive or unnecessary fields; select only required columns from the database | Must Have | Code review |
| NFR-PERF-009 | The Vite build must produce code-split bundles; no single JavaScript bundle may exceed 500 KB gzipped | Should Have | Build output analysis |
| NFR-PERF-010 | The Render free-tier backend must handle the demo load; slow-start behaviour must be documented in AC-DOC-014 | Must Have | Manual test on Render |

---

## 4. Accessibility (NFR-ACCESS)

| ID | Requirement | Priority | Verification |
|---|---|---|---|
| NFR-ACCESS-001 | All interactive elements must be keyboard-navigable and have visible focus indicators | Must Have | Manual keyboard test |
| NFR-ACCESS-002 | All images must have descriptive alt text; decorative images use empty alt attributes | Must Have | Code review + Axe audit |
| NFR-ACCESS-003 | Each page must have exactly one `<h1>` heading with a logical heading hierarchy below it | Must Have | Code review |
| NFR-ACCESS-004 | Form fields must have associated `<label>` elements or appropriate `aria-label` attributes | Must Have | Code review + Axe audit |
| NFR-ACCESS-005 | Error messages must be programmatically associated with their form fields | Must Have | Code review |
| NFR-ACCESS-006 | Colour contrast ratios must meet WCAG 2.1 AA minimum (4.5:1 for normal text, 3:1 for large text) | Must Have | Colour contrast checker |
| NFR-ACCESS-007 | The platform must be usable on screen readers (NVDA, VoiceOver) for primary user flows | Should Have | Manual screen reader test |
| NFR-ACCESS-008 | All page titles must be descriptive and unique; use the `<title>` element per page | Must Have | Code review |
| NFR-ACCESS-009 | Modal dialogs must trap focus and return focus to the trigger element on close | Should Have | Code review + manual test |
| NFR-ACCESS-010 | Touch targets must be at least 44 × 44 CSS pixels on mobile viewports | Must Have | Mobile viewport inspection |

---

## 5. Reliability (NFR-REL)

| ID | Requirement | Priority | Verification |
|---|---|---|---|
| NFR-REL-001 | The API must return appropriate HTTP status codes (200, 201, 400, 401, 403, 404, 409, 422, 429, 500) consistently | Must Have | Integration test |
| NFR-REL-002 | Database transactions must roll back completely on any error; partial state must never persist | Must Have | Integration test with forced failure |
| NFR-REL-003 | The frontend must handle API errors gracefully and display user-friendly error messages | Must Have | Manual test + E2E test |
| NFR-REL-004 | The frontend must handle network timeout gracefully without crashing | Should Have | Manual test |
| NFR-REL-005 | Failed email delivery must not cause the primary API operation to fail; emails are best-effort in the first release | Must Have | Code review |
| NFR-REL-006 | The Render free-tier instance may take up to 60 seconds to start from cold; the frontend must show a loading state gracefully | Must Have | Manual test on Render |
| NFR-REL-007 | All API endpoints must return a `Content-Type: application/json` header; no HTML error pages from the API | Must Have | Integration test |

---

## 6. Maintainability (NFR-MAINT)

| ID | Requirement | Priority | Verification |
|---|---|---|---|
| NFR-MAINT-001 | The codebase must use strict TypeScript (`strict: true`); no `any` types | Must Have | TypeScript compiler |
| NFR-MAINT-002 | Controllers must contain only HTTP-layer logic; business logic must reside in service classes | Must Have | Code review |
| NFR-MAINT-003 | External provider integrations (storage, email) must be hidden behind adapter interfaces | Must Have | Code review |
| NFR-MAINT-004 | Dependency injection or factory patterns must be used for service and adapter instantiation | Should Have | Code review |
| NFR-MAINT-005 | The monorepo must use shared Zod schemas and TypeScript types in a `packages/shared` package | Must Have | Code review |
| NFR-MAINT-006 | No circular dependencies between packages or modules | Must Have | ESLint rule / build check |
| NFR-MAINT-007 | All significant architectural decisions must be recorded as Architecture Decision Records (ADRs) in `docs/adr/` | Must Have | ADR existence check |
| NFR-MAINT-008 | ESLint and Prettier must be configured and applied across the entire monorepo | Must Have | CI lint step |
| NFR-MAINT-009 | The test suite must run in CI on every pull request; no merge permitted with failing tests | Must Have | GitHub Actions configuration |
| NFR-MAINT-010 | Documentation must be updated in the same PR as the code change it describes | Must Have | Code review checklist |

---

## 7. Localisation (NFR-L10N)

| ID | Requirement | Priority | Verification |
|---|---|---|---|
| NFR-L10N-001 | All monetary values displayed in the UI must use Naira (NGN) formatting | Must Have | Code review |
| NFR-L10N-002 | Phone numbers must be handled and displayed in Nigerian international format (+234 followed by 10 digits) | Must Have | Zod validation test |
| NFR-L10N-003 | The Nigerian location taxonomy must include all 36 states plus FCT Abuja | Must Have | Seed data verification |
| NFR-L10N-004 | Each Nigerian state must have at least one seeded city or LGA | Must Have | Seed data verification |
| NFR-L10N-005 | Date and time displays must use a clear format comprehensible to Nigerian users (e.g., 02 Aug 2026, 11:30 AM) | Should Have | Code review |
| NFR-L10N-006 | Artisan categories must include all 16 categories listed in PROMPT 0 Section 9 | Must Have | Seed data verification |
| NFR-L10N-007 | English language must be used throughout; clear and simple vocabulary appropriate for users with varying digital literacy | Must Have | Content review |
| NFR-L10N-008 | The platform must not assume high-bandwidth connectivity; images must be optimised and pagination must limit payload sizes | Must Have | Performance test |

---

## 8. Portability and Deployability (NFR-DEPLOY)

| ID | Requirement | Priority | Verification |
|---|---|---|---|
| NFR-DEPLOY-001 | The application must run in both local (Docker Compose) and production (Vercel + Render + Neon) environments without code changes | Must Have | Deployment verification |
| NFR-DEPLOY-002 | All environment-specific configuration must be provided through environment variables | Must Have | Code review |
| NFR-DEPLOY-003 | The local development environment must be reproducible from the README instructions alone | Must Have | Manual test from clean environment |
| NFR-DEPLOY-004 | GitHub Actions must automatically run the test suite and deploy on push to main | Must Have | CI/CD configuration verification |
| NFR-DEPLOY-005 | The Prisma schema must support automatic migration generation and application | Must Have | Migration test |

---

*End of Non-Functional Requirements*
