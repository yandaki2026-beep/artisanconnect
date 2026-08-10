# ArtisanConnect — Customer User Manual

| Field | Value |
|---|---|
| **Project Name** | ArtisanConnect |
| **Document Title** | Customer User Manual |
| **Document ID** | AC-DOC-016 |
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
| 0.1 | 2026-08-08 | Technical Writer | Initial version covering discovery, booking, dashboards and reviews (Prompt 14) |

---

## 1. Audience and prerequisites

**Audience:** customers using ArtisanConnect to find and book local artisans.

**Prerequisites**

- A modern web browser (Chrome, Edge, Firefox, Safari) or a phone browser.
- A valid email address to register and receive booking/verification emails.
- No software installation is required — the app is a public website
  (installable as a PWA on supporting browsers; see `README.md` "Installing as
  a PWA").

**Roles you may see:** `CUSTOMER` (you), `ARTISAN`, `ADMIN`. This manual covers
the customer journey only. For the other roles see
`docs/17-administrator-manual.md` and `docs/34-artisan-user-manual.md`.

---

## 2. Getting started

### 2.1 Register an account

1. Open the site (live URL — see `README.md`; or `http://localhost:5173` in
   local development).
2. Click **Register** (top navigation).
3. Choose the **Customer** role (default).
4. Fill in: **First name**, **Last name**, **Email**, **Phone** (optional),
   **Password** (8+ characters).
5. Click **Create account / Register**.

You will be asked to verify your email. Look in your inbox for the
verification link (in local development, emails are logged by Mailpit at
`http://localhost:8025`). Click the link to activate your account.

> **Recovery:** forgot your password? Use **Forgot password** on the login
> page — you will receive a reset link by email. Password resets invalidate
> all your existing sessions for security.

### 2.2 Log in / log out

- Log in with your email and password at **Sign in**.
- To log out, use the **Sign out** control in the dashboard. This ends the
  current session and clears the login cookie. (The API also exposes
  `POST /api/v1/auth/logout-all` to end every session; a dedicated UI button
  is not yet available — use **Change password** if your account may be
  compromised, which revokes all sessions.)

### 2.3 Log in as a demo customer

For demonstrations, a seeded account is available:

| Field | Value |
|---|---|
| Email | `customer1@artisanconnect.test` … `customer5@artisanconnect.test` |
| Password | `Password123!` (demo only — rotate before any public exposure) |

---

## 3. Discovering artisans

### 3.1 Home page

The public home page shows a search hero, category tiles and a few featured
(verified) artisans. Browse categories without logging in.

### 3.2 Search and filters (`/browse`)

The Browse page runs **server-side search** — results load fast even for many
profiles. Use the filter panel to narrow results:

- **Keyword** (`q`) — free text across artisan name, business name, bio,
  category and skill.
- **Category** and **skill**.
- **State** and **city** (service areas served by the artisan).
- **Minimum rating**, **verified only**, **availability**.
- **Experience range** and **minimum-charge (price) range**.
- **Sort** — relevance, rating, reviews, experience, newest.
- **Pagination** — use page controls; the page never loads every artisan.

### 3.3 Artisan profile page (`/artisans/:id`)

Click any artisan card or search result to open their public profile:

- Business name, verified badge, short bio, photo/avatar, skills chips.
- Portfolio images (when uploaded).
- Service areas (states/cities served), experience, minimum charge.
- Reviews, aggregate rating and star-distribution chart.
- **Request this artisan** button (requires login).

> Profiles that are incomplete or whose account is suspended are never shown in
> search (server-enforced eligibility rule).

---

## 4. Booking an artisan

### 4.1 Starting a request

1. From an artisan profile, click **Request this artisan**.
   (You may also open the booking wizard directly from the customer dashboard.)
2. You are taken to the booking request form
   (`/app/customer/bookings/new`).

### 4.2 Filling the request form

The form asks for:

| Field | Notes |
|---|---|
| **Artisan** | pre-selected when arriving from a profile |
| **Describe the work** | short description, e.g. "Fix a leaking kitchen tap" |
| **Preferred date and time** | a future date/time |
| **Estimated cost (₦)** | whole naira, your estimate of the job cost |
| **Notes (optional)** | any extra detail |
| **Street address** | service location (min 3 characters) |
| **State** and **City** | required for service-area matching |
| **Postal code (optional)** | |

3. Click **Send booking request**.

**Expected result:** the request is created with status **PENDING** and you are
returned to the customer dashboard with a confirmation message.

> **Validation:** required fields are enforced; invalid dates or a blank
> address are rejected with inline messages. You cannot book yourself or an
> unavailable/inactive/incomplete artisan (server rules).

### 4.3 What happens next

- The artisan sees your request in their **Pending queue**.
- The artisan may **Accept** or **Reject** it. Rejections include a reason.
- Either party can **Cancel** a pending booking.
- Once accepted, the artisan can **Start** the job; after work you can move it
  to **Completed**.

### 4.4 Booking statuses you will see

| Status | Meaning |
|---|---|
| `PENDING` | request sent, awaiting artisan action |
| `ACCEPTED` | artisan agreed to the job |
| `REJECTED` | artisan declined (reason shown) |
| `CANCELLED` | cancelled by you or the artisan |
| `IN_PROGRESS` | job started |
| `COMPLETED` | work finished |
| `DISPUTED` | issue raised (within 48h of completion, or during progress) |

Every status change is recorded in a **history timeline** visible in the
booking detail view.

### 4.5 Managing bookings from the dashboard

- The **Bookings** tab lists your bookings with status, cost, address and
  action buttons.
- Expand a booking to see the **history timeline**.
- Customers can **cancel** pending/accepted bookings and **dispute**
  in-progress or recently-completed bookings (48-hour window after completion).

---

## 5. The customer dashboard (`/app/customer`)

| Tab | What you can do |
|---|---|
| **Overview** | your profile summary, booking status counts, review reminders, recent bookings and notifications (unread count) |
| **Bookings** | full list + booking detail/history, start a new booking |
| **Profile** | update your name/phone, request email verification |

### 5.1 Notifications

- The dashboard shows a notifications panel with an **unread count**.
- Mark individual notifications read, or **mark all read**.
- Notifications are triggered by booking transitions (e.g. "Booking X was
  accepted").

---

## 6. Reviews and ratings

### 6.1 Submitting a review

After a booking is **COMPLETED**, you can review the artisan:

1. From the customer dashboard, find the completed booking and follow the
   review prompt (or go to the artisan profile → reviews).
2. Give a **star rating (1–5)** and write a comment (**at least 10
   characters**).
3. Submit.

**Rules:**

- Only the customer of a completed booking may review it (one review per
  booking).
- Ratings must be whole numbers 1–5.
- You can **edit** your review within the configured edit window (see admin
  Settings; default value configurable via `REVIEW_EDIT_WINDOW_HOURS`).
- Reviews count toward the artisan's public aggregate rating; hidden
  (moderated) reviews are excluded from aggregates and the public list.

### 6.2 Viewing reviews

Public artisan profiles show visible reviews, the aggregate rating and a star
distribution chart — no login required.

---

## 7. Installing the app as a PWA

1. Open the deployed site (or `http://localhost:5173`) in Chrome/Edge.
2. Use the browser's install icon / menu → **Install app / Add to Home
   Screen**.
3. Launch from the home screen: the app opens standalone and keeps an offline
   shell. Public pages load even without a connection; booking data always
   requires the API.

---

## 8. Troubleshooting

| Problem | Likely cause / action |
|---|---|
| Cannot log in | Wrong credentials; use **Forgot password**. |
| Booking request button missing | You are not logged in as a customer — log in first. |
| Search returns no results | Broaden filters (remove city/rating/price), or the artisan is not eligible (incomplete/suspended). |
| Email verification link not received | Check spam; in local dev read it from Mailpit (`:8025`); use **Resend verification**. |
| Cannot review a booking | Review is only allowed for YOUR completed booking; one per booking; comment ≥ 10 characters. |
| Page looks blank offline | Offline fallback covers the app shell and public pages; API traffic is never cached (security). |

---

## 9. Security notes for customers

- Use a strong password; never share it.
- The refresh/login cookie is `HttpOnly` and cannot be read by scripts.
- ArtisanConnect never asks for payment credentials in this release (payments
  are out of scope); treat any off-platform request for payment as suspicious.
- Report a compromised account by using **change password** and/or contacting
  the administrator (see `docs/24-client-handover-checklist.md` for the
  handover contact).

---

*End of Customer User Manual*
