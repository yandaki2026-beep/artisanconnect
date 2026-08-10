# ArtisanConnect — Business Rules Catalogue

| Field | Value |
|---|---|
| **Project Name** | ArtisanConnect |
| **Document Title** | Business Rules Catalogue |
| **Document ID** | AC-DOC-006 |
| **Version** | 0.1 |
| **Status** | Draft |
| **Prepared By** | Business Analyst |
| **Reviewed By** | — |
| **Approved By** | — |
| **Date Created** | 2026-08-02 |
| **Date Updated** | 2026-08-02 |
| **Confidentiality** | Internal |

---

## Revision History

| Version | Date | Author | Description |
|---|---|---|---|
| 0.1 | 2026-08-02 | Business Analyst | Initial draft |

---

## Approval

| Role | Name | Signature | Date |
|---|---|---|---|
| Prepared By | Business Analyst | — | — |
| Reviewed By | — | — | — |
| Approved By | — | — | — |

---

## 1. Purpose

This catalogue defines the business rules that govern ArtisanConnect's behaviour. Business rules are enforceable constraints derived from business policy, not technical implementation decisions. Every rule here must be enforced in the backend service layer and tested.

Rules are classified by:
- **Type**: Constraint / Computation / Trigger / Derivation
- **Enforcement Level**: Must / Should
- **Actor**: Who the rule applies to

---

## 2. Booking Rules (RULE-BOOK)

### RULE-BOOK-001 — Only CUSTOMER users may create bookings

| Field | Value |
|---|---|
| **Type** | Constraint |
| **Enforcement** | Must |
| **Actor** | System |
| **Description** | A booking request may only be submitted by a user whose role is CUSTOMER. Artisans and admins may not create bookings on behalf of customers. |
| **Error** | HTTP 403 — Forbidden |
| **Linked FR** | FR-BOOK-001 |
| **Test Case** | TC-BOOK-001 |

---

### RULE-BOOK-002 — A customer may not book themselves

| Field | Value |
|---|---|
| **Type** | Constraint |
| **Enforcement** | Must |
| **Actor** | System |
| **Description** | The customer submitting a booking request must not be the same user as the artisan being booked. A user who holds both roles is not supported in the first release; this rule is a safeguard. |
| **Error** | HTTP 400 — Bad Request |
| **Linked FR** | FR-BOOK-016 |
| **Test Case** | TC-BOOK-002 |

---

### RULE-BOOK-003 — Booking status transitions are restricted

| Field | Value |
|---|---|
| **Type** | Constraint |
| **Enforcement** | Must |
| **Actor** | System |
| **Description** | Only the following transitions are permitted. Any attempt to perform an unlisted transition must be rejected. |

**Allowed Transitions:**

| From | To | Allowed Actor(s) |
|---|---|---|
| PENDING | ACCEPTED | ARTISAN (own booking), ADMIN |
| PENDING | REJECTED | ARTISAN (own booking), ADMIN |
| PENDING | CANCELLED | CUSTOMER (own booking), ADMIN |
| ACCEPTED | IN_PROGRESS | ARTISAN (own booking), ADMIN |
| ACCEPTED | CANCELLED | CUSTOMER (own booking), ARTISAN (own booking), ADMIN |
| IN_PROGRESS | COMPLETED | ARTISAN (own booking), ADMIN |
| IN_PROGRESS | DISPUTED | CUSTOMER (own booking), ARTISAN (own booking), ADMIN |
| IN_PROGRESS | CANCELLED | ADMIN only (stop an in-flight job for escalating policy/legal cause) |
| COMPLETED | DISPUTED | CUSTOMER (own booking) — within 48 hours of COMPLETED timestamp |

| Field | Value |
|---|---|
| **Error** | HTTP 422 — Unprocessable Entity |
| **Linked FR** | FR-BOOK-014 |
| **Test Case** | TC-BOOK-003 |

---

### RULE-BOOK-004 — Status changes are immutable audit records

| Field | Value |
|---|---|
| **Type** | Trigger |
| **Enforcement** | Must |
| **Actor** | System |
| **Description** | Every permitted status transition must create an immutable BookingStatusHistory record. The record must capture: previous status, new status, actor ID, actor role, timestamp, reason (where applicable), and a UUID audit reference. The record may never be updated or deleted. |
| **Linked FR** | FR-BOOK-015 |
| **Test Case** | TC-BOOK-004 |

---

### RULE-BOOK-005 — Rejection requires a reason

| Field | Value |
|---|---|
| **Type** | Constraint |
| **Enforcement** | Must |
| **Actor** | ARTISAN |
| **Description** | When an artisan rejects a booking (PENDING → REJECTED), a reason must be provided. The reason must be at least 10 characters and no more than 500 characters. |
| **Error** | HTTP 422 — Unprocessable Entity |
| **Linked FR** | FR-BOOK-006 |
| **Test Case** | TC-BOOK-005 |

---

### RULE-BOOK-006 — Dispute window on COMPLETED bookings

