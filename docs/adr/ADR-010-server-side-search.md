# ADR-010: Server-side Artisan Search with Allowlisted Relevance

| Field | Value |
|---|---|
| **Status** | Accepted |
| **Date** | 2026-08-07 |
| **Owners** | Technical Lead |
| **Related** | FR-SRCH-004..012, FR-SRCH-013, RULE-ART-001, DEC-006 |

## Context

Discovery must let visitors filter artisans by keyword, category, skill, state,
city, rating, verification, availability, experience and price, sort by a small
allowlisted set, and paginate — without loading the entire artisan table into
the browser. Requests can be slow or expensive if sorting/filtering is unsorted
or unindexed.

## Decision

- Perform all filtering, ranking and pagination **server-side** through a single
  service (`discovery.service.ts`) using Prisma against PostgreSQL.
- Expose validated query parsing via Zod on `GET /api/v1/search/artisans`;
  reject unknown `sort`, invalid ranges and inverted bounds with `400`.
- Allowlist sorting: `relevance`, `rating`, `reviews`, `experience`, `newest`.
  Relevance is defined transparently as `isVerified desc → averageRating desc →
  totalReviews desc → createdAt desc`, with the keyword matched
  case-insensitively across name, business name, bio, category and skill; the
  effective rule is echoed back as `sortApplied`.
- Preserve hard eligibility (RULE-ART-001 + privacy): only
  `onboardingCompleted` profiles whose user is active are returned, and only
  public fields are exposed.
- Add `@@index` directives on every filter/sort field so predicates execute
  against database indexes.

## Consequences

- The client never downloads the full artisan list; it receives only `limit`
  rows plus pagination metadata.
- Expensive or injected `ORDER BY` clauses are impossible because sorting is a
  fixed enum.
- Query shape is transparent and documented in the API specification.
- A single regex / OR keyword predicate is implemented in Prisma today; a
  dedicated full-text (e.g. PostgreSQL `tsvector`) ranking can be swapped in
  behind the same service boundary if relevance quality needs increase.