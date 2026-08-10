# ArtisanConnect — API Specification

| Field | Value |
|---|---|
| **Project Name** | ArtisanConnect |
| **Document Title** | API Specification |
| **Document ID** | AC-DOC-010 |
| **Version** | 0.1 |
| **Status** | Draft |
| **Prepared By** | Technical Lead |
| **Reviewed By** | — |
| **Approved By** | — |
| **Date Created** | 2026-08-07 |
| **Date Updated** | 2026-08-07 |
| **Confidentiality** | Internal |

---

## Revision History

| Version | Date | Author | Description |
|---|---|---|---|
| 0.1 | 2026-08-07 | Technical Lead | Initial draft; documents auth, artisan onboarding/verification and server-side discovery |

---

## 1. Purpose

This specification describes the HTTP contract of the ArtisanConnect API
(version `v1`), base path `/api/v1`. It is a live reference aligned with the
implemented code, not a design preview. This edition focuses on **server-side
artisan Search, Filtering & Discovery** (Prompt 7) and lists the supporting
endpoints delivered earlier.

## 2. Conventions

- All responses are JSON. Success envelopes use `{ "data": ... }`; errors use
  `{ "error": { "message": string, "code": string } }`.
- Timestamps are ISO-8601. Money is in minor units (kobo) unless stated.
- Protected routes require `Authorization: Bearer <accessToken>`.
- Query parameters are validated with Zod; invalid values return `400`.

## 3. Public discovery endpoints

### 3.1 `GET /api/v1/search/artisans`

Server-side, paginated artisan search and filtering.

**Query parameters**

| Param | Type | Constraints | Meaning |
|---|---|---|---|
| `q` | string | ≤100 chars | free-text across name, business name, bio, category, skill |
| `categoryId` | uuid | – | must be one of the artisan's categories |
| `skillId` | uuid | – | must be one of the artisan's skills |
| `stateId` | uuid | – | artisan serves a city in this state |
| `cityId` | uuid | – | artisan serves this city |
| `minRating` | number | 0–5 | `averageRating >=` |
| `verified` | `true`\|`false` | – | verified-only or unverified-only |
| `availability` | `AVAILABLE`\|`UNAVAILABLE` | – | current availability |
| `minExperience` | int | 0–60 | minimum years of experience |
| `maxExperience` | int | 0–60 | maximum years of experience |
| `minCharge` | int | ≥0 | minimum minimum-charge (price floor) |
| `maxCharge` | int | ≥0 | maximum minimum-charge (price ceiling) |
| `sort` | enum | `relevance` | `relevance`\|`rating`\|`reviews`\|`experience`\|`newest` |
| `page` | int | 1 | 1-based page |
| `limit` | int | 20 | 1–50 |

**Eligibility rule.** Only profiles with `onboardingCompleted = true` **and**
`user.isActive = true` are returned. Suspended, deactivated and incomplete
profiles are always hidden (RULE-ART-001).

**Validation-linked rejects (400):**
- unknown `sort` value;
- `page = 0`, `limit > 50` (or `limit < 1`);
- `minRating` outside 0–5;
- non-uuid `categoryId`/`skillId`/`stateId`/`cityId`;
- `minCharge > maxCharge` or `minExperience > maxExperience`.

**Relevance rationale.** `relevance` orders by `isVerified desc →
averageRating desc → totalReviews desc → createdAt desc`, with the keyword
matched case-insensitively across name, business name, bio, category and skill.
`sortApplied` echoes this to the client for transparency.

**200 response shape**

```json
{
  "data": {
    "items": [ ...DiscoveryItem ],
    "sortApplied": "sort=rating",
    "pagination": { "page": 1, "limit": 20, "total": 3, "totalPages": 1, "hasNextPage": false }
  }
}
```

`items[].` object exposes only public fields: `id`, `firstName`, `lastName`,
`businessName`, `tagline` (bio), `avatarUrl`, `hourlyRate`, `minimumCharge`,
`maxChargeRate`, `yearsOfExperience`, `isVerified`, `averageRating`,
`totalReviews`, `availability`, `category`, `skills`, `serviceAreas`. Private
fields (phone, email, userId, preferredContact) are never returned.

### 3.2 `GET /api/v1/categories`

Lists all categories with their skills (ordered). Public.

### 3.3 `GET /api/v1/locations`

Lists all states with their cities (ordered). Public. Powers State → City
filter controls. The taxonomy covers all 36 Nigerian states, the FCT and every
Local Government Area (768 LGAs).

### 3.3.1 `GET /api/v1/locations/states`

Lists all states only (`id`, `name`), sorted alphabetically. Public. Powers
the cascading `LocationSelector` without downloading the full LGA set
(unlike `GET /api/v1/locations`).

### 3.3.2 `GET /api/v1/locations/states/:stateId/lgas`

Lists the LGAs for a given state (`id`, `name`), sorted alphabetically.
Public. Returns `404 NOT_FOUND` for an unknown state id and `400
VALIDATION_ERROR` for a malformed UUID. The cascading `LocationSelector`
calls this per selected state.

### 3.4 `GET /api/v1/artisans`, `GET /api/v1/artisans/:id`

