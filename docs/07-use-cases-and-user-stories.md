# ArtisanConnect — Use Cases and User Stories

| Field | Value |
|---|---|
| **Project Name** | ArtisanConnect |
| **Document Title** | Use Cases and User Stories |
| **Document ID** | AC-DOC-007 |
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

## 1. Actors

| Actor | Description |
|---|---|
| **Visitor** | Unauthenticated browser user; no account required |
| **Customer** | Registered user with CUSTOMER role; seeks and books artisan services |
| **Artisan** | Registered user with ARTISAN role; provides skilled services |
| **Admin** | Internal platform operator with ADMIN role |
| **System** | Automated platform behaviour (notifications, calculations, validations) |

---

## 2. Use Case Catalogue

### UC-001: Browse Public Artisan Listings

| Field | Value |
|---|---|
| **ID** | UC-001 |
| **Name** | Browse Public Artisan Listings |
| **Primary Actor** | Visitor |
| **Secondary Actor** | System |
| **Preconditions** | None |
| **Trigger** | Visitor navigates to the artisan listings page |

**Main Flow:**
1. Visitor opens the artisan listings page
2. System displays a paginated grid of artisan cards showing: name, category, state, average rating, review count, and verification badge
3. Visitor optionally selects a category filter
4. Visitor optionally selects a state and city filter
5. System re-fetches and displays filtered results
6. Visitor clicks an artisan card
7. System displays the artisan's full public profile

**Alternate Flow A — No results:**
- 5a. System displays a friendly "no artisans found" message with suggestions to broaden the search

**Postconditions:** Visitor has viewed artisan profiles without authentication

---

### UC-002: Customer Registration

| Field | Value |
|---|---|
| **ID** | UC-002 |
| **Name** | Customer Registration |
| **Primary Actor** | Visitor |
| **Secondary Actor** | System |
| **Preconditions** | Visitor has no existing account with the email |
| **Trigger** | Visitor clicks "Register as Customer" |

**Main Flow:**
1. Visitor opens the registration page
2. Visitor enters: first name, last name, email, phone number, password, confirm password
3. System validates all fields (Zod schema)
4. System checks email uniqueness
5. System hashes the password with Argon2id
6. System creates the user record with role CUSTOMER and status UNVERIFIED
7. System sends a welcome email with a verification link
8. System responds with success; frontend redirects to email-verification notice

**Alternate Flow A — Email already in use:**
- 4a. System returns a generic "registration unsuccessful" message (anti-enumeration; does not confirm email exists)

**Alternate Flow B — Validation failure:**
- 3a. System returns field-level validation errors; Visitor corrects and resubmits

**Postconditions:** CUSTOMER account created; verification email sent

---

### UC-003: Artisan Registration and Onboarding

| Field | Value |
|---|---|
| **ID** | UC-003 |
| **Name** | Artisan Registration and Onboarding |
| **Primary Actor** | Artisan (prospective) |
| **Secondary Actor** | System |
| **Preconditions** | User has no existing account |
| **Trigger** | Visitor clicks "Register as Artisan" |

**Main Flow:**
1. Visitor completes registration (same as UC-002 steps 1–8, role = ARTISAN)
2. System creates an empty ArtisanProfile linked to the user
3. Artisan logs in and is directed to the onboarding wizard
4. Artisan enters: business name, bio, primary category, skills, service areas, rate range (min and max NGN)
5. Artisan uploads profile image
6. System validates and saves onboarding data
7. System marks onboarding as complete
8. System sends onboarding-complete confirmation email
9. Artisan is directed to their artisan dashboard

**Alternate Flow A — Artisan skips optional portfolio upload:**
- 5a. Artisan proceeds without portfolio images; can upload later from the dashboard

**Postconditions:** Artisan profile is active; artisan appears in search results; verification status is UNVERIFIED

---

### UC-004: User Login

| Field | Value |
|---|---|
| **ID** | UC-004 |
| **Name** | User Login |
| **Primary Actor** | Customer, Artisan, or Admin |
| **Secondary Actor** | System |
| **Preconditions** | User has a registered account; account is not SUSPENDED |
| **Trigger** | User clicks "Login" |

