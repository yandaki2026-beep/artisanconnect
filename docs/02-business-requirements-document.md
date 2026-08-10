# ArtisanConnect — Business Requirements Document

| Field | Value |
|---|---|
| **Project Name** | ArtisanConnect |
| **Document Title** | Business Requirements Document |
| **Document ID** | AC-DOC-002 |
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

## 1. Business Context

### 1.1 Market Background

Nigeria's informal economy accounts for a significant proportion of GDP and employment. Skilled artisans — electricians, plumbers, carpenters, tailors, mechanics, and related trades — represent a critical but underserved segment of this economy. Despite possessing marketable skills, these individuals lack the digital tools and professional infrastructure to efficiently connect with customers.

On the demand side, Nigerian households, businesses, and property managers spend considerable time and money sourcing reliable tradespeople. The current discovery process — referrals, roadside boards, classifieds — is inefficient, geographically constrained, and lacks accountability. When engagements go wrong, there is no structured redress mechanism and no way to benefit from others' experiences.

### 1.2 The 3MTT Context

ArtisanConnect is submitted as a 3MTT Nigeria Capstone / Showcase Project under reference SD-06 (Artisan Finder App). The 3MTT programme targets Nigeria's digital talent development, and this project directly demonstrates how software engineering skills can address real Nigerian economic challenges.

### 1.3 Strategic Alignment

ArtisanConnect aligns with:
- Nigeria's National Digital Economy Policy and Strategy
- 3MTT's goal of producing job-creating, problem-solving digital talent
- The federal government's emphasis on growing the informal-to-formal economic transition
- SDG 8 (Decent Work and Economic Growth) and SDG 10 (Reduced Inequalities)

---

## 2. Business Objectives

| ID | Business Objective | Category |
|---|---|---|
| BR-OBJ-001 | Enable Nigerian customers to discover and book verified local artisans through a digital platform | Market Access |
| BR-OBJ-002 | Enable Nigerian artisans to build a professional digital presence and receive structured bookings | Economic Empowerment |
| BR-OBJ-003 | Provide a trustworthy, transparent intermediary layer between service seekers and service providers | Trust and Accountability |
| BR-OBJ-004 | Demonstrate viable technology for Nigeria's artisan services market within a capstone submission | Academic / Programme |
| BR-OBJ-005 | Establish a scalable foundation that can evolve into a commercial platform with payments, escrow, and chat | Future Viability |

---

## 3. Business Requirements

### 3.1 Platform Accessibility

| ID | Business Requirement | Priority |
|---|---|---|
| BR-001 | The platform must be accessible via a public HTTPS URL without requiring the evaluator or user to install any software | Must Have |
| BR-002 | The platform must be usable on mobile devices without a native app installation | Must Have |
| BR-003 | The platform must be accessible to users with limited internet bandwidth through image optimisation and efficient pagination | Must Have |
| BR-004 | The platform must support users in all 36 Nigerian states and the FCT | Must Have |

### 3.2 Artisan Discovery

| ID | Business Requirement | Priority |
|---|---|---|
| BR-010 | Customers must be able to search for artisans by trade category | Must Have |
| BR-011 | Customers must be able to filter artisan results by Nigerian state and city | Must Have |
| BR-012 | Customers must be able to view an artisan's profile including skills, portfolio, and ratings before booking | Must Have |
| BR-013 | Artisan profiles must display a verification status that reflects whether the platform has reviewed and approved the artisan | Must Have |
| BR-014 | Customers must be able to see average star ratings and review counts on artisan listings | Must Have |

### 3.3 Artisan Onboarding and Profile

| ID | Business Requirement | Priority |
|---|---|---|
| BR-020 | Artisans must be able to register and create a professional profile through a structured onboarding process | Must Have |
| BR-021 | Artisan profiles must include: display name, bio, trade category, skills, service areas (states and cities), hourly or daily rate range, profile image, and portfolio images | Must Have |
| BR-022 | Artisans must be able to upload portfolio images to demonstrate past work | Must Have |
| BR-023 | Artisans must be able to specify their geographic service areas | Must Have |
| BR-024 | Artisan verification status must be visible to customers | Must Have |

