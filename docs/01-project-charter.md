# ArtisanConnect — Project Charter

| Field | Value |
|---|---|
| **Project Name** | ArtisanConnect |
| **Document Title** | Project Charter |
| **Document ID** | AC-DOC-001 |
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
| 0.1 | 2026-08-02 | Technical Lead | Initial draft |

---

## Approval

| Role | Name | Signature | Date |
|---|---|---|---|
| Prepared By | Technical Lead | — | — |
| Reviewed By | — | — | — |
| Approved By | — | — | — |

---

## 1. Project Identity

| Field | Value |
|---|---|
| **Project Name** | ArtisanConnect |
| **Author / Fellow** | Mustapha Ibrahim |
| **Project Reference** | SD-06 — Artisan Finder App |
| **Programme** | 3MTT Nigeria Capstone / Showcase Project |
| **Project Type** | Artisan Finder and Booking Platform |
| **Primary Theme** | Digital Inclusion and Local Economic Empowerment |
| **Secondary Themes** | Digital Marketplace · Future of Work · Entrepreneurship · Employment and Skills · Community Development · Service Accessibility |
| **Start Date** | 2026-08-02 |
| **Target Completion** | TBD (aligned with 3MTT submission deadline) |

---

## 2. Executive Summary

Nigeria has a large and skilled informal artisan workforce — electricians, plumbers, carpenters, tailors, mechanics, and many other trades — whose services are in continuous demand across residential, commercial, and industrial settings. However, a persistent structural gap exists between artisans seeking customers and customers seeking artisans. Discovery relies on word of mouth, roadside signage, and informal referral networks that are unreliable, geographically limited, and offer no accountability framework.

ArtisanConnect is a web-based platform that eliminates this gap. It enables customers to discover, evaluate, and book verified local artisans through a transparent, trustworthy, and efficient digital marketplace. Artisans gain a professional online presence, a structured booking pipeline, and a reputation-building mechanism. The platform directly supports Nigeria's digital economy objectives by formalising the informal services sector and increasing artisan income visibility.

---

## 3. Problem Statement

### 3.1 The Customer Problem
Nigerian customers seeking skilled tradespeople face:
- No centralised or reliable directory of local artisans
- No mechanism to verify artisan qualifications, experience, or identity
- No transparent pricing information before engagement
- No formal booking confirmation, reducing artisan accountability
- No structured feedback or rating system to guide future decisions
- Heavy reliance on referrals that exclude newcomers and underserved areas
- Fraud risk when engaging unknown individuals for home access work

### 3.2 The Artisan Problem
Skilled Nigerian artisans face:
- Limited reach beyond their immediate physical neighbourhood
- No digital presence or professional credibility mechanism
- Income uncertainty due to irregular customer discovery
- No tools to manage appointments, workload, or customer relationships
- Inability to demonstrate portfolio, certifications, or reviews to new customers
- Exclusion from the formal digital economy despite possessing valuable skills

### 3.3 The Market Problem
The broader Nigerian services market lacks:
- A trustworthy intermediary layer between service providers and consumers
- Quality-assurance mechanisms that encourage artisan professionalism
- Data-driven insights into service availability, pricing, and demand across regions

---

## 4. Proposed Solution

ArtisanConnect is a responsive, mobile-first web platform with the following core capabilities:

| Capability | Description |
|---|---|
| **Artisan Profiles** | Verified profiles with portfolio, skills, service areas, ratings, and reviews |
| **Search and Discovery** | Category, skill, location, and availability search with advanced filtering |
| **Booking System** | End-to-end booking lifecycle from request to completion with status tracking |
| **Customer Accounts** | Registration, booking history, saved artisans, review management |
| **Artisan Accounts** | Profile management, booking management, portfolio uploads, earnings visibility |
| **Admin Dashboard** | Platform management, user moderation, verification, audit controls |
| **Review and Rating** | Verified post-booking reviews with star ratings and written feedback |
| **Notifications** | In-app and email notifications for booking events and account activity |
| **Security** | JWT authentication, role-based access, audit logging, secure uploads |

---

## 5. Stakeholders

### 5.1 Primary Stakeholders

| Stakeholder | Role | Interest |
|---|---|---|
| **Customers (End Users)** | Service seekers | Find, book, and review artisans easily and safely |
| **Artisans (End Users)** | Service providers | Gain customers, manage bookings, build reputation |
| **Platform Administrator** | Internal operator | Manage users, enforce quality, review disputes |
| **3MTT Nigeria Programme** | Academic evaluator | Assess capstone submission against SD-06 criteria |

### 5.2 Secondary Stakeholders

| Stakeholder | Role | Interest |
|---|---|---|
| **Development Team** | Builder | Deliver a working, deployable platform |
| **Future Investors / Operators** | Commercial interest | Platform viability and scalability |
| **Nigerian Communities** | Societal beneficiary | Access to affordable, reliable, verified local services |

---

## 6. Project Objectives