| Field | Value |
|---|---|
| **Type** | Constraint |
| **Enforcement** | Must |
| **Actor** | CUSTOMER |
| **Description** | A customer may only raise a dispute on a COMPLETED booking within 48 hours of the booking reaching COMPLETED status. After this window, the COMPLETED → DISPUTED transition is blocked. |
| **Error** | HTTP 422 — Dispute window expired |
| **Linked FR** | FR-BOOK-013 |
| **Test Case** | TC-BOOK-006 |

---

### RULE-BOOK-007 — Artisan owns their booking pipeline

| Field | Value |
|---|---|
| **Type** | Constraint |
| **Enforcement** | Must |
| **Actor** | ARTISAN |
| **Description** | An artisan may only accept, reject, cancel (from ACCEPTED), or mark in-progress / complete bookings assigned to their own artisan profile. Actions on another artisan's bookings must be rejected. |
| **Error** | HTTP 403 — Forbidden |
| **Linked FR** | FR-BOOK-023 |
| **Test Case** | TC-BOOK-007 |

---

### RULE-BOOK-008 — Customer owns their bookings

| Field | Value |
|---|---|
| **Type** | Constraint |
| **Enforcement** | Must |
| **Actor** | CUSTOMER |
| **Description** | A customer may only view, cancel, or raise disputes on bookings they created. |
| **Error** | HTTP 403 — Forbidden |
| **Linked FR** | FR-BOOK-024 |
| **Test Case** | TC-BOOK-008 |

---

## 3. Review Rules (RULE-REV)

### RULE-REV-001 — Only the booking customer may review

| Field | Value |
|---|---|
| **Type** | Constraint |
| **Enforcement** | Must |
| **Actor** | System |
| **Description** | Only the CUSTOMER who created the booking may submit a review for it. Artisans, admins, and other customers may not submit reviews for a booking they did not initiate. |
| **Error** | HTTP 403 — Forbidden |
| **Linked FR** | FR-REV-004 |
| **Test Case** | TC-REV-001 |

---

### RULE-REV-002 — Reviews may only be submitted for COMPLETED bookings

| Field | Value |
|---|---|
| **Type** | Constraint |
| **Enforcement** | Must |
| **Actor** | System |
| **Description** | A review submission is only accepted when the associated booking has status COMPLETED. Any other booking status causes the submission to be rejected. |
| **Error** | HTTP 422 — Booking not completed |
| **Linked FR** | FR-REV-003 |
| **Test Case** | TC-REV-002 |

---

### RULE-REV-003 — One review per booking

| Field | Value |
|---|---|
| **Type** | Constraint |
| **Enforcement** | Must |
| **Actor** | System |
| **Description** | Each booking may have at most one customer review. A second review submission for the same booking must be rejected regardless of the submitter. |
| **Error** | HTTP 409 — Review already submitted |
| **Linked FR** | FR-REV-005 |
| **Test Case** | TC-REV-003 |

---

### RULE-REV-004 — Star rating is an integer between 1 and 5

| Field | Value |
|---|---|
| **Type** | Constraint |
| **Enforcement** | Must |
| **Actor** | System |
| **Description** | The star rating in a review must be an integer value in the range 1 to 5 inclusive. Values outside this range are rejected. |
| **Error** | HTTP 422 — Invalid rating |
| **Linked FR** | FR-REV-002 |
| **Test Case** | TC-REV-004 |

---

### RULE-REV-005 — Artisan aggregate rating recalculation

| Field | Value |
|---|---|
| **Type** | Computation / Trigger |
| **Enforcement** | Must |
| **Actor** | System |
| **Description** | When a new review is successfully submitted, the system must recalculate and update the artisan's stored average rating and total review count in the ArtisanProfile record. The calculation is: `averageRating = SUM(all review ratings) / COUNT(all reviews)`, rounded to two decimal places. |
| **Linked FR** | FR-REV-006 |
| **Test Case** | TC-REV-005 |

---

### RULE-REV-006 — Artisans may not modify customer reviews

| Field | Value |
|---|---|
| **Type** | Constraint |
| **Enforcement** | Must |
| **Actor** | System |
| **Description** | An artisan may not edit, flag, or delete a customer review of their own profile. Only an ADMIN may remove a review that violates platform policy. |
| **Error** | HTTP 403 — Forbidden |
| **Linked FR** | FR-REV-010 |
| **Test Case** | TC-REV-006 |

---

## 4. Registration and Authentication Rules (RULE-AUTH)

### RULE-AUTH-001 — Email address uniqueness

| Field | Value |
|---|---|
| **Type** | Constraint |
| **Enforcement** | Must |
| **Actor** | System |
| **Description** | Each email address may be registered to at most one user account. Duplicate registration attempts must be rejected without revealing whether the email exists (anti-enumeration). |
| **Linked FR** | FR-AUTH-003 |
| **Test Case** | TC-AUTH-001 |

---

### RULE-AUTH-002 — Password strength

| Field | Value |
|---|---|
| **Type** | Constraint |
| **Enforcement** | Must |
| **Actor** | System |
| **Description** | Registration and password-change passwords must satisfy: minimum 8 characters, at least one uppercase letter, at least one lowercase letter, at least one digit, and at least one special character from the set `!@#$%^&*()_+-=[]{}|;':,./<>?`. |
| **Linked FR** | FR-AUTH-005 |
| **Test Case** | TC-AUTH-002 |

