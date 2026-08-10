# Contributing to ArtisanConnect

Thanks for your interest! ArtisanConnect is a capstone project, so scope is
deliberately controlled. Please read this before opening an issue or PR.

## Ground rules

1. **Do not restart or recreate completed work.** Prompts 1–13 are implemented
   and verified; treat existing code as valid.
2. **No unrelated refactors.** Keep changes focused on the prompt at hand.
3. **Backend rules live in services**, not controllers; controllers stay thin.
4. **Validate all external inputs** (Zod) and **enforce roles/ownership on the
   server**.
5. **Never commit secrets.** `.env` files are gitignored; use `.env.example`
   templates for any new variables.

## Before you open a pull request

- Run the full verification set locally and report actual results:
  ```bash
  pnpm run lint
  pnpm run typecheck
  pnpm run build
  pnpm --filter api run test
  pnpm --filter web run test
  pnpm run test:e2e
  ```
- If you changed the Prisma schema, add a **migration** (`pnpm db:migrate`) —
  never use `prisma db push`.
- Add tests for business-critical behaviour (business rules catalogue
  `docs/06-business-rules-catalogue.md` is the source of truth).
- Update documentation that your change affects (requirements traceability
  matrix `docs/23`, risk register `docs/21`, decision log `docs/22`).

## Commit style

Concise, imperative subject line; describe *what* and *why*, not *how*. Example:

```
fix(ci): provision Postgres service for API integration tests
```

## Issue/PR process

- Open issues with a clear reproduction and expected vs actual behaviour.
- PRs should reference the issue they fix and the prompt they belong to.