| ID | Objective | Measurable Outcome |
|---|---|---|
| OBJ-001 | Satisfy all SD-06 artisan finder requirements | All SD-06 checklist items marked compliant in AC-DOC-025 |
| OBJ-002 | Build a publicly accessible live platform | Functional URL deployed on Vercel and Render; accessible without credentials for browsing |
| OBJ-003 | Enable artisan discovery across Nigeria | Search returns results filtered by category, skill, state, and city |
| OBJ-004 | Deliver a complete booking workflow | Bookings move through all defined lifecycle states with audit trail |
| OBJ-005 | Implement verified artisan profiles | Artisans complete onboarding; admin reviews and sets verification status |
| OBJ-006 | Deliver a secure platform | All security controls in section 11 of PROMPT 0 implemented and documented |
| OBJ-007 | Produce a two-to-three minute demo video | Video recorded, scripted in AC-DOC-030, and submitted |
| OBJ-008 | Produce complete project documentation | All 32 required documents authored and version-controlled in /docs |
| OBJ-009 | Implement automated testing | Unit, integration, and end-to-end test suites with recorded pass results |
| OBJ-010 | Enable CI/CD pipeline | GitHub Actions runs tests and deploys on main branch push |

---

## 7. Scope

### 7.1 In Scope

#### Platform
- PNPM monorepo with separate `apps/web` and `apps/api` packages
- React/Vite/TypeScript frontend deployed to Vercel
- Express/TypeScript/Prisma backend deployed to Render
- PostgreSQL database hosted on Neon
- Cloudinary image storage
- Resend transactional email
- GitHub Actions CI/CD

#### Features (First Release)
All features listed in Section 7 of PROMPT 0 are in scope, including:
- Public marketing website
- Registration and login (CUSTOMER, ARTISAN, ADMIN roles)
- Artisan onboarding and profile management
- Category, skill, and location taxonomy (Nigerian)
- Portfolio upload and management
- Artisan verification workflow (admin-driven)
- Search with filtering (category, skill, state, city, rating, availability)
- Booking creation and full lifecycle management
- Booking history for customers and artisans
- Reviews and star ratings (post-booking only)
- Customer dashboard, artisan dashboard, admin dashboard
- In-app and email notifications
- Secure file uploads (validation, Cloudinary in production)
- Audit logging for security-relevant events
- Application settings
- Full automated test suite (unit, integration, E2E)
- Docker Compose for local development
- Complete documentation suite (32 documents)
- Demo video script and recording guide

#### Nigerian Localisation
- 36 states + FCT Abuja
- Selected major cities and LGAs per state
- Naira (NGN) currency display
- Nigerian international phone format (+234)
- 16 artisan categories from PROMPT 0

### 7.2 Out of Scope (First Release)

| Feature | Reason |
|---|---|
| Online payments / Escrow | Requires payment gateway integration and regulatory considerations |
| Real-time chat | Requires WebSocket infrastructure; increases complexity significantly |
| Live GPS tracking | Native device integration; out of web scope |
| Native Android app | Separate development track |
| Native iOS app | Separate development track |
| Full offline synchronisation | Requires complex service worker + sync architecture |
| AI-powered recommendations | Requires ML infrastructure and training data |
| Subscription billing | Requires payment infrastructure |
| Commission collection | Requires escrow and financial reconciliation |
| Multi-currency support | Single-market launch |
| Government identity-verification API | No verified public integration available |
| Complex dispute arbitration | Manual admin process sufficient for v1 |

---

## 8. Assumptions

| ID | Assumption |
|---|---|
| ASS-001 | The project is evaluated as a capstone/showcase, not a commercial product in production |
| ASS-002 | All demo data is fictional; no real artisan or customer personal data is used |
| ASS-003 | Evaluators have a browser and internet connection; no local installation is required |
| ASS-004 | Free tiers of Vercel, Render, Neon, Cloudinary, and Resend are sufficient for demonstration |
| ASS-005 | The 3MTT submission deadline allows enough time to complete all 32 phases |
| ASS-006 | A single developer (or small team) executes all roles listed in PROMPT 0 |
| ASS-007 | PostgreSQL on Neon (free tier) supports the data volume needed for demonstration |
| ASS-008 | Cloudinary free tier supports the number of portfolio images in the demo dataset |
| ASS-009 | Resend free tier supports email verification and notification volumes in the demo |
| ASS-010 | GitHub Actions free tier minutes are sufficient for CI/CD during development |

---

## 9. Constraints

| ID | Constraint |
|---|---|
| CON-001 | Technology stack is fixed as defined in Section 4 of PROMPT 0 |
| CON-002 | The live submission must be publicly accessible without requiring evaluator credentials |
| CON-003 | Demo video must be two to three minutes; no shorter, no longer |
| CON-004 | All documentation must follow the document-control format in Section 13 of PROMPT 0 |
| CON-005 | No real personal data may appear in demo content |
| CON-006 | The backend must enforce all authorisation; the frontend is not a security boundary |
| CON-007 | Secrets must not be committed to the repository |
| CON-008 | All requirement IDs must follow the naming convention in Section 14 of PROMPT 0 |
| CON-009 | PWA installation is an enhancement; the primary deliverable is the web application |
| CON-010 | Nigerian localisation is mandatory; generic global patterns are not acceptable |

