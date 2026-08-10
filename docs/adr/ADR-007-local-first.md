# ADR-007: Local-First Development Environment

| Field | Value |
|---|---|
| **Status** | Approved |
| **Date** | 2026-08-02 |
| **Authors** | DevOps Engineer |

## Context
Developers and evaluators need a reliable, reproducible local development environment without relying on shared cloud databases that can cause state conflicts.

## Decision
We will use Docker Compose for local infrastructure dependencies (PostgreSQL and Mailpit). The API and Web applications will run natively on the host machine using Node.js/PNPM.

## Rationale
- **Docker Compose**: Ensures everyone runs the exact same versions of PostgreSQL and Mailpit.
- **Native Node**: Running the frontend and backend natively (via `pnpm dev`) is significantly faster for Hot Module Replacement (HMR) and debugging compared to running Node inside Docker containers (especially on Windows/Mac).
- **Isolation**: Local database state is isolated per developer.

## Consequences
- Developers must have Docker Desktop (or equivalent) installed to run the dependencies.
- Node.js and PNPM must be installed on the host machine.