**Main Flow:**
1. User enters email and password
2. System validates credentials
3. System checks account status
4. System issues a short-lived JWT access token and a long-lived refresh token
5. Refresh token is set as an HTTP-only, Secure cookie
6. Access token is returned in the response body
7. Frontend stores access token in memory; redirects to appropriate dashboard

**Alternate Flow A — Invalid credentials:**
- 2a. System returns a generic "invalid email or password" message (no distinction to prevent enumeration)

**Alternate Flow B — Suspended account:**
- 3a. System returns HTTP 403 with "account suspended" message

**Postconditions:** User is authenticated; access and refresh tokens issued

---

### UC-005: Search for an Artisan

| Field | Value |
|---|---|
| **ID** | UC-005 |
| **Name** | Search for an Artisan |
| **Primary Actor** | Visitor or Customer |
| **Secondary Actor** | System |
| **Preconditions** | None |
| **Trigger** | User enters a category, skill, or location in the search interface |

**Main Flow:**
1. User selects or types a category from the taxonomy
2. User optionally selects a state and city
3. User optionally sets a minimum star rating filter
4. User submits the search
5. System queries artisans whose service areas include the selected location and whose category/skills match
6. System returns a paginated list of matching artisan cards
7. User browses results and clicks a card to view the full profile

**Alternate Flow A — Free text search:**
- 1a. User types a keyword; system performs partial match on artisan name, bio, and skills

**Postconditions:** User has a list of relevant artisan results

---

### UC-006: View Artisan Public Profile

| Field | Value |
|---|---|
| **ID** | UC-006 |
| **Name** | View Artisan Public Profile |
| **Primary Actor** | Visitor or Customer |
| **Secondary Actor** | System |
| **Preconditions** | Artisan profile is active (onboarding complete) |
| **Trigger** | User clicks an artisan card or navigates to an artisan profile URL |

**Main Flow:**
1. System loads artisan profile data
2. System displays: profile image, name, bio, category, skills, service areas, rate range, verification badge, average rating, review count, portfolio images, and paginated reviews
3. Authenticated customer sees a "Book Now" button
4. Unauthenticated visitor sees "Login to Book" prompt

**Postconditions:** User has full visibility of the artisan's public information

---

### UC-007: Submit a Booking Request

| Field | Value |
|---|---|
| **ID** | UC-007 |
| **Name** | Submit a Booking Request |
| **Primary Actor** | Customer |
| **Secondary Actor** | System, Artisan |
| **Preconditions** | Customer is logged in; artisan profile is active; artisan is not the customer |
| **Trigger** | Customer clicks "Book Now" on an artisan's profile |

**Main Flow:**
1. Customer fills the booking form: service description, proposed date and time, service address, optional notes
2. System validates all fields
3. System creates a Booking record with status PENDING
4. System creates a BookingStatusHistory record for the PENDING status
5. System sends an in-app and email notification to the artisan
6. System displays a booking confirmation with the booking reference
7. Customer is directed to their booking detail page

**Alternate Flow A — Artisan unavailable:**
- 2a. System warns the customer that the artisan's availability is set to UNAVAILABLE; customer may proceed anyway

**Postconditions:** Booking in PENDING status; artisan notified

---

### UC-008: Artisan Manages Booking Request

| Field | Value |
|---|---|
| **ID** | UC-008 |
| **Name** | Artisan Manages Booking Request |
| **Primary Actor** | Artisan |
| **Secondary Actor** | System, Customer |
| **Preconditions** | Artisan is logged in; a PENDING booking exists for their profile |
| **Trigger** | Artisan views their dashboard or notification |

**Main Flow — Accept:**
1. Artisan opens the booking request
2. Artisan clicks "Accept"
3. System transitions booking to ACCEPTED
4. System records the transition in BookingStatusHistory
5. System notifies the customer

**Main Flow — Reject:**
1. Artisan opens the booking request
2. Artisan clicks "Reject" and enters a reason
3. System validates the reason (minimum 10 characters)
4. System transitions booking to REJECTED
5. System records the transition with the reason
6. System notifies the customer

