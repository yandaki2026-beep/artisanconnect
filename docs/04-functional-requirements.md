# ArtisanConnect — Functional Requirements

| Field | Value |
|---|---|
| **Project Name** | ArtisanConnect |
| **Document Title** | Functional Requirements |
| **Document ID** | AC-DOC-004 |
| **Version** | 0.1 |
| **Status** | Draft |
| **Prepared By** | Technical Lead |
| **Reviewed By** | — |
| **Approved By** | — |
| **Date Created** | 2026-08-02 |
| **Date Updated** | 2026-08-02 |
| **Confidentiality** | Internal |

---

## Revision History

| Version | Date | Author | Description |
|---|---|---|---|
| 0.1 | 2026-08-02 | Technical Lead | Initial draft — all first-release functional requirements |

---

## Approval

| Role | Name | Signature | Date |
|---|---|---|---|
| Prepared By | Technical Lead | — | — |
| Reviewed By | — | — | — |
| Approved By | — | — | — |

---

## 1. Requirement Classification

Each requirement carries:
- **ID** — Unique identifier following Section 14 of PROMPT 0
- **Description** — What the system must do
- **Priority** — Must Have / Should Have / Could Have
- **Source** — Parent BR or SD-06 item
- **Status** — Not Started / In Progress / Implemented / Verified

---

## 2. Authentication and Account Management (FR-AUTH)

| ID | Description | Priority | Source | Status |
|---|---|---|---|---|
| FR-AUTH-001 | The system must allow a visitor to register as a CUSTOMER by providing first name, last name, email, phone number, and password | Must Have | BR-020 | Implemented |
| FR-AUTH-002 | The system must allow a visitor to register as an ARTISAN by providing first name, last name, email, phone number, and password | Must Have | BR-020 | Implemented |
| FR-AUTH-003 | The system must reject registration if the email address already exists (without revealing the existence to prevent enumeration) | Must Have | BR-070, NFR-SEC-001 | Implemented |
| FR-AUTH-004 | The system must send an email-verification link to a newly registered user | Must Have | BR-051 | Implemented |
| FR-AUTH-005 | The system must enforce a minimum password strength: at least 8 characters, one uppercase letter, one lowercase letter, one digit, and one special character | Must Have | BR-070 | Implemented |
| FR-AUTH-006 | The system must hash all passwords using Argon2id before storage | Must Have | BR-070 | Implemented |
| FR-AUTH-007 | The system must allow a registered user to log in with email and password | Must Have | BR-071 | Implemented |
| FR-AUTH-008 | The system must issue a short-lived JWT access token (maximum 15 minutes) and a long-lived refresh token (7 days) on successful login | Must Have | NFR-SEC-005 | Implemented |
| FR-AUTH-009 | The system must store only the hashed value of the refresh token; the plaintext is never stored | Must Have | NFR-SEC-006 | Implemented |
| FR-AUTH-010 | The system must rotate the refresh token on every use; the previous token is immediately invalidated | Must Have | NFR-SEC-007 | Implemented |
| FR-AUTH-011 | The system must deliver the refresh token via an HTTP-only, Secure, SameSite=Strict cookie | Must Have | NFR-SEC-008 | Implemented |
| FR-AUTH-012 | The system must allow a user to log out of the current session (invalidate the current refresh token) | Must Have | BR-071 | Implemented |
| FR-AUTH-013 | The system must allow a user to log out of all sessions (invalidate all refresh tokens for the user) | Must Have | BR-071 | Implemented |
| FR-AUTH-014 | The system must reject API requests with expired or invalid access tokens with HTTP 401 | Must Have | NFR-SEC-005 | Implemented |
| FR-AUTH-015 | The system must allow a user to request a password-reset email | Must Have | BR-073 | Implemented |
| FR-AUTH-016 | The system must generate a cryptographically random password-reset token valid for 30 minutes, stored hashed | Must Have | NFR-SEC-009 | Implemented |
| FR-AUTH-017 | The system must allow a user to reset their password using a valid unexpired reset token | Must Have | BR-073 | Implemented |
| FR-AUTH-018 | The system must invalidate all existing sessions after a successful password reset | Must Have | NFR-SEC-009 | Implemented |
| FR-AUTH-019 | The system must enforce account-status checks on every authenticated request; SUSPENDED accounts receive HTTP 403 | Must Have | BR-072 | Implemented |
| FR-AUTH-020 | The system must record login attempts and flag consecutive failures for audit | Should Have | NFR-SEC-010 | Partially Implemented |
| FR-AUTH-021 | The system must allow a user to update their profile (name, phone, profile image) | Must Have | BR-021 | Not Started |
| FR-AUTH-022 | The system must allow a user to change their password after verifying the current password | Must Have | BR-073 | Implemented |
| FR-AUTH-023 | The system must apply rate limiting to login, registration, and password-reset endpoints | Must Have | NFR-SEC-011 | Implemented |
| FR-AUTH-024 | The system must send an email notification when a password is successfully changed | Should Have | BR-051 | Not Started |
| FR-AUTH-025 | The system must not reveal whether an email is registered in password-reset responses (anti-enumeration) | Must Have | NFR-SEC-012 | Implemented |