### 3.4 Booking

| ID | Business Requirement | Priority |
|---|---|---|
| BR-030 | Customers must be able to submit a booking request to an artisan | Must Have |
| BR-031 | Artisans must be able to accept, reject, or propose amendments to booking requests | Must Have |
| BR-032 | The platform must track bookings through a defined lifecycle: PENDING, ACCEPTED, REJECTED, CANCELLED, IN_PROGRESS, COMPLETED, DISPUTED | Must Have |
| BR-033 | The booking record must capture: service requested, scheduled date/time, location, status, and communication notes | Must Have |
| BR-034 | Both customers and artisans must be able to view their complete booking history | Must Have |
| BR-035 | Status transitions must be restricted to authorised actors and defined transition rules | Must Have |
| BR-036 | Every status change must be recorded with actor identity, timestamp, and reason | Must Have |

### 3.5 Reviews and Ratings

| ID | Business Requirement | Priority |
|---|---|---|
| BR-040 | Customers must be able to submit a star rating (1–5) and written review after a booking reaches COMPLETED status | Must Have |
| BR-041 | Reviews must be permanently associated with the specific booking that generated them | Must Have |
| BR-042 | Artisans must not be able to submit reviews about customers through this release | Must Have |
| BR-043 | Each booking must generate at most one customer review | Must Have |
| BR-044 | Artisan average ratings must be automatically recalculated when new reviews are submitted | Must Have |
| BR-045 | Reviews must be visible on the artisan's public profile | Must Have |

### 3.6 Notifications

| ID | Business Requirement | Priority |
|---|---|---|
| BR-050 | Users must receive notifications when booking status changes | Must Have |
| BR-051 | Users must receive email notifications for registration, booking events, and account security actions | Must Have |
| BR-052 | In-app notifications must be visible in the user's account interface | Must Have |

### 3.7 Administration

| ID | Business Requirement | Priority |
|---|---|---|
| BR-060 | Administrators must be able to manage user accounts (view, suspend, activate, deactivate) | Must Have |
| BR-061 | Administrators must be able to review artisan verification requests and update verification status | Must Have |
| BR-062 | Administrators must be able to view audit logs for security-relevant events | Must Have |
| BR-063 | Administrators must be able to manage artisan categories and skills taxonomy | Must Have |
| BR-064 | Administrators must be able to view and manage reported content and disputed bookings | Must Have |

### 3.8 Security and Trust

| ID | Business Requirement | Priority |
|---|---|---|
| BR-070 | User passwords must be stored using an approved hashing algorithm | Must Have |
| BR-071 | User sessions must expire automatically and users must be able to log out from one or all sessions | Must Have |
| BR-072 | The platform must enforce role-based access control; customers cannot access artisan management functions and vice versa | Must Have |
| BR-073 | All data submitted through forms must be validated before processing | Must Have |
| BR-074 | File uploads must be validated for type, size, and content before acceptance | Must Have |
| BR-075 | The platform must maintain an audit log of security-relevant actions | Must Have |

### 3.9 Documentation and Submission

| ID | Business Requirement | Priority |
|---|---|---|
| BR-080 | The project must include a public GitHub repository with complete source code | Must Have |
| BR-081 | The project must include a README file describing setup, deployment, and usage | Must Have |
| BR-082 | The project must include a two-to-three-minute demonstration video | Must Have |
| BR-083 | The project must include all 32 formal documents listed in AC-DOC-000 | Must Have |
| BR-084 | The 3MTT submission must include a live public URL, project description, theme details, and the demo video | Must Have |

---

## 4. Stakeholder Requirements

### 4.1 Customer Requirements

