# ADR-002: React and Express Frameworks

| Field | Value |
|---|---|
| **Status** | Approved |
| **Date** | 2026-08-02 |
| **Authors** | Technical Lead |

## Context
The platform requires a robust backend to handle complex authorization and booking lifecycle logic, and a highly interactive frontend for artisan discovery.

## Decision
We will use React (via Vite) for the frontend and Express.js (Node.js) for the backend API, strictly typed with TypeScript.

## Rationale
- **React**: Industry standard for building dynamic, interactive user interfaces. Ecosystem (React Router, TanStack Query, React Hook Form) provides mature tools for state and data fetching.
- **Vite**: Provides significantly faster HMR and build times compared to Create React App or Webpack.
- **Express**: Lightweight, unopinionated backend framework. Allows full control over the request lifecycle, which is essential for implementing strict role-based access control and custom error handling.
- **TypeScript**: Mandated by PROMPT 0. Eliminates whole classes of runtime errors through static analysis.

## Consequences
- Requires manual wiring of API routes and middleware in Express.
- State management and routing in React must be explicitly configured.