Public artisan summaries and public detail profile (bio, skills, portfolio).
Only active accounts are returned.

## 4. Search & discovery architecture

- **Backend**, not browser: filtering, ranking and pagination are computed in
  PostgreSQL via Prisma; the frontend only receives the page requested.
- **Indexed fields** carry `@@index` directives so filter and sort predicates
  execute against database indexes (see `apps/api/prisma/schema.prisma`).
- **Allowlisted sort** — `sort` is coerced through a fixed enum; invalid values
  are rejected, preventing arbitrary/expensive ORDER BY clauses.
- **No loading the full record set** — `findMany` uses `skip`/`take` and
  `count` for totals; the browser never receives more than `limit` rows.

## 5. Earlier endpoints (for reference)

### 5.1 Authentication — `/api/v1/auth`

| Method | Path | Auth | Purpose |
|---|---|---|---|
| POST | `/register/customer` | – | register customer |
| POST | `/register/artisan` | – | register artisan |
| POST | `/login` | – | login (sets refresh cookie) |
| POST | `/refresh` | cookie | rotate access token |
| POST | `/logout` | cookie | end current session |
| POST | `/logout-all` | Bearer | end all sessions |
| GET | `/me` | Bearer | current user |
| POST | `/send-verification` | Bearer | re-send verify email |
| POST | `/verify-email` | – | confirm email token |
| POST | `/forgot-password` | – | send reset link |
| POST | `/reset-password` | – | set new password |
| POST | `/change-password` | Bearer | change password |

### 5.2 Artisan profile, uploads & verification

| Method | Path | Auth | Purpose |
|---|---|---|---|
| GET | `/api/v1/artisan/me` | ARTISAN | own full profile |
| PATCH | `/api/v1/artisan/profile` | ARTISAN | update onboarding fields |
| POST | `/api/v1/artisan/avatar` | ARTISAN | upload avatar (multipart) |
| GET | `/api/v1/artisan/portfolio` | ARTISAN | list own portfolio |
| POST | `/api/v1/artisan/portfolio` | ARTISAN | add portfolio item (+image) |
| DELETE | `/api/v1/artisan/portfolio/:id` | ARTISAN | delete portfolio item |
| PATCH | `/api/v1/artisan/availability` | ARTISAN | set availability |
| GET | `/api/v1/artisan/verification` | ARTISAN | own verification status |
| POST | `/api/v1/artisan/verification/submit` | ARTISAN | submit documents |
| GET | `/api/v1/admin/verifications` | ADMIN | list verification requests |
| GET | `/api/v1/admin/verifications/:id` | ADMIN | verification detail |

### 5.3 Media

| Method | Path | Auth | Purpose |
|---|---|---|---|
| GET | `/api/v1/media/:folder/:file` | – | public avatar/portfolio images |
| GET | `/api/v1/artisan/verification-documents/:id` | ARTISAN(owner) | private doc stream |
| GET | `/api/v1/admin/verification-documents/:id` | ADMIN | private doc stream |

## 6. Reviews & ratings

| Method | Path | Auth | Purpose |
|---|---|---|---|
| GET | `/api/v1/artisans/:id/reviews` | – | visible reviews + aggregate + star distribution |
| POST | `/api/v1/reviews` | CUSTOMER | submit review for own COMPLETED booking (rating 1–5, comment ≥ 10 chars) |
| PUT | `/api/v1/reviews/:id` | CUSTOMER(owner) | edit own review inside the review-edit window |

## 7. Administration

| Method | Path | Auth | Purpose |
|---|---|---|---|
| GET | `/api/v1/admin/stats` | ADMIN | platform summary counts |
| GET | `/api/v1/admin/users` | ADMIN | paginated users (role/status/search filters) |
| GET | `/api/v1/admin/users/:id` | ADMIN | full user profile (no secrets) |
| POST | `/api/v1/admin/users/:id/suspend` | ADMIN | suspend account |
| POST | `/api/v1/admin/users/:id/reactivate` | ADMIN | reactivate account |
| GET/POST | `/api/v1/admin/categories` | ADMIN | list/create categories (category list includes nested skills) |
| PATCH | `/api/v1/admin/categories/:id` | ADMIN | edit category |
| POST | `/api/v1/admin/skills` | ADMIN | create skill |
| PATCH | `/api/v1/admin/skills/:id` | ADMIN | edit/deactivate skill |
| GET | `/api/v1/admin/reviews` | ADMIN | reviews (visible/hidden filter) |
| POST | `/api/v1/admin/reviews/:id/hide` | ADMIN | hide policy-violating review |
| POST | `/api/v1/admin/reviews/:id/unhide` | ADMIN | restore review |
| GET | `/api/v1/admin/audit` | ADMIN | paginated audit log |
| GET/PATCH | `/api/v1/admin/settings` | ADMIN | read/update settings |

## 8. Error codes

`VALIDATION_ERROR` (400), `UNAUTHORIZED` (401), `FORBIDDEN` (403),
`NOT_FOUND` (404), `CONFLICT` (409), `INVALID_CREDENTIALS`,
`EMAIL_IN_USE`, `TOKEN_EXPIRED`, `INTERNAL` (500).

---

*End of API Specification*