---

### RULE-AUTH-003 — Suspended accounts are denied access

| Field | Value |
|---|---|
| **Type** | Constraint |
| **Enforcement** | Must |
| **Actor** | System |
| **Description** | A user whose account status is SUSPENDED must receive HTTP 403 on every authenticated API request. Login attempts by suspended users must also return an appropriate error. |
| **Linked FR** | FR-AUTH-019 |
| **Test Case** | TC-AUTH-003 |

---

### RULE-AUTH-004 — Password reset invalidates all sessions

| Field | Value |
|---|---|
| **Type** | Trigger |
| **Enforcement** | Must |
| **Actor** | System |
| **Description** | When a password is successfully reset, all existing refresh tokens for that user must be invalidated. The user must log in fresh after a password reset. |
| **Linked FR** | FR-AUTH-018 |
| **Test Case** | TC-AUTH-004 |

---

### RULE-AUTH-005 — Refresh token rotation is atomic

| Field | Value |
|---|---|
| **Type** | Constraint |
| **Enforcement** | Must |
| **Actor** | System |
| **Description** | When a refresh token is used to obtain a new access token, the old token must be invalidated and the new token issued within a single database transaction. Partial state (old valid + new valid simultaneously) must never persist. |
| **Linked FR** | FR-AUTH-010 |
| **Test Case** | TC-AUTH-005 |

---

## 5. Artisan Profile Rules (RULE-ART)

### RULE-ART-001 — Artisan onboarding is prerequisite for bookings

| Field | Value |
|---|---|
| **Type** | Constraint |
| **Enforcement** | Must |
| **Actor** | System |
| **Description** | An artisan's profile must not appear in search results or accept bookings until the onboarding process is marked complete (all mandatory fields filled and profile set to active). |
| **Linked FR** | FR-ART-001 |
| **Test Case** | TC-ART-001 |

---

### RULE-ART-002 — Verification document access control

| Field | Value |
|---|---|
| **Type** | Constraint |
| **Enforcement** | Must |
| **Actor** | System |
| **Description** | Artisan verification documents are private. Only the artisan who submitted the document and ADMIN users may retrieve them. All other access must return HTTP 403. |
| **Linked FR** | FR-ART-011 |
| **Test Case** | TC-ART-002 |

---

### RULE-ART-003 — Portfolio image limit

| Field | Value |
|---|---|
| **Type** | Constraint |
| **Enforcement** | Must |
| **Actor** | System |
| **Description** | An artisan may upload a maximum of 20 portfolio images. Upload attempts beyond 20 must be rejected with an informative error. |
| **Linked FR** | FR-ART-007 |
| **Test Case** | TC-ART-003 |

---

## 6. File Upload Rules (RULE-FILE)

### RULE-FILE-001 — Accepted image MIME types

| Field | Value |
|---|---|
| **Type** | Constraint |
| **Enforcement** | Must |
| **Actor** | System |
| **Description** | Only JPEG (image/jpeg), PNG (image/png), and WebP (image/webp) MIME types are accepted for profile and portfolio images. Any other type must be rejected before upload processing. |
| **Linked FR** | FR-FILE-001 |
| **Test Case** | TC-FILE-001 |

---

### RULE-FILE-002 — Image file size limit

| Field | Value |
|---|---|
| **Type** | Constraint |
| **Enforcement** | Must |
| **Actor** | System |
| **Description** | Individual image files must not exceed 5 MB (5,242,880 bytes). Files exceeding this limit must be rejected with HTTP 413. |
| **Linked FR** | FR-FILE-002 |
| **Test Case** | TC-FILE-002 |

---

### RULE-FILE-003 — Platform-generated identifiers for stored files

| Field | Value |
|---|---|
| **Type** | Constraint |
| **Enforcement** | Must |
| **Actor** | System |
| **Description** | User-provided filenames must never be used as storage paths or identifiers. The platform must generate a UUID-based identifier for every stored file. |
| **Linked FR** | FR-FILE-006 |
| **Test Case** | TC-FILE-003 |

---

## 7. Admin Rules (RULE-ADMIN)

### RULE-ADMIN-001 — Admin role is not self-assignable

| Field | Value |
|---|---|
| **Type** | Constraint |
| **Enforcement** | Must |
| **Actor** | System |
| **Description** | The ADMIN role may not be assigned through the public registration endpoint or by a non-admin user. Admin accounts must be created through a protected admin seeder or a dedicated admin-creation endpoint restricted to existing admins. |
| **Linked FR** | FR-ADMIN-001 |
| **Test Case** | TC-ADMIN-001 |

---

### RULE-ADMIN-002 — Audit logs are immutable

| Field | Value |
|---|---|
| **Type** | Constraint |
| **Enforcement** | Must |
| **Actor** | System |
| **Description** | AuditLog records may not be updated or deleted by any user, including admins. The API must not expose any update or delete endpoint for audit log entries. |
| **Linked FR** | FR-AUDIT-003 |
| **Test Case** | TC-ADMIN-002 |

---

*End of Business Rules Catalogue*
