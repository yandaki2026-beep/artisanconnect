# ArtisanConnect — Security Design

| Field | Value |
|---|---|
| **Project Name** | ArtisanConnect |
| **Document Title** | Security Design |
| **Document ID** | AC-DOC-012 |
| **Version** | 0.1 |
| **Status** | Draft |
| **Prepared By** | Security Engineer |

---

## 1. Authentication Strategy

### 1.1 Password Storage
- Passwords hashed using **Argon2id**.
- Hashes are strictly isolated and never returned in API payloads.

### 1.2 Token Lifecycle
- **Access Token**: Short-lived (15 minutes) JWT, passed via `Authorization: Bearer`.
- **Refresh Token**: Long-lived (7 days), stored securely as HttpOnly, Secure, SameSite=Strict cookies.
- **Token Rotation**: Every refresh request rotates the token family. Re-use of a compromised refresh token invalidates all tokens in the family.

## 2. Authorization (RBAC)

- Three roles: `CUSTOMER`, `ARTISAN`, `ADMIN`.
- Roles are embedded in the signed JWT payload.
- Backend middleware explicitly checks roles against endpoint requirements. The frontend purely uses roles for conditional UI rendering (not a security boundary).

## 3. Data Validation

- **Zod schemas** validate 100% of incoming payloads (req.body, req.query, req.params).
- **Environment Variables**: Validated at startup using Zod. Process crashes if secrets are missing.
- **Mass Assignment**: Prisma `select` and explicit data mapping prevent users from modifying restricted fields (e.g., `role`, `isVerified`).

## 4. API Security Controls

- **CORS**: Configured strictly to the frontend origin. No wildcards in production.
- **Helmet**: Adds secure HTTP headers (HSTS, X-Content-Type-Options).
- **Rate Limiting**: Protects `/login`, `/register`, and `/reset-password` endpoints to mitigate brute force.

## 5. Audit Logging

- Immutable audit logs track critical actions: login, status changes, verification updates.
- PII and secrets (passwords, tokens) are heavily redacted.

---
*End of Security Design*
