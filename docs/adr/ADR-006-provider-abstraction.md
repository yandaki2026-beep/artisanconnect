# ADR-006: Storage and Email Provider Abstraction

| Field | Value |
|---|---|
| **Status** | Approved |
| **Date** | 2026-08-02 |
| **Authors** | Technical Lead |

## Context
The application needs to store images (portfolios, profiles) and send transactional emails. During local development, hitting production third-party APIs (Cloudinary, Resend) is unnecessary and consumes free tier quotas. 

## Decision
We will implement the Adapter Pattern for both Storage and Email services.
- `IStorageAdapter`: Implemented by `LocalStorageAdapter` (dev) and `CloudinaryAdapter` (prod).
- `IEmailAdapter`: Implemented by `MailpitAdapter` (dev) and `ResendAdapter` (prod).

## Rationale
- **Testability**: Allows easy mocking in unit and integration tests.
- **Local Development**: Mailpit provides a local SMTP server and web UI to inspect emails without external network requests. LocalStorageAdapter saves files to `uploads/` avoiding Cloudinary dependency locally.
- **Flexibility**: If Cloudinary or Resend quotas are exhausted, they can be swapped for AWS S3 or SendGrid without altering core business logic.

## Consequences
- Requires dependency injection or factory patterns in the Express backend.
- Files uploaded locally will not persist across Docker container rebuilds unless volumes are mapped.
