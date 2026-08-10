# ArtisanConnect — Database Design & Data Dictionary

| Field | Value |
|---|---|
| **Project Name** | ArtisanConnect |
| **Document Title** | Database Design & Data Dictionary |
| **Document ID** | AC-DOC-009 |
| **Version** | 0.1 |
| **Status** | Draft |
| **Prepared By** | Database Engineer |
| **Date Created** | 2026-08-02 |

---

## 1. Entity-Relationship (ER) Diagram

The following diagram illustrates the core relationships between entities in the ArtisanConnect database. The design uses Prisma ORM on a PostgreSQL database.

```mermaid
erDiagram
    User ||--o| CustomerProfile : has
    User ||--o| ArtisanProfile : has
    User ||--o{ Notification : receives
    User ||--o{ UserSession : has
    
    CustomerProfile ||--o{ Booking : creates
    CustomerProfile ||--o{ Review : writes
    
    ArtisanProfile ||--o{ Booking : receives
    ArtisanProfile ||--o{ Review : receives
    ArtisanProfile ||--o{ PortfolioItem : showcases
    ArtisanProfile ||--o{ ArtisanCategory : categorized_as
    ArtisanProfile ||--o{ ArtisanSkill : skilled_in
    ArtisanProfile ||--o{ ArtisanServiceArea : operates_in
    ArtisanProfile ||--o{ VerificationRequest : submits
    
    Category ||--o{ Skill : categorizes
    Category ||--o{ ArtisanCategory : maps_to
    Skill ||--o{ ArtisanSkill : maps_to
    
    State ||--o{ City : contains
    City ||--o{ Address : locates
    City ||--o{ ArtisanServiceArea : defines
    
    Address ||--o{ Booking : occurs_at
    
    Booking ||--o{ BookingStatusHistory : logs
    Booking ||--o| Review : has_one
```

## 2. Data Dictionary

### 2.1 Core Entities

| Table | Description | Primary Key | Key Foreign Keys |
|---|---|---|---|
| `User` | Core authentication entity containing credentials and role. | `id` (UUID) | - |
| `CustomerProfile` | Customer-specific details (names, avatar). | `id` (UUID) | `userId` -> `User.id` |
| `ArtisanProfile` | Artisan-specific details (business name, rating, hourly rate). | `id` (UUID) | `userId` -> `User.id` |

### 2.2 Taxonomy

| Table | Description | Primary Key | Key Foreign Keys |
|---|---|---|---|
| `Category` | High-level trades (e.g., Plumber, Electrician). | `id` (UUID) | - |
| `Skill` | Specific skills within a category (e.g., Pipe Fitting). | `id` (UUID) | `categoryId` -> `Category.id` |
| `ArtisanCategory` | Join table for Artisans and Categories. | `id` (UUID) | `artisanId`, `categoryId` |
| `ArtisanSkill` | Join table for Artisans and Skills. | `id` (UUID) | `artisanId`, `skillId` |

### 2.3 Locations

| Table | Description | Primary Key | Key Foreign Keys |
|---|---|---|---|
| `State` | All 36 Nigerian states + FCT (`name` unique). | `id` (UUID) | - |
| `City` | Cities/LGAs within a state (`@@unique([name, stateId])` holds all 768 LGAs). | `id` (UUID) | `stateId` -> `State.id` |
| `Address` | Physical addresses linked to bookings. | `id` (UUID) | `cityId`, `stateId` |
| `ArtisanServiceArea`| Join table mapping artisans to cities they serve. | `id` (UUID) | `artisanId`, `cityId` |

### 2.4 Transactions

| Table | Description | Primary Key | Key Foreign Keys |
|---|---|---|---|
| `Booking` | A service request from a customer to an artisan. | `id` (UUID) | `customerId`, `artisanId`, `addressId` |
| `BookingStatusHistory`| Audit trail of status changes for a booking. | `id` (UUID) | `bookingId` -> `Booking.id` |
| `Review` | Customer feedback on a completed booking. | `id` (UUID) | `bookingId`, `customerId`, `artisanId` |

## 3. Database Rules & Constraints

1. **Monetary Values**: Stored as `Int` representing minor units (e.g., Kobo) to avoid floating-point inaccuracies.
2. **One Review per Booking**: Enforced via a unique constraint on `Review.bookingId`.
3. **No Duplicate Taxonomy**: Enforced via unique constraints on `[artisanId, categoryId]` and `[artisanId, skillId]`.
4. **Safe Deletion**:
   - `Cascade` is used for cascading user deletions to profiles and tokens.
   - `Restrict` is used for Bookings and Addresses to preserve transaction history and prevent dangling references.

---
*End of Database Design Document*