---

## 10. Dependencies

| ID | Dependency | Type | Risk If Unavailable |
|---|---|---|---|
| DEP-001 | GitHub repository (public) | External | CI/CD and source submission fail |
| DEP-002 | Vercel account (free tier) | External | Frontend deployment fails |
| DEP-003 | Render account (free tier) | External | Backend deployment fails |
| DEP-004 | Neon PostgreSQL account (free tier) | External | Production database unavailable |
| DEP-005 | Cloudinary account (free tier) | External | Image uploads fail in production |
| DEP-006 | Resend account (free tier) | External | Transactional email unavailable |
| DEP-007 | Docker Desktop (local) | Local | Local PostgreSQL and Mailpit unavailable |
| DEP-008 | Node.js ≥ 20 LTS | Local/CI | Build fails |
| DEP-009 | PNPM ≥ 9 | Local/CI | Monorepo management fails |
| DEP-010 | 3MTT submission portal access | External | Final submission cannot be lodged |

---

## 11. Project Milestones

| Milestone | Description | Deliverables |
|---|---|---|
| M-01 | Discovery and Documentation | All 13 PROMPT-1 documents complete |
| M-02 | Monorepo and Infrastructure | Monorepo scaffold, Docker Compose, CI skeleton, base configs |
| M-03 | Database and API Foundation | Prisma schema, migrations, core Express API, auth endpoints |
| M-04 | Authentication and Security | JWT + refresh tokens, role-based access, security middleware |
| M-05 | Artisan Profiles and Onboarding | Artisan module, categories, skills, locations, portfolio |
| M-06 | Search and Discovery | Full-text and filtered search, public artisan listing |
| M-07 | Booking System | Booking lifecycle, transitions, audit trail, booking history |
| M-08 | Reviews and Ratings | Post-booking reviews, rating aggregation, artisan score |
| M-09 | Dashboards and Notifications | Customer/artisan/admin dashboards, email/in-app notifications |
| M-10 | Admin Module | Admin dashboard, user management, verification, audit viewer |
| M-11 | Testing | Full unit, integration, and E2E test suites with pass evidence |
| M-12 | Deployment | CI/CD live on Vercel + Render + Neon; URLs verified and working |
| M-13 | Documentation Completion | All 32 documents complete and version-controlled |
| M-14 | Demo Video | Script complete, video recorded, 2–3 minutes, submitted |
| M-15 | 3MTT Submission | All submission materials packaged and lodged |

---

## 12. Success Criteria

| ID | Criterion | Verification Method |
|---|---|---|
| SC-001 | Platform is publicly accessible via HTTPS without login | Manual browser test |
| SC-002 | A visitor can search for artisans by category and location | Manual browser test |
| SC-003 | A customer can register, log in, and make a booking | End-to-end test + manual test |
| SC-004 | An artisan can register, complete onboarding, and manage bookings | End-to-end test + manual test |
| SC-005 | An admin can verify artisans and moderate content | Manual test with admin credentials |
| SC-006 | A customer can leave a review after a completed booking | Manual test |
| SC-007 | All automated tests pass | CI/CD green status recorded in AC-DOC-026 |
| SC-008 | Demo video is between 2 and 3 minutes and demonstrates all core flows | Video runtime check |
| SC-009 | All SD-06 requirements are covered | AC-DOC-025 compliance matrix complete |
| SC-010 | All 32 documents exist and follow document-control format | Document register audit |

---

## 13. Project Roles and Responsibilities

| Role | Responsibilities |
|---|---|
| Lead Architect | Overall technical direction, architectural decisions, ADRs |
| Business Analyst | Requirements, use cases, business rules, traceability |
| Senior Full-Stack Engineer | Feature implementation (frontend and backend) |
| Database Engineer | Schema design, migrations, query optimisation |
| Security Engineer | Auth, RBAC, OWASP controls, security assessment |
| QA Engineer | Test strategy, test cases, test execution, test reports |
| DevOps Engineer | Docker, CI/CD, deployment, infrastructure, monitoring |
| Technical Writer | User manual, admin manual, developer guide, video script |

> Note: In this single-developer capstone project all roles are fulfilled by the author, Mustapha Ibrahim. The role distinction remains for documentation clarity and professional completeness.

---

## 14. Communication and Reporting

Each implementation prompt produces a mandatory completion report containing:
- Work completed
- Files created and modified
- Database changes
- API changes
- UI changes
- Security controls applied
- Tests added and results
- Commands run
- Build results
- Documentation updated
- Risks and known limitations
- Outstanding work
- Recommended next prompt

---

*End of Project Charter*
