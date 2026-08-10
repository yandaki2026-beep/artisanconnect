# ADR-004: JWT and Rotating Refresh Tokens

| Field | Value |
|---|---|
| **Status** | Approved |
| **Date** | 2026-08-02 |
| **Authors** | Security Engineer |

## Context
The platform requires secure stateless authentication for the REST API, protecting against XSS and CSRF attacks while allowing long-term sessions for mobile users.

## Decision
We will use short-lived JWT Access Tokens (15 mins) and long-lived Rotating Refresh Tokens (7 days).

## Rationale
- **Access Tokens**: Short lifespan minimizes the risk if an access token is intercepted. It is sent via the `Authorization: Bearer` header.
- **Refresh Tokens**: Stored as an HTTP-Only, Secure, SameSite=Strict cookie, protecting it from XSS.
- **Rotation**: On every use, the refresh token is replaced. If a token is reused, it indicates a potential breach, and the session can be invalidated.
- **Storage**: Only the bcrypt/Argon2 hash of the refresh token is stored in the database, preventing attackers from hijacking sessions if the database is compromised.

## Consequences
- Increases backend complexity (handling token rotation logic and cookie management).
- Frontend must be configured to silently refresh the access token via Axios interceptors.
