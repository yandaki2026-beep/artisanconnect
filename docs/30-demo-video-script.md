# ArtisanConnect — Demo Video Script (target 2:30)

| Field | Value |
|---|---|
| **Document ID** | AC-DOC-030 |
| **Title** | Demo Video Script |
| **Version** | 0.1 |
| **Status** | Draft |
| **Date Created** | 2026-08-08 |

---

## 1. Purpose

A frame-by-frame script for the 2–3 minute demonstration of ArtisanConnect.
The rehearsal target is **2:30 (150 s)**. Every segment lists timestamp, screen
action, narration, expected visible result, a backup step, and the demo account
used. Read the narration at a calm pace; trim or expand the "extra" lines marked
*(optional)* to land close to 2:30.

Demo accounts (password for all: `Password123!`):

| Role | Email |
|---|---|
| Customer | `customer1@artisanconnect.test` |
| Artisan | `artisan1@artisanconnect.test` |
| Admin | `admin@artisanconnect.test` |

> Recording tips: pre-seed the DB; disable OS notifications; record at
> 1920×1080; save all three login screens as ready tabs so switching roles is a
> button click, not a form.

---

## 2. Script

### Seg 1 — Intro (0:00–0:12, 12s)

- **Screen:** project home page (hero + featured artisans) on the deployed site.
- **Narration:** "ArtisanConnect is a finder and booking platform created by Mustapha Ibrahim that connects
  people with trusted Nigerian artisans — designed to bring an informal
  workforce online with fair, reviewable hiring."
- **Expected visible result:** hero copy, search bar, category cards.
- **Backup if offline:** local build at `http://localhost:5173`.
- **Account:** none (public page).

### Seg 2 — Home & search (0:12–0:27, 15s)
- **Screen:** type a trade (e.g. "plumber") into the search hero and submit.
- **Narration:** "Search is server-side — filtered by location, trade, rating,
  price and availability — so even thousands of profiles stay fast."
- **Expected:** lands on `/browse?q=plumber` with a results grid and filter
  sidebar (categories, state/city, min rating, price range).
- **Backup:** use an artisan's category tile from home instead of free-text.
- **Account:** none (public page).

### Seg 3 — Discovery & profile (0:27–0:45, 18s)
- **Screen:** open a verified plumber's public profile from the results.
- **Narration:** "Each artisan gets a professional profile — verified badge,
  bio, skills, portfolio photos, service areas, transparent reviews." — *extra:
  "Ratings are recalculated from visible reviews only."*
- **Expected:** profile page with heading = business name, short bio, skills
  chips, portfolio images, star distribution and citations.
- **Backup:** open any profile; if empty, drill into `/artisans/{id}` directly.
- **Account:** none (public page; reviews visible without login).

### Seg 4 — Customer booking (0:45–1:03, 18s)
- **Screen:** staying on profile, click "Request this artisan" →
  `/app/customer/bookings/new?artisanId=…` (login as customer).
- **Narration:** "A customer books through a guided wizard — the artisan, the
  job description, a preferred slot, an estimate and a service address."
- **Expected:** request form prefilled with the artisan; on submit, dashboard
  shows the booking as **pending** in the customer's tab.
- **Backup:** use `/app/customer/bookings/new` and pick the artisan from a list.
- **Account:** `customer1@artisanconnect.test`.

### Seg 5 — Artisan lifecycle (1:03–1:23, 20s)
- **Screen:** switch to artisan session → artisan dashboard, pending queue.
- **Narration:** "The artisan sees the pending request, accepts it, and moves
  the job through a controlled lifecycle — accept, start, complete — each step
  recorded with who and when."
- **Expected:** the new booking visible in the pending queue; click → Accept;
  status becomes accepted then in-progress, then complete (optional secondary
  click).
- **Backup:** artisan `Artisan 1` has other seeded bookings to transition.
- **Account:** `artisan1@artisanconnect.test`.

### Seg 6 — Review & trust (1:18–1:36, 18s)
- **Screen:** from the artisan dashboard, navigate to a public artisan profile and
  the reviews section.
- **Narration:** "Customers review only after the job is completed — one review
  per booking, with aggregate re-scoring. A review rail keeps the value
  software-backed." — *extra: "Moderators can hide policy-violating reviews."*
- **Expected:** reviews section with rating stars and comment; stars tally.
- **Backup:** use `/artisans/1` which ships seeded reviews.
- **Account:** `customer1@artisanconnect.test` (read-only view works logged out).

### Seg 7 — Admin (1:36–1:52, 16s)
- **Screen:** `/app/admin` — overview stats, users, reviews, categories,
  audit log.
- **Narration:** "The admin console gives a live view of the platform —
  users, reviews, taxonomy and a full audit trail of admin actions."
- **Expected:** admin Overview cards; the Users and Audit tables filterable.
- **Backup:** the Users tab renders seed users even on non-admin mistake — but
  the tab is role-gated, so stay logged in as the admin.
- **Account:** `admin@artisanconnect.test`.

### Seg 8 — Technology & impact (1:52–2:18, 26s)
- **Screen:** full-screen home page again + a static code/badge overlay
  (React & Vite, Express & Prisma, PostgreSQL, PWA).
- **Narration:** "Built as an installable PWA on a secure, JWT-based API with
  rotating refresh tokens, server-side rules and full test coverage — an
  inclusive digital marketplace designed for local economic empowerment."
- **Expected:** near-silent static shot with the wordmark and stack badges.
- **Backup:** skip overlays; keep recording the live Verified-artisans shelf.
- **Account:** none.

### Seg 9 — Outro / links (2:18–2:30, 12s)
- **Screen:** end card with the live URL, repository, video icons.
- **Narration:** "Explore the live build — and thanks for watching."
- **Expected:** a static end card.
- **Backup:** hold the card and let countdown export handle the tail.
- **Account:** none.

---

## 3. Recording checklist

- [ ] Environment ready (deployed URL reachable; DB seeded; two browser profiles
      for customer/artisan, one for admin — or a quick re-login).
- [ ] Viewport 1920×1080, record in full-screen; a phone frame for the PWA
      sequence is optional.
- [ ] Scroll smoothly; resize nothing mid-roll.
- [ ] Narrate plainly and slowly; verify audio levels; no background noise.
- [ ] Confirm the live URL and GitHub link both load before the outro.
- [ ] Record a backup take of the booking lifecycle (Segments 4–5).
- [ ] Captions/subtitles added; video exported to mp4 (H.264), ≤ ~2:30.

## 4. Final-submission checklist

- [ ] Live Build URL populated (must be reachable at submission time).
- [ ] GitHub repository URL populated (public or private-with-approval).
- [ ] Demo video uploaded and link testable (public access).
- [ ] Both non-technical and technical narratives match `docs/31` §3.
- [ ] Theme statement within 100–180 words (`docs/31` §2.3).
- [ ] No passwords, `.env` files, tokens or private apps shown in the video,
      screenshots or links.
- [ ] `docs/25-sd06-compliance-report.md` reflects final statuses.

---

*End of Demo Video Script*