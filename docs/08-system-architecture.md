# ArtisanConnect — System Architecture

| Field | Value |
|---|---|
| **Project Name** | ArtisanConnect |
| **Document Title** | System Architecture |
| **Document ID** | AC-DOC-008 |
| **Version** | 0.1 |
| **Status** | Draft |
| **Prepared By** | Technical Lead |
| **Reviewed By** | — |
| **Approved By** | — |
| **Date Created** | 2026-08-02 |
| **Date Updated** | 2026-08-02 |
| **Confidentiality** | Internal |

---

## 1. System Context

ArtisanConnect is a web-based platform facilitating discovery and booking of local artisans in Nigeria.

```mermaid
C4Context
  title System Context diagram for ArtisanConnect

  Person(customer, "Customer", "A user searching for and booking artisans.")
  Person(artisan, "Artisan", "A skilled professional offering services.")
  Person(admin, "Admin", "Platform operator managing users and disputes.")
  
  System(artisanConnect, "ArtisanConnect Platform", "Allows customers to find artisans and manage bookings.")
  
  System_Ext(emailSystem, "Email Provider (Resend)", "Sends transactional emails.")
  System_Ext(storageSystem, "Storage Provider (Cloudinary)", "Stores portfolio and profile images.")

  Rel(customer, artisanConnect, "Searches, Books, Reviews", "HTTPS")
  Rel(artisan, artisanConnect, "Manages Profile, Accepts Bookings", "HTTPS")
  Rel(admin, artisanConnect, "Moderates Platform", "HTTPS")
  
  Rel(artisanConnect, emailSystem, "Sends emails via", "HTTPS API")
  Rel(artisanConnect, storageSystem, "Uploads/serves images via", "HTTPS API")
```

## 2. Container Architecture

```mermaid
C4Container
  title Container diagram for ArtisanConnect

  Person(user, "User", "Customer, Artisan, or Admin")

  System_Boundary(c1, "ArtisanConnect") {
    Container(webApp, "Web Application", "React, Vite, TS", "Provides all UI functionality via SPA.")
    Container(apiApp, "API Application", "Node.js, Express, TS", "Provides RESTful endpoints, enforces business logic and RBAC.")
    ContainerDb(database, "Relational Database", "PostgreSQL", "Stores user data, profiles, bookings, and audit logs.")
  }

  System_Ext(resend, "Resend", "Email Delivery")
  System_Ext(cloudinary, "Cloudinary", "Image Storage")

  Rel(user, webApp, "Visits", "HTTPS")
  Rel(webApp, apiApp, "Makes API calls to", "JSON/HTTPS")
  Rel(apiApp, database, "Reads from and writes to", "Prisma ORM")
  Rel(apiApp, resend, "Sends emails", "HTTPS")
  Rel(apiApp, cloudinary, "Uploads images", "HTTPS")
```

## 3. Deployment Architecture

The application is deployed across several managed cloud services (free tiers for demonstration).

```mermaid
C4Deployment
  title Deployment Architecture (Production)
  
  Deployment_Node(vercel, "Vercel", "Edge Network") {
    Container(frontend, "Web App (SPA)", "React")
  }
  
  Deployment_Node(render, "Render", "Web Service Platform") {
    Container(backend, "API Server", "Node.js Express")
  }
  
  Deployment_Node(neon, "Neon", "Serverless Postgres") {
    ContainerDb(db, "Database", "PostgreSQL 16")
  }
  
  Rel(frontend, backend, "HTTPS API Requests")
  Rel(backend, db, "TCP (TLS)")
```

## 4. Key Architectural Decisions
- **Monorepo**: PNPM Workspaces to share Zod schemas and TypeScript types.
- **Stateless Auth**: JWT Access tokens (short-lived) + HttpOnly rotating refresh tokens.
- **Provider Abstraction**: Adapter pattern used for Storage and Email to support local dev (Mailpit, Local File System).

---
*End of System Architecture*
