# ADR-009: Local Storage Adapter with a Provider Seam for Uploads

| Field | Value |
|---|---|
| **Status** | Accepted |
| **Date** | 2026-08-07 |
| **Owners** | Technical Lead, Security Engineer |
| **Related** | DEC-006, DEC-007, FR-FILE-001..FR-FILE-005 |

## Context

Artisan onboarding requires avatar, portfolio image and verification-document
uploads. The platform must (a) validate file type and size, (b) prevent path
traversal and execution of uploaded files, (c) keep verification documents
private to the artisan and admins, and (d) work locally now while allowing a
managed provider (Cloudinary) later.

## Decision

- Introduce a `StorageAdapter` interface (`save`, `delete`, `localPath`).
- Ship a `local` adapter that writes files into a `STORAGE_DIR` **outside** the
  web root and any executable path.
- Generate every storage key with a UUID plus an extension derived from the
  validated MIME type; never trust a user-provided filename.
- Serve public images (avatar/portfolio) only through `/media/:folder/:file`,
  which re-validates the MIME type and constrains the folder.
- Keep verification documents out of the public route; stream them only via
  `/artisan/verification-documents/:id` (owner) and
  `/admin/verification-documents/:id` (ADMIN).
- Defer the `cloudinary` adapter behind the same interface.

## Consequences

- Multiple uploads can be migrated to a managed provider without touching
  controllers.
- Unauthorised parties cannot guess or stream verification documents.
- Uploaded content cannot be executed as scripts because files are only ever
  streamed as validated image MIME types.