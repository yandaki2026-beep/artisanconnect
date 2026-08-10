# ArtisanConnect — Public Repository Release Checklist

> Prompt 13. This checklist is for the maintainer to run *before* making the
> repository public. **No external publication has been performed yet.**

## Record

| Field | Value |
|---|---|
| Document ID | AC-DOC-033 |
| Title | Public Repository Release Checklist |
| Version | 0.1 |
| Status | Draft |

---

## 1. Secret and private-data scan

- [ ] `git init` on a branch and review `git status` — only intended files.
- [ ] Confirm `.env` files are ignored (`git check-ignore -v apps/api/.env apps/web/.env`).
- [ ] Confirm no real `JWT_SECRET` / `REFRESH_SECRET` in tracked files
      (grep for `change-me`, `Password123!`, token literals).
- [ ] `apps/api/prisma/seed.ts` uses only **demo** credentials (`Password123!`).
- [ ] No `.env.*` variants are tracked (`.env.production`, etc.).
- [ ] No screenshots or artifacts contain private data (test emails,
      real addresses other than seed data, MAC addresses, network names).

## 2. Generated artifacts excluded

- [ ] `node_modules/`, `dist/`, `build/`, `coverage/` are gitignored.
- [ ] `test-results/`, `playwright-report/`, `playwright/.cache/` are gitignored.
- [ ] Upload storage dirs (`storage/`, `.tmp-storage/`) are gitignored.
- [ ] `pnpm-lock.yaml` IS committed (needed for reproducible CI).

## 3. Large files / repo hygiene

- [ ] No file larger than ~50 MB tracked (grep for large binaries).
- [ ] No `node_modules` artifacts or SQLite/DB dumps accidentally tracked.

## 4. Repository metadata

- [ ] `README.md` finalized (Prompt 13) with live-build/URL placeholders clearly
      marked.
- [ ] `LICENSE` placeholder reviewed — replace with a real license decision.
- [ ] `SECURITY.md` present and accurate.
- [ ] `CONTRIBUTING.md` present and accurate.
- [ ] Issue templates and PR template present under `.github/`.
- [ ] CI workflow `.github/workflows/ci.yml` runs Postgres service.
- [ ] `.gitattributes` set line endings (`* text=auto`) if cross-platform.

## 5. Suggested release / tag notes

Draft for `git tag v1.0.0` + GitHub Release (after live deploy):

> **v1.0.0 — ArtisanConnect**
>
> Artisan Finder and Booking Platform (3MTT SD-06 capstone).
>
> - PWA installable web app (Vercel) + Express/Prisma API (Render, Neon).
> - Public artisan discovery, server-side search and filtering.
> - Full booking lifecycle with guaranteed status transitions.
> - Reviews, ratings and rating recalculation.
> - Role-based dashboards (customer / artisan / admin), notifications and audit log.
> - JWT access + rotating refresh tokens with reuse detection; refresh tokens
>   stored as SHA-256 hashes in HttpOnly cookies.
> - Automated verification: 181 API + 30 web unit tests + 23 Playwright E2E.
> - Documentation in `docs/` (requirements, design, API spec, security, traceability).

Suggested tag: `v1.0.0` on `main` after the live build URL is verified.

## 6. History scrub

- [ ] Re-run the secret scan (section 1) against the **committed history**
      (`git log -p | grep <sensitive>`).
- [ ] If anything sensitive ever existed in history, rewrite it
      (`git filter-repo`, or replace the repo) before publishing. This is a
      fresh repo, so start clean: no sensitive history expected.
- [ ] No `.env` files exist in any prior commit.

## 7. Before/after publication

- [ ] Repository visibility stays **private** until the maintainer approves
      going public.
- [ ] Merge `dev`/feature branches into `main`, tag `v1.0.0`.
- [ ] Push only after explicit authorization + credentials.

---

*End of checklist*