---

## 3. Artisan Profile and Onboarding (FR-ART)

| ID | Description | Priority | Source | Status |
|---|---|---|---|---|
| FR-ART-001 | The system must allow an ARTISAN to complete a structured onboarding process after initial registration | Must Have | BR-020 | Not Started |
| FR-ART-002 | Artisan onboarding must collect: business name, bio, primary category, skills, service areas, rate range (min and max), and profile image | Must Have | BR-021 | Not Started |
| FR-ART-003 | The system must allow an ARTISAN to select a primary trade category from the platform taxonomy | Must Have | BR-021 | Not Started |
| FR-ART-004 | The system must allow an ARTISAN to select multiple skills from within their primary category | Must Have | BR-021 | Not Started |
| FR-ART-005 | The system must allow an ARTISAN to select service areas from the Nigerian state and city taxonomy | Must Have | BR-023 | Not Started |
| FR-ART-006 | The system must allow an ARTISAN to upload a profile image; validate type (JPEG/PNG/WebP) and size (max 5 MB) | Must Have | BR-022 | Not Started |
| FR-ART-007 | The system must allow an ARTISAN to upload portfolio images (max 20 per artisan); validate type and size (max 5 MB each) | Must Have | BR-022 | Not Started |
| FR-ART-008 | The system must allow an ARTISAN to add a caption and description to each portfolio item | Could Have | BR-022 | Not Started |
| FR-ART-009 | The system must allow an ARTISAN to delete portfolio items | Must Have | BR-022 | Not Started |
| FR-ART-010 | The system must display an artisan's verification status (UNVERIFIED, PENDING_REVIEW, VERIFIED, REJECTED) on their public profile | Must Have | BR-013 | Not Started |
| FR-ART-011 | The system must allow an ARTISAN to submit verification documents; documents stored securely and accessible only to the artisan and admins | Must Have | BR-024 | Not Started |
| FR-ART-012 | The system must calculate and store an artisan's average rating from all reviews | Must Have | BR-044 | Not Started |
| FR-ART-013 | The system must allow an ARTISAN to update all editable profile fields at any time | Must Have | BR-021 | Not Started |
| FR-ART-014 | The system must prevent an ARTISAN from viewing another artisan's private management pages | Must Have | BR-072 | Not Started |
| FR-ART-015 | The system must display an artisan's public profile to unauthenticated visitors | Must Have | BR-012 | Not Started |
| FR-ART-016 | The artisan's public profile must display: name, bio, category, skills, service areas, rate range, portfolio images, average rating, review count, and verification badge | Must Have | BR-012 | Not Started |
| FR-ART-017 | The system must allow an ARTISAN to set their availability status (AVAILABLE, UNAVAILABLE) | Should Have | BR-021 | Not Started |

---

## 4. Categories, Skills, and Location Taxonomy (FR-SRCH)

