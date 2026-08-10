# ArtisanConnect — Administrator Manual

| Field | Value |
|---|---|
| **Project Name** | ArtisanConnect |
| **Document Title** | Administrator Manual |
| **Document ID** | AC-DOC-017 |
| **Version** | 0.1 |
| **Status** | Draft |
| **Prepared By** | Technical Writer |
| **Reviewed By** | — |
| **Approved By** | — |
| **Date Created** | 2026-08-08 |
| **Confidentiality** | Internal |

---

## Revision History

| Version | Date | Author | Description |
|---|---|---|---|
| 0.1 | 2026-08-08 | Technical Writer | Initial version covering the admin console, moderation, users, taxonomy, audit and settings (Prompt 14) |

---

## 1. Audience and prerequisites

**Audience:** platform administrators who moderate users, reviews, artisan
verifications, categories/skills and application settings.

**Prerequisites**

- An account with the **ADMIN** role.
- Understand the customer (16) and artisan (34) journeys; this manual covers
  only the admin surface.

> The admin console requires the `ADMIN` role; access is enforced server-side
> (`requireRoles(['ADMIN'])`) on every admin endpoint, not just hidden in the
> UI.

**Demo admin:** `admin@artisanconnect.test` / `Password123!` (rotate before any
production exposure).

---

## 2. Signing in

1. Go to the login page and sign in with the admin account.
2. The dashboards app redirects to `/app/admin`.

**What if you can't?** The account must be active; a suspended admin cannot log
in (`403`/invalid credentials). Request reactivation from another admin, or
from the deployment operator via the DB.

---

## 3. The admin dashboard (`/app/admin`)

The console has tabs:

| Tab | Purpose |
|---|---|
| **Overview** | platform stats cards |
| **Users** | user list, search/filter, suspend/reactivate |
| **Verifications** | artisan verification requests, approve/reject |
| **Reviews** | review list, hide/unhide for policy violations |
| **Categories** | category and skill management (create/edit/activate) |
| **Audit log** | audit trail of admin and user actions |
| **Settings** | application settings (e.g. review edit window) |

Every destructive or administrative action is written to the **audit log** with
timestamp, actor and details.

---

## 3. Overview

The Overview tab shows aggregate statistics: total users, artisans, bookings,
reviews, and related counts (data from `GET /api/v1/admin/stats`). Use these
for a high-level health check before deeper investigation.

---

## 4. Users

- **List** shows User, Role, Status, Verified, Created and Actions columns,
  with search/filter.
- **Suspend** — immediately disables an account. The user can no longer log in,
  book, review, or appear in search.
- **Reactivate** — restore a suspended account.
- Guards: you cannot suspend yourself or another admin; the backend returns
  `403` for those. Suspension/activation is audited.

> Suspended users cannot act on bookings they participate in; the bookings
> themselves remain in the database (see `docs/10-api-specification.md` for
> exact scope).

---

## 5. Verifications

Artisans submit a verification request (with uploaded documents) from their
profile. Admins review them here.

1. Open the **Verifications** tab; rows show the artisan, submission date,
   documents, status and actions.
2. **View** the submission details and the uploaded documents (documents are
   loaded only for the artisan and admins).
3. **Approve** → the artisan shows a verified badge; status becomes
   `APPROVED`.
4. **Reject** → a **reason is required** (the UI enforces it) before the
   request can be rejected; status becomes `REJECTED` and the artisan can
   resubmit.

Statuses: `NOT_SUBMITTED` (not yet requested), `PENDING_REVIEW`, `APPROVED`,
`REJECTED`.

> Verification documents are stored in a private namespace and streamed only
> to the owner/admin; they are never returned by the public media route.

---

## 6. Reviews (moderation)

- The **Reviews** tab lists reviews with customer, artisan, rating, comment
  and visibility status.
- **Hide** a policy-violating review: it is kept in history but excluded from
  the public review list and from the artisan's aggregate rating.
- **Unhide** restores it to public view and re-includes it in aggregates.

> Rating aggregates (`averageRating`, `totalReviews`) are recalculated **in the
> same transaction** whenever a review is created, edited, hidden or unhidden.

---

## 7. Categories and skills

- **Create** a new category (name, optional parent/icon).
- **Edit** existing categories; **activate/deactivate** (inactive categories
  are hidden from the customer-facing lists and search filters).
- Manage **skills** under each category: create, edit, deactivate.

> Changes are immediately visible to customers; verify the search/category
> pages afterwards if a category disappears unexpectedly.

---

## 8. Audit log

The **Audit log** tab shows a paginated trail: time, action, actor, and
details, with filters. One audit row is written for each admin action (and
significant user actions such as booking transitions or review edits).
Support can correlate a user complaint to an entry via the `x-correlation-id`
of an HTTP request.

---

## 9. Settings

The **Settings** tab lets authorised maintainers tune application settings,
e.g. the **review edit window** (`REVIEW_EDIT_WINDOW_HOURS`) — how long after
submitting a review the customer may edit it.

Sensible defaults are seeded. Changing a value affects all users immediately.

---

## 10. Troubleshooting

| Problem | Likely cause / action |
|---|---|
| Can't reach admin tabs | Role is not ADMIN; suspended account; check DB role before opening an issue. |
| Reject verification button disabled | A reject reason must first be provided. |
| User can log in after suspension | Propagation lag? Suspension checks run in `authenticate`; ask the user to reload and re-login, or verify by `GET /api/v1/admin/users/:id`. |
| Review appears in rating after hiding | Wait a refresh or confirm visibility; aggregates recompute in the same transaction as the hide — if still wrong, contact the developer. |
| Audit log empty | Only audited actions appear; non-admin reads are not audited. |

---

## 11. Security notes for admins

- Guard the admin account carefully: it can suspend accounts and hide reviews.
- Never share `admin` credentials; use the demo-admin rotation on real
  deployments.
- Admin actions are audited — a single admin account should never be reused
  across many people.
- Report or rotate secrets per `docs/24-client-handover-checklist.md`.

---

*End of Administrator Manual*