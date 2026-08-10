# ArtisanConnect — Artisan User Manual

| Field | Value |
|---|---|
| **Project Name** | ArtisanConnect |
| **Document Title** | Artisan User Manual |
| **Document ID** | AC-DOC-034 |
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
| 0.1 | 2026-08-08 | Technical Writer | Initial version covering onboarding, profile, verification, portfolio, bookings and the artisan dashboard (Prompt 14) |

---

## 1. Audience and prerequisites

**Audience:** artisans using ArtisanConnect to build a public profile, receive
booking requests and manage jobs.

**Prerequisites**

- A browser (desktop or phone).
- A valid email address.
- The role you register with must be **Artisan**.

> The customer UX is documented in `docs/16-user-manual.md`; the administrator
> console in `docs/17-administrator-manual.md`. This manual is the artisan
> counterpart, including the **verification** process unique to artisans.

---

## 2. Registering as an artisan

1. From the home page choose **Register** and select the **Artisan** role.
2. Provide **First name**, **Last name**, **Email**, **Phone** (optional),
   **Password** (8+ chars), and — for artisan accounts — **Business name** and
   **bio** (short description).
3. Submit and verify your email from the link you receive.

Once logged in, you land on the artisan dashboard (`/app/artisan`), which has
three tabs: **Overview · Bookings · Profile**.

> Demo artisan for demonstrations: `artisan1@artisanconnect.test` / `Password123!`
> (artisans 1–10 exist in seed data; rotate the demo password before any public exposure).

---

## 3. Completing your profile (onboarding)

A partially-filled profile appears in search; only profiles marked as
**onboarding completed** are shown to customers, so complete your profile.

From the **Profile** tab update:

- **Business name**
- **Phone**
- **Bio** (describe your trade, experience, service commitments)
- **Hourly rate (₦)** and **Minimum charge (₦)**
- **Years of experience**, availability, preferred contact, primary/secondary
  **category** and **skills**, city/state **service areas**
- **Portfolio images** (uploaded media; magic-byte validated — PDF/GIF/scripts
  are rejected for images)

Use the **completeness meter** on the Overview tab: it shows
`completed/​total` fields and what remains (e.g. upload an avatar, add a
portfolio item, set availability, finish verification).

> Uploads use the local storage adapter and are served through a controlled
> media route. If a portfolio image fails to render, first re-upload it. In
> ships-ephemeral cloud deployments, images can be lost on redeploy (see
> `docs/15-operations-and-maintenance.md` RSK-008).

---

## 4. Verification (your verified badge)

Verification builds customer trust. Unverified, pending, and rejected states
are shown as a status badge on your profile.

1. From the **Overview** tab, use the verification card **Submit verification
   request**.
2. Provide the required information and **upload verification documents**
   (ID, etc.). These are stored in a private namespace — **never** served
   publicly.
3. The request is recorded as **PENDING_REVIEW** for an administrator.
4. The admin approves or rejects.

| Status | Meaning |
|---|---|
| `NOT_SUBMITTED` | you have never submitted |
| `PENDING_REVIEW` | under review |
| `APPROVED` | verified badge shown |
| `REJECTED` | you see the reason and can re-submit |

Verification documents are accessible only to you (owner) and to admins — never
to other customers.

---

## 5. Availability

An **availability toggle** on the Overview tab sets your current state:

- **AVAILABLE** — you appear in search results; customers can book you.
- **UNAVAILABLE** — you are hidden from search results and customers cannot
  create bookings for you. Existing bookings continue normally.

Set yourself unavailable (with optionally a planned return) when you're not
accepting new work; remember to switch back when you are.

---

## 6. Managing bookings

### 6.1 The pending queue

The **Bookings** tab shows the **Pending queue** — new requests customers sent
you. Each row shows the customer, the job description, preferred time,
estimated cost and service address, and the history timeline.

### 6.2 Accept / reject

- **Accept** takes the booking to `ACCEPTED`. You are committing to the job.
- **Reject** moves it to `REJECTED` **and requires a written reason ≥ 10
  characters** (422 if missing).

### 6.3 Working the job

Allowed transitions you can drive (as an artisan):

- `ACCEPTED` → **Start** → `IN_PROGRESS`
- `ACCEPTED` → **Cancel** (reason required)
- `IN_PROGRESS` → **Complete** → `COMPLETED`
- `IN_PROGRESS` → **Dispute** → `DISPUTED`

Every transition writes a **history event** (who + when) and notifies the
customer. You cannot skip steps or jump statuses — the backend enforces the
allowed graph (no unrestricted updates).

### 6.4 After completion

The customer may leave a review (one per booking, 1–5 stars, comment ≥ 10
chars). Reviews affect your aggregate **average rating**, which is
recalculated from visible reviews in the same transaction. Respond to feedback
by reviewing the profile; complaints can be disputed within the 48-hour window.

---

## 7. Earnings and performance

The artisan **Overview** tab shows your business metrics:

- **Pending queue** — number of requests awaiting your action.
- **Total earnings** — sum of completed-job estimates.
- **Average rating** and **reviews count**.
- **Profile completeness** count.
- **Verification status** card.

Keep your availability and prices current — the dashboard reads the same
backend data your public profile publishes.

---

## 8. Notifications

- Unread notification count is shown on the dashboard (in the notifications
  panel).
- Booking transitions generate notifications (e.g. "new request",
  "customer cancelled", "booking completed").
- Mark individual or all notifications read.

---

## 9. Troubleshooting

| Problem | Likely cause / action |
|---|---|
| Not appearing in search results | Profile incomplete (`onboardingCompleted=false`) or unavailable; finish the Profile tab and set AVAILABLE. |
| Cannot accept a booking | Booking may already be cancelled/completed by the customer; refresh the list. |
| Verification stuck on PENDING_REVIEW | No admin has reviewed yet; verify with the admin (see `docs/17-administrator-manual.md`). |
| Reject/cancel rejected by server | A reason ≥ 10 chars is required for rejection and artisan-initiated cancellation. |
| Portfolio image broken | Re-upload; on ephemeral cloud storage the file may have been lost (see `docs/15-operations-and-maintenance.md`). |
| Login loop after reload | The app restores the session with the refresh cookie; hard reloads work if the cookie is present. If it still fails, log in again. |

---

## 10. Security notes for artisans

- Never share your login or the admin's contact.
- Upload only genuine documents to verification; rejected submissions keep
  your history.
- Do not store the refresh token (`HttpOnly` cookie over HTTPS); the frontend
  never places it in `localStorage`.
- Report suspicious payment-off-platform requests; payments are out of scope in
  this release.

---

*End of Artisan User Manual*