| ID | Description | Priority | Source | Status |
|---|---|---|---|---|
| FR-SRCH-001 | The system must maintain a seeded taxonomy of artisan categories including all 16 categories listed in PROMPT 0 Section 9 | Must Have | BR-010 | Not Started |
| FR-SRCH-002 | The system must maintain skills associated with each category | Must Have | BR-010 | Not Started |
| FR-SRCH-003 | The system must maintain a Nigerian location hierarchy: state → city/LGA | Must Have | BR-011 | Not Started |
| FR-SRCH-004 | The system must allow a visitor or customer to search artisans by category | Must Have | BR-010 | Not Started |
| FR-SRCH-005 | The system must allow a visitor or customer to filter artisan search results by Nigerian state | Must Have | BR-011 | Not Started |
| FR-SRCH-006 | The system must allow a visitor or customer to filter artisan search results by city | Must Have | BR-011 | Not Started |
| FR-SRCH-007 | The system must allow a visitor or customer to filter artisan search results by specific skill | Must Have | BR-010 | Not Started |
| FR-SRCH-008 | The system must allow a visitor or customer to filter artisan search results by minimum star rating | Should Have | BR-014 | Not Started |
| FR-SRCH-009 | The system must allow a visitor or customer to filter artisan search results by availability status | Should Have | FR-ART-017 | Not Started |
| FR-SRCH-010 | The system must display artisan search results with: name, category, location, average rating, and verification badge | Must Have | BR-012 | Not Started |
| FR-SRCH-011 | The system must paginate search results (default 20 per page) | Must Have | BR-003 | Not Started |
| FR-SRCH-012 | The system must allow free-text search across artisan name, bio, and skills | Should Have | BR-010 | Not Started |
| FR-SRCH-013 | The system must sort results by relevance (default), rating, and recency | Should Have | BR-010 | Not Started |
| FR-SRCH-014 | An ADMIN must be able to add, edit, and deactivate categories | Must Have | BR-063 | Not Started |
| FR-SRCH-015 | An ADMIN must be able to add, edit, and deactivate skills within categories | Must Have | BR-063 | Not Started |

---

## 5. Booking (FR-BOOK)

| ID | Description | Priority | Source | Status |
|---|---|---|---|---|
| FR-BOOK-001 | The system must allow an authenticated CUSTOMER to submit a booking request to an artisan | Must Have | BR-030 | Implemented |
| FR-BOOK-002 | A booking request must capture: artisan reference, service description, proposed date and time, service location (address), and optional notes | Must Have | BR-033 | Implemented |
| FR-BOOK-003 | The system must create the booking with initial status PENDING | Must Have | BR-032 | Implemented |
| FR-BOOK-004 | The system must notify the artisan when a new booking request is PENDING | Must Have | BR-050 | Implemented |
| FR-BOOK-005 | The system must allow the ARTISAN to accept a PENDING booking (PENDING → ACCEPTED) | Must Have | BR-031 | Implemented |
| FR-BOOK-006 | The system must allow the ARTISAN to reject a PENDING booking with a reason (PENDING → REJECTED) | Must Have | BR-031 | Implemented |
| FR-BOOK-007 | The system must allow the CUSTOMER to cancel a PENDING booking (PENDING → CANCELLED) | Must Have | BR-031 | Implemented |
| FR-BOOK-008 | The system must allow the CUSTOMER to cancel an ACCEPTED booking (ACCEPTED → CANCELLED) | Must Have | BR-031 | Implemented |
| FR-BOOK-009 | The system must allow the ARTISAN to cancel an ACCEPTED booking with a reason (ACCEPTED → CANCELLED) | Must Have | BR-031 | Implemented |
| FR-BOOK-010 | The system must allow the ARTISAN to mark an ACCEPTED booking as IN_PROGRESS (ACCEPTED → IN_PROGRESS) | Must Have | BR-032 | Implemented |
| FR-BOOK-011 | The system must allow the ARTISAN to mark an IN_PROGRESS booking as COMPLETED (IN_PROGRESS → COMPLETED) | Must Have | BR-032 | Implemented |
| FR-BOOK-012 | The system must allow the CUSTOMER or ARTISAN to raise a dispute on an IN_PROGRESS booking (IN_PROGRESS → DISPUTED) | Must Have | BR-032 | Implemented |
| FR-BOOK-013 | The system must allow the CUSTOMER to raise a dispute on a COMPLETED booking within 48 hours (COMPLETED → DISPUTED) | Should Have | BR-032 | Implemented |
| FR-BOOK-014 | The system must prevent any status transition not listed in the allowed-transition map | Must Have | RULE-BOOK-003 | Implemented |
| FR-BOOK-015 | The system must record every status change with: previous status, new status, actor ID, actor role, timestamp, reason (where provided), and an audit reference UUID | Must Have | BR-036 | Implemented |
| FR-BOOK-016 | The system must prevent a CUSTOMER from submitting a booking to themselves | Must Have | RULE-BOOK-001 | Implemented |
| FR-BOOK-017 | The system must allow an ADMIN to cancel any booking in any non-terminal status | Must Have | BR-060 | Implemented |
| FR-BOOK-018 | The system must display a CUSTOMER's complete booking history, ordered by most recent first | Must Have | BR-034 | Implemented |
| FR-BOOK-019 | The system must display an ARTISAN's complete booking history, ordered by most recent first | Must Have | BR-034 | Implemented |
| FR-BOOK-020 | The system must notify the CUSTOMER when the artisan accepts, rejects, or cancels a booking | Must Have | BR-050 | Implemented |
| FR-BOOK-021 | The system must notify the ARTISAN when the customer cancels a booking | Must Have | BR-050 | Implemented |
| FR-BOOK-022 | The system must notify relevant parties when a dispute is raised | Must Have | BR-050 | Implemented |
| FR-BOOK-023 | An ARTISAN must not be able to access another artisan's booking management | Must Have | BR-072 | Implemented |
| FR-BOOK-024 | A CUSTOMER must not be able to access another customer's bookings | Must Have | BR-072 | Implemented |
| FR-BOOK-025 | The system must show booking status history (timeline) to both parties of a booking | Should Have | BR-034 | Implemented |

