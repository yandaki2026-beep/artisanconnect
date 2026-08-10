# Security Policy

## Supported versions

This is a student capstone project (3MTT Nigeria). Only the latest commit on the
default branch is actively maintained.

| Branch | Supported |
|---|---|
| `main` | latest only |

## Reporting a vulnerability

Please **do not** open a public issue for security problems.

Report privately by emailing the project author and maintainer, Mustapha Ibrahim (contact address TBD — see
`docs/00-document-register.md` for owner details). Include:

- A description of the vulnerability and the affected component.
- Steps to reproduce (or a minimal proof of concept).
- Any suggested fix, if known.

You should receive an acknowledgement within 7 days. The project team will
coordinate a fix before public disclosure wherever possible.

## Security principles in this codebase

- Passwords are hashed with **Argon2id** (only hashes are stored).
- Refresh tokens are only ever stored in the database as SHA-256 hashes and are
  delivered as `HttpOnly` cookies — never readable by JavaScript.
- Authorization (roles `CUSTOMER` / `ARTISAN` / `ADMIN`) and ownership are
  enforced server-side; the frontend uses roles for UI only.
- Rate limiting protects `login`, `register`, `refresh` and password endpoints,
  plus a general limiter across `/api/v1`. Limits are lifted only in test mode.
- JSON bodies are capped at 256 kb; uploads are magic-byte sniffed.
- Environment values are never committed; production requires overriding the
  placeholder token secrets in `.env.example`.