| ID | Requirement |
|---|---|
| STK-CUST-001 | I want to search for artisans near me by category so I can find the right tradesperson quickly |
| STK-CUST-002 | I want to see artisan ratings and reviews so I can make an informed decision |
| STK-CUST-003 | I want to book an artisan and receive confirmation so I know the appointment is confirmed |
| STK-CUST-004 | I want to track my booking status so I know what stage my service is at |
| STK-CUST-005 | I want to leave a review after my service is complete so others can benefit from my experience |
| STK-CUST-006 | I want to see a list of my past bookings so I can track my service history |
| STK-CUST-007 | I want to know that the artisan has been verified by the platform so I can trust them |

### 4.2 Artisan Requirements

| ID | Requirement |
|---|---|
| STK-ART-001 | I want to create a professional profile that showcases my skills and past work |
| STK-ART-002 | I want to receive booking requests from customers and manage them in one place |
| STK-ART-003 | I want to be able to accept or decline bookings that don't suit my schedule |
| STK-ART-004 | I want customers to see my ratings and reviews so they choose me over unrated alternatives |
| STK-ART-005 | I want to set my service areas so I only receive relevant booking requests |
| STK-ART-006 | I want to upload portfolio images to demonstrate the quality of my work |
| STK-ART-007 | I want to track my booking history and understand my business performance |

### 4.3 Administrator Requirements

| ID | Requirement |
|---|---|
| STK-ADMIN-001 | I want to review artisan profiles and grant or withhold verification status |
| STK-ADMIN-002 | I want to manage user accounts to enforce platform standards |
| STK-ADMIN-003 | I want to view audit logs to investigate suspicious or problematic activity |
| STK-ADMIN-004 | I want to manage the categories and skills taxonomy to keep it accurate |
| STK-ADMIN-005 | I want to manage disputed bookings to support fair resolutions |

### 4.4 3MTT Evaluator Requirements

| ID | Requirement |
|---|---|
| STK-EVAL-001 | I can access the live application in a browser without installation or credentials |
| STK-EVAL-002 | I can view the source code in a public GitHub repository |
| STK-EVAL-003 | I can watch the two-to-three-minute demo video |
| STK-EVAL-004 | I can read the README and understand what the project does |
| STK-EVAL-005 | I can verify that the core features (profiles, search, booking) all work |

---

## 5. Business Rules Summary

Business rules are formally documented in AC-DOC-006. Key rules referenced here:

| Rule ID | Summary |
|---|---|
| RULE-BOOK-001 | A booking may only be created by a CUSTOMER user |
| RULE-BOOK-002 | A booking may only be accepted or rejected by the ARTISAN to whom it is assigned |
| RULE-BOOK-003 | Status transitions are restricted to the defined allowed-transition map |
| RULE-REV-001 | A review may only be submitted by the CUSTOMER who made the booking |
| RULE-REV-002 | A review may only be submitted when the booking status is COMPLETED |
| RULE-REV-003 | Each booking may have at most one customer review |

---

## 6. Constraints on the Business Solution

| ID | Constraint |
|---|---|
| BC-001 | No real money transfers in the first release; pricing information is display-only |
| BC-002 | The platform must not expose real personal data; all demo profiles use fictional information |
| BC-003 | The artisan verification process is manual (admin-driven); no automated identity checks |
| BC-004 | The geographic scope is Nigeria only in the first release |

---

## 7. Acceptance Criteria

The platform is accepted when:

1. A new customer can register, log in, search artisans by category and state, view a full artisan profile, and submit a booking request — all without any system errors.
2. An artisan can register, complete onboarding, view incoming booking requests, and accept or reject them — all without any system errors.
3. A booking progresses from PENDING through ACCEPTED, IN_PROGRESS, and COMPLETED, with each transition recorded in the audit log.
4. A customer can submit a star rating and review after a booking is COMPLETED, and that review appears on the artisan's public profile.
5. An admin can log in, view all users, update artisan verification status, and view audit logs.
6. All automated tests pass as recorded in AC-DOC-026.
7. The live URL is accessible without installation and the demo video is between two and three minutes.

---

*End of Business Requirements Document*