**Postconditions:** Booking is ACCEPTED or REJECTED; customer notified

---

### UC-009: Complete the Booking Lifecycle

| Field | Value |
|---|---|
| **ID** | UC-009 |
| **Name** | Complete the Booking Lifecycle |
| **Primary Actor** | Artisan |
| **Secondary Actor** | Customer, System |
| **Preconditions** | Booking is in ACCEPTED status |
| **Trigger** | Artisan begins service work |

**Main Flow:**
1. Artisan marks the booking IN_PROGRESS
2. System transitions booking and records history
3. System notifies customer
4. Artisan completes the work
5. Artisan marks the booking COMPLETED
6. System transitions booking and records history
7. System notifies customer
8. Customer receives prompt to leave a review

**Alternate Flow A — Dispute raised during IN_PROGRESS:**
- 2a. Customer or artisan raises a dispute
- 2b. System transitions to DISPUTED; admin notified

**Postconditions:** Booking is COMPLETED; customer can submit a review

---

### UC-010: Submit a Review

| Field | Value |
|---|---|
| **ID** | UC-010 |
| **Name** | Submit a Review |
| **Primary Actor** | Customer |
| **Secondary Actor** | System |
| **Preconditions** | Customer is logged in; booking status is COMPLETED; no review yet submitted for this booking |
| **Trigger** | Customer clicks "Leave a Review" from their booking detail page |

**Main Flow:**
1. Customer selects a star rating (1–5) from the review form
2. Customer enters a written comment (minimum 10 characters)
3. Customer submits the review
4. System validates the submission against all review rules
5. System creates the review record linked to the booking
6. System updates the artisan's aggregate rating and review count
7. System displays the new review on the artisan's public profile

**Alternate Flow A — Booking not yet completed:**
- 4a. System rejects the submission with "Booking must be COMPLETED before reviewing"

**Postconditions:** Review visible on artisan profile; artisan rating updated

---

### UC-011: Admin Manages Artisan Verification

| Field | Value |
|---|---|
| **ID** | UC-011 |
| **Name** | Admin Manages Artisan Verification |
| **Primary Actor** | Admin |
| **Secondary Actor** | System, Artisan |
| **Preconditions** | Admin is logged in; artisan has submitted for verification |
| **Trigger** | Admin views the verification queue in the admin dashboard |

**Main Flow:**
1. Admin views the verification queue
2. Admin selects an artisan's verification request
3. Admin reviews the artisan's profile and any submitted documents
4. Admin approves the verification
5. System updates the artisan's verification status to VERIFIED
6. System creates an AuditLog entry
7. System notifies the artisan by email and in-app notification

**Alternate Flow A — Admin rejects:**
- 4a. Admin enters a rejection reason
- 4b. System sets verification status to REJECTED
- 4c. System notifies artisan with the reason

**Postconditions:** Artisan verification status updated; artisan notified; audit log created

---

### UC-012: Admin Manages User Account

| Field | Value |
|---|---|
| **ID** | UC-012 |
| **Name** | Admin Manages User Account |
| **Primary Actor** | Admin |
| **Secondary Actor** | System, User |
| **Preconditions** | Admin is logged in |
| **Trigger** | Admin views the user management section |

**Main Flow:**
1. Admin searches for a user by name or email
2. Admin views the user's full profile
3. Admin clicks "Suspend Account"
4. Admin enters a reason for suspension
5. System updates the user's account status to SUSPENDED
6. System invalidates all active refresh tokens for the user
7. System creates an AuditLog entry
8. System notifies the user by email

**Alternate Flow A — Reactivate account:**
- 3a. Admin clicks "Reactivate Account"
- 5a. System sets account status to ACTIVE
- 7a. System notifies user that their account has been reinstated

**Postconditions:** User account status updated; tokens cleared; audit log created

---

## 3. User Stories

### 3.1 Customer Stories

