# ADR-008: Public Demonstration Deployment Architecture

| Field | Value |
|---|---|
| **Status** | Approved |
| **Date** | 2026-08-02 |
| **Authors** | DevOps Engineer |

## Context
The 3MTT SD-06 capstone project requires a live, publicly accessible URL for evaluators. The deployment must be cost-effective (free tier) while demonstrating professional CI/CD practices.

## Decision
We will deploy using the following cloud providers:
- **Frontend**: Vercel (free tier)
- **Backend API**: Render (free tier, Web Service)
- **Database**: Neon (Serverless PostgreSQL, free tier)
- **Images**: Cloudinary (free tier)
- **Email**: Resend (free tier)
- **CI/CD**: GitHub Actions

## Rationale
- **Vercel**: Best-in-class support for Vite/React applications with automatic PR previews and edge CDN.
- **Render**: Reliable free tier for Node.js Express APIs. 
- **Neon**: Serverless Postgres scales to zero, perfect for low-traffic demo environments.
- **GitHub Actions**: Provides a unified CI pipeline before deployment.

## Consequences
- Render's free tier spins down after 15 minutes of inactivity. Evaluators may experience a 30-60 second "cold start" delay on the first API request. This must be documented in the README and handled gracefully in the frontend UI.
- All secrets must be securely managed via GitHub Secrets, Render Environment Variables, and Vercel Environment Variables.
