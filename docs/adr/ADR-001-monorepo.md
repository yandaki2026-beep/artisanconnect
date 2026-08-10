# ADR-001: PNPM Workspaces for Monorepo Structure

| Field | Value |
|---|---|
| **Status** | Approved |
| **Date** | 2026-08-02 |
| **Authors** | Technical Lead |

## Context
ArtisanConnect requires a web frontend, an API backend, and shared typings (Zod schemas, TypeScript types). Storing these in separate repositories increases integration friction, forces duplicate type definitions, and complicates CI/CD for a small team/single developer capstone.

## Decision
We will use a PNPM Workspaces monorepo.

## Rationale
- **Code Sharing**: `packages/shared-types` can be imported directly into both `apps/web` and `apps/api` ensuring strict end-to-end type safety.
- **Dependency Management**: PNPM handles hoisting and link resolution efficiently, minimizing disk space and installation time.
- **Configuration Sharing**: Shared ESLint and TypeScript configs reduce boilerplate.
- **Turborepo Exclusion**: As per PROMPT 0, Turborepo is excluded initially to reduce complexity. PNPM workspaces alone are sufficient for the first release.

## Consequences
- Requires using `pnpm --filter` for task execution.
- CI must be configured to build the entire monorepo or use basic path filtering.