---

## 6. Reviews and Ratings (FR-REV)

| ID | Description | Priority | Source | Status |
|---|---|---|---|---|
| FR-REV-001 | The system must allow a CUSTOMER to submit a review for a booking with status COMPLETED | Must Have | BR-040 | Implemented |
| FR-REV-002 | A review must include: star rating (integer 1–5) and written comment (minimum 10 characters) | Must Have | BR-040 | Implemented |
| FR-REV-003 | The system must reject a review submission if the booking status is not COMPLETED | Must Have | RULE-REV-002 | Implemented |
| FR-REV-004 | The system must reject a review submission if the authenticated user is not the customer of that booking | Must Have | RULE-REV-001 | Implemented |
| FR-REV-005 | The system must reject a second review submission for the same booking | Must Have | RULE-REV-003 | Implemented |
| FR-REV-006 | The system must update the artisan's aggregate rating (average and count) when a review is submitted | Must Have | BR-044 | Implemented |
| FR-REV-007 | Reviews must be publicly visible on the artisan's profile | Must Have | BR-045 | Implemented |
| FR-REV-008 | Reviews must display: reviewer first name, star rating, comment, and date | Must Have | BR-045 | Implemented |
| FR-REV-009 | An ADMIN must be able to remove a review that violates platform policies | Must Have | BR-064 | Implemented |
| FR-REV-010 | An artisan must not be able to delete or modify customer reviews of their profile | Must Have | RULE-REV-001 | Implemented |

---

## 7. Admin Module (FR-ADMIN)

| ID | Description | Priority | Source | Status |
|---|---|---|---|---|
| FR-ADMIN-001 | The system must restrict the admin area to users with the ADMIN role | Must Have | BR-072 | Implemented |
| FR-ADMIN-002 | An ADMIN must be able to view a paginated list of all users with filters by role and account status | Must Have | BR-060 | Implemented |
| FR-ADMIN-003 | An ADMIN must be able to view the full profile of any user | Must Have | BR-060 | Implemented |
| FR-ADMIN-004 | An ADMIN must be able to suspend a user account; suspended users receive HTTP 403 on all authenticated requests | Must Have | BR-060 | Implemented |
| FR-ADMIN-005 | An ADMIN must be able to reactivate a suspended user account | Must Have | BR-060 | Implemented |
| FR-ADMIN-006 | An ADMIN must be able to view all artisan verification requests | Must Have | BR-061 | Implemented |
| FR-ADMIN-007 | An ADMIN must be able to approve or reject an artisan verification request with a reason | Must Have | BR-061 | Implemented |
| FR-ADMIN-008 | An ADMIN must be able to view verification documents submitted by an artisan | Must Have | BR-061 | Partially Implemented |
| FR-ADMIN-009 | An ADMIN must be able to view a paginated audit log with filters by event type, user, and date range | Must Have | BR-062 | Implemented |
| FR-ADMIN-010 | An ADMIN must be able to view all bookings with filters by status, artisan, and customer | Must Have | BR-064 | Implemented |
| FR-ADMIN-011 | An ADMIN must be able to view all reviews and remove policy-violating reviews | Must Have | FR-REV-009 | Implemented |
| FR-ADMIN-012 | An ADMIN must be able to create, edit, and deactivate artisan categories | Must Have | BR-063 | Implemented |
| FR-ADMIN-013 | An ADMIN must be able to create, edit, and deactivate skills | Must Have | BR-063 | Implemented |
| FR-ADMIN-014 | An ADMIN must be able to manage Nigerian state and city entries | Should Have | BR-063 | Not Started |
| FR-ADMIN-015 | An ADMIN must be able to view platform summary statistics: total users, artisans, bookings, and reviews | Should Have | BR-062 | Implemented |

