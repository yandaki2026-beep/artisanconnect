# ADR-003: PostgreSQL and Prisma ORM

| Field | Value |
|---|---|
| **Status** | Approved |
| **Date** | 2026-08-02 |
| **Authors** | Technical Lead |

## Context
The platform requires strong data integrity for the booking lifecycle, financial values (rates), and user relationships.

## Decision
We will use PostgreSQL as the relational database and Prisma as the Object-Relational Mapper (ORM).

## Rationale
- **PostgreSQL**: Industry-standard, highly reliable relational database. Supports advanced data types, JSONB (if needed for future extensions), and strict ACID compliance, which is critical for the booking audit trail.
- **Prisma**: Provides a highly developer-friendly, type-safe database client. The `schema.prisma` file serves as a single source of truth for the data model.
- **Migrations**: Prisma Migrate handles schema evolution safely.

## Consequences
- Requires a running PostgreSQL instance for development (handled via Docker Compose).
- Prisma query engine adds a small overhead, but provides significant developer productivity gains and type safety guarantees.