| ID | As a… | I want to… | So that… | Priority | FR Link |
|---|---|---|---|---|---|
| US-CUST-001 | Customer | Register using my email and phone number | I can access the platform | Must Have | FR-AUTH-001 |
| US-CUST-002 | Customer | Search for electricians in Lagos | I can find a reliable one near me | Must Have | FR-SRCH-004 |
| US-CUST-003 | Customer | See an artisan's rating and reviews before booking | I can make an informed choice | Must Have | FR-ART-016 |
| US-CUST-004 | Customer | See whether an artisan is verified | I can trust the person I hire | Must Have | FR-ART-010 |
| US-CUST-005 | Customer | Submit a booking request with my service details | The artisan knows exactly what I need | Must Have | FR-BOOK-001 |
| US-CUST-006 | Customer | Receive notification when the artisan accepts or rejects my booking | I can plan my schedule | Must Have | FR-BOOK-020 |
| US-CUST-007 | Customer | Cancel a booking I no longer need | I am not held to an unwanted appointment | Must Have | FR-BOOK-007 |
| US-CUST-008 | Customer | See the status of all my bookings in one place | I can track my service history | Must Have | FR-BOOK-018 |
| US-CUST-009 | Customer | Leave a review after my service is completed | I can help others choose well | Must Have | FR-REV-001 |
| US-CUST-010 | Customer | Reset my password by email | I can regain access if I forget it | Must Have | FR-AUTH-015 |
| US-CUST-011 | Customer | Log out from all devices | My account is secure if my device is lost | Must Have | FR-AUTH-013 |

### 3.2 Artisan Stories

| ID | As a… | I want to… | So that… | Priority | FR Link |
|---|---|---|---|---|---|
| US-ART-001 | Artisan | Register and create a professional profile | Customers can find and trust me | Must Have | FR-ART-001 |
| US-ART-002 | Artisan | Upload photos of my past work | Customers can see the quality of my services | Must Have | FR-ART-007 |
| US-ART-003 | Artisan | Set the states and cities I serve | I only receive relevant booking requests | Must Have | FR-ART-005 |
| US-ART-004 | Artisan | Set my rate range | Customers know roughly what to expect to pay | Must Have | FR-ART-002 |
| US-ART-005 | Artisan | Accept or reject incoming bookings | I control my schedule | Must Have | FR-BOOK-005 |
| US-ART-006 | Artisan | Mark a booking as in-progress and then completed | Both I and the customer know the work is done | Must Have | FR-BOOK-010 |
| US-ART-007 | Artisan | See all my bookings and their statuses | I can manage my workload | Must Have | FR-BOOK-019 |
| US-ART-008 | Artisan | See customer reviews on my profile | I can understand my reputation | Must Have | FR-REV-007 |
| US-ART-009 | Artisan | Submit documents for verification | My profile earns a verified badge | Must Have | FR-ART-011 |
| US-ART-010 | Artisan | Update my profile at any time | My information stays accurate | Must Have | FR-ART-013 |

### 3.3 Admin Stories

| ID | As a… | I want to… | So that… | Priority | FR Link |
|---|---|---|---|---|---|
| US-ADMIN-001 | Admin | View all user accounts with filters | I can manage the platform user base | Must Have | FR-ADMIN-002 |
| US-ADMIN-002 | Admin | Suspend a user account | I can enforce platform standards | Must Have | FR-ADMIN-004 |
| US-ADMIN-003 | Admin | Review and approve artisan verifications | Verified artisans earn customer trust | Must Have | FR-ADMIN-007 |
| US-ADMIN-004 | Admin | View audit logs | I can investigate suspicious activity | Must Have | FR-ADMIN-009 |
| US-ADMIN-005 | Admin | Manage artisan categories and skills | The taxonomy stays accurate and relevant | Must Have | FR-ADMIN-012 |
| US-ADMIN-006 | Admin | View and cancel any disputed booking | I can support fair resolutions | Must Have | FR-ADMIN-010 |
| US-ADMIN-007 | Admin | Remove a policy-violating review | Platform integrity is maintained | Must Have | FR-ADMIN-011 |
| US-ADMIN-008 | Admin | See platform statistics on the dashboard | I can monitor platform health | Should Have | FR-ADMIN-015 |

---

## 4. Use Case Diagram Reference

> A formal UML use case diagram will be added in AC-DOC-011 (UI/UX Specification) once the design phase begins.

---

*End of Use Cases and User Stories*