---

## 8. Notifications (FR-NOTIF)

| ID | Description | Priority | Source | Status |
|---|---|---|---|---|
| FR-NOTIF-001 | The system must create an in-app notification record for every significant booking event | Must Have | BR-052 | Not Started |
| FR-NOTIF-002 | The system must send a transactional email for every significant booking event | Must Have | BR-051 | Not Started |
| FR-NOTIF-003 | The system must send a welcome email after successful registration | Should Have | BR-051 | Not Started |
| FR-NOTIF-004 | The system must send an email-verification link after registration | Must Have | FR-AUTH-004 | Not Started |
| FR-NOTIF-005 | The system must send a password-reset email when requested | Must Have | FR-AUTH-015 | Not Started |
| FR-NOTIF-006 | The system must send an email when a password is changed | Should Have | FR-AUTH-024 | Not Started |
| FR-NOTIF-007 | The system must display the count of unread notifications in the navigation bar | Should Have | BR-052 | Not Started |
| FR-NOTIF-008 | The system must allow a user to mark notifications as read | Should Have | BR-052 | Not Started |
| FR-NOTIF-009 | The system must notify an artisan when their verification status is updated by an admin | Must Have | BR-051 | Not Started |
| FR-NOTIF-010 | Email notifications must use the Resend adapter in production and the Mailpit adapter in local development | Must Have | BR-051 | Not Started |

---

## 9. Public Website (FR-PUB)

| ID | Description | Priority | Source | Status |
|---|---|---|---|---|
| FR-PUB-001 | The platform must have a public home page accessible without authentication | Must Have | BR-001 | Not Started |
| FR-PUB-002 | The home page must present: platform value proposition, category browse links, and calls to action for registration | Must Have | BR-001 | Not Started |
| FR-PUB-003 | The platform must have a public artisan listings page accessible without authentication | Must Have | BR-001 | Not Started |
| FR-PUB-004 | The platform must have individual artisan public-profile pages accessible without authentication | Must Have | BR-015 | Not Started |
| FR-PUB-005 | The platform must have accessible registration and login pages | Must Have | FR-AUTH-001 | Not Started |
| FR-PUB-006 | The platform must have an accessible About page briefly describing the platform purpose | Could Have | BR-001 | Not Started |

---

## 10. Uploads and File Management (FR-FILE)

| ID | Description | Priority | Source | Status |
|---|---|---|---|---|
| FR-FILE-001 | The system must validate uploaded files for MIME type (JPEG, PNG, WebP only for images) | Must Have | BR-074 | Not Started |
| FR-FILE-002 | The system must validate uploaded image files for maximum size (5 MB per file) | Must Have | BR-074 | Not Started |
| FR-FILE-003 | The system must store images using Cloudinary in production and the local filesystem in development | Must Have | BR-074 | Not Started |
| FR-FILE-004 | The system must return a Cloudinary secure URL after successful upload | Must Have | BR-074 | Not Started |
| FR-FILE-005 | Verification documents must only be accessible to the submitting artisan and admins | Must Have | BR-074 | Not Started |
| FR-FILE-006 | The system must implement an IStorageAdapter interface with interchangeable implementations | Must Have | SWC-004 | Not Started |

---

## 11. Audit Logging (FR-AUDIT)

| ID | Description | Priority | Source | Status |
|---|---|---|---|---|
| FR-AUDIT-001 | The system must log the following events: login (success/failure), logout, registration, password change, password reset, role change, account status change, artisan verification change, booking status change, review removal, admin action | Must Have | BR-075 | Not Started |
| FR-AUDIT-002 | Each audit log entry must capture: event type, actor ID, actor role, target entity ID, timestamp, IP address, and result | Must Have | BR-075 | Not Started |
| FR-AUDIT-003 | Audit log entries must be immutable; no update or delete operations are permitted | Must Have | BR-075 | Not Started |
| FR-AUDIT-004 | Sensitive values (passwords, tokens) must never appear in audit log entries | Must Have | NFR-SEC-020 | Not Started |
| FR-AUDIT-005 | An ADMIN must be able to query audit logs by event type, actor, and date range | Must Have | FR-ADMIN-009 | Not Started |

---

*End of Functional Requirements*
