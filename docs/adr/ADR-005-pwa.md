# ADR-005: PWA Architecture Approach

| Field | Value |
|---|---|
| **Status** | Approved |
| **Date** | 2026-08-02 |
| **Authors** | Technical Lead |

## Context
The application must be mobile-first and installable as a Progressive Web App (PWA) where supported, but full offline synchronisation is explicitly out of scope for the first release (PROMPT 0).

## Decision
We will configure the Vite PWA plugin (`vite-plugin-pwa`) to provide a web app manifest and basic caching of static assets (App Shell model). 

## Rationale
- **Installability**: Provides the "Add to Home Screen" experience for mobile users.
- **Offline Fallback**: We will provide a static "Offline" page if network connectivity is lost. We will NOT implement complex IndexedDB data synchronization or offline booking capabilities, as this drastically increases complexity and is excluded from the MVP.
- **Vite PWA**: Integrates seamlessly with our Vite React toolchain.

## Consequences
- Requires valid icons and manifest configuration.
- Service worker caching must be configured carefully to avoid serving stale API responses.
