# ArtisanConnect — Document Register

| Field | Value |
|---|---|
| **Project Name** | ArtisanConnect |
| **Project Author** | Mustapha Ibrahim |
| **Document Title** | Document Register |
| **Document ID** | AC-DOC-000 |
| **Version** | 0.5 |
| **Status** | Draft |
| **Prepared By** | Lead Architect / Technical Lead |
| **Reviewed By** | — |
| **Approved By** | — |
| **Date Created** | 2026-08-02 |
| **Date Updated** | 2026-08-09 |
| **Confidentiality** | Internal |

---

## Revision History

| Version | Date | Author | Description |
|---|---|---|---|
| 0.1 | 2026-08-02 | Technical Lead | Initial draft — all documents registered at stub status |
| 0.2 | 2026-08-08 | Technical Lead | Register refreshed for Prompt 12–13: deployment/runbook docs, demo script (30), submission content (31), final-submission checklist (32), public-repository checklist (33) |
| 0.3 | 2026-08-08 | Technical Lead | Register refreshed for Prompt 14: ops/maintenance (15), customer manual (16), admin manual (17), release notes (20), handover (24), artisan manual (34); version bumps for 18/19 |
| 0.4 | 2026-08-08 | Technical Lead | Prompt 15: audit reconciliation (RULE-ART-001 public listing, ADMIN-only transition, doc drift) and Word pack generated for all 31 registered docs under `deliverables/word/` |
| 0.5 | 2026-08-09 | Technical Lead | Prompt 15 stop gate: added Final Audit Report (AC-DOC-026), documented Node v24-on-Windows requirement for `argon2`, and re-synced the Word pack (31 → 32 registered docs) |

---

## Approval

| Role | Name | Signature | Date |
|---|---|---|---|
| Prepared By | Technical Lead | — | — |
| Reviewed By | — | — | — |
| Approved By | — | — | — |

---

## 1. Purpose

This register is the single authoritative index of all formal documents produced for the ArtisanConnect project. Every document must be registered here before it is distributed. The register tracks document identity, ownership, current version, status, and location.

---

## 2. Document Status Definitions

| Status | Meaning |
|---|---|
| Draft | Under active authoring; not yet reviewed |
| Under Review | Submitted for review; changes pending |
| Approved | Formally accepted by the authorised approver |
| Superseded | Replaced by a newer version; retained for reference |

---

## 3. Version Convention

| Identifier | Meaning |
|---|---|
| 0.1 | Initial draft |
| 0.2 | Revised draft |
| 1.0 | First approved version |
| 1.1 | Minor revision to approved version |
| 2.0 | Major revision |

---

## 4. Document Register

### 4.1 Foundation and Discovery

| Doc ID | File | Title | Version | Status | Owner | Last Updated |
|---|---|---|---|---|---|---|
| AC-DOC-000 | 00-document-register.md | Document Register | 0.1 | Draft | Technical Lead | 2026-08-02 |
| AC-DOC-001 | 01-project-charter.md | Project Charter | 0.1 | Draft | Technical Lead | 2026-08-02 |
| AC-DOC-002 | 02-business-requirements-document.md | Business Requirements Document | 0.1 | Draft | Business Analyst | 2026-08-02 |
| AC-DOC-003 | 03-software-requirements-specification.md | Software Requirements Specification | 0.1 | Draft | Technical Lead | 2026-08-02 |
| AC-DOC-004 | 04-functional-requirements.md | Functional Requirements | 0.1 | Draft | Technical Lead | 2026-08-02 |
| AC-DOC-005 | 05-non-functional-requirements.md | Non-Functional Requirements | 0.1 | Draft | Technical Lead | 2026-08-02 |
| AC-DOC-006 | 06-business-rules-catalogue.md | Business Rules Catalogue | 0.1 | Draft | Business Analyst | 2026-08-02 |
| AC-DOC-007 | 07-use-cases-and-user-stories.md | Use Cases and User Stories | 0.1 | Draft | Business Analyst | 2026-08-02 |

### 4.2 Architecture and Design

| Doc ID | File | Title | Version | Status | Owner | Last Updated |
|---|---|---|---|---|---|---|
| AC-DOC-008 | 08-system-architecture.md | System Architecture | — | Not Started | Technical Lead | — |
| AC-DOC-009 | 09-database-design.md | Database Design | — | Not Started | Database Engineer | — |
| AC-DOC-010 | 10-api-specification.md | API Specification | 0.1 | In Progress | Technical Lead | 2026-08-07 |
| AC-DOC-011 | 11-ui-ux-specification.md | UI/UX Specification | — | Not Started | UI Lead | — |
| AC-DOC-012 | 12-security-design.md | Security Design | — | Not Started | Security Engineer | — |

### 4.3 Quality Assurance

| Doc ID | File | Title | Version | Status | Owner | Last Updated |
|---|---|---|---|---|---|---|
| AC-DOC-013 | 13-test-strategy.md | Test Strategy | — | Not Started | QA Lead | — |
| AC-DOC-026 | 26-test-report.md | Test Report | — | Not Started | QA Lead | — |

### 4.4 Infrastructure and Operations

| Doc ID | File | Title | Version | Status | Owner | Last Updated |
|---|---|---|---|---|---|---|
| AC-DOC-014 | 14-deployment-and-infrastructure.md | Deployment and Infrastructure | 0.3 | Draft | DevOps Engineer | 2026-08-08 |
| AC-DOC-015 | 15-operations-and-maintenance.md | Operations and Maintenance | 0.1 | Draft | DevOps Engineer | 2026-08-08 |
| AC-DOC-027 | 27-deployment-report.md | Deployment Report | — | Not Started | DevOps Engineer | — |

### 4.5 User Documentation

| Doc ID | File | Title | Version | Status | Owner | Last Updated |
|---|---|---|---|---|---|---|
| AC-DOC-016 | 16-user-manual.md | User Manual (Customer) | 0.1 | Draft | Technical Writer | 2026-08-08 |
| AC-DOC-017 | 17-administrator-manual.md | Administrator Manual | 0.1 | Draft | Technical Writer | 2026-08-08 |
| AC-DOC-018 | 18-developer-guide.md | Developer Guide | 0.3 | Draft | Technical Lead | 2026-08-08 |
| AC-DOC-019 | 19-installation-guide.md | Installation Guide | 0.3 | Draft | Technical Lead | 2026-08-08 |
| AC-DOC-020 | 20-release-notes.md | Release Notes | 0.1 | Draft | Technical Lead | 2026-08-08 |

### 4.6 Risk, Issues and Decisions

| Doc ID | File | Title | Version | Status | Owner | Last Updated |
|---|---|---|---|---|---|---|
| AC-DOC-021 | 21-risk-register.md | Risk Register | 0.2 | Draft | Technical Lead | 2026-08-08 |
| AC-DOC-022 | 22-issue-and-decision-log.md | Issue and Decision Log | 0.5 | Draft | Technical Lead | 2026-08-08 |

### 4.7 Traceability and Compliance

| Doc ID | File | Title | Version | Status | Owner | Last Updated |
|---|---|---|---|---|---|---|
| AC-DOC-023 | 23-requirements-traceability-matrix.md | Requirements Traceability Matrix | 0.4 | Draft | Technical Lead | 2026-08-08 |
| AC-DOC-024 | 24-client-handover-checklist.md | Client Handover Checklist | 0.1 | Draft | Technical Lead | 2026-08-08 |
| AC-DOC-034 | 34-artisan-user-manual.md | Artisan User Manual | 0.1 | Draft | Technical Writer | 2026-08-08 |
| AC-DOC-025 | 25-sd06-compliance-report.md | SD-06 Compliance Report | 0.1 | Draft | Technical Lead | 2026-08-02 |
| AC-DOC-026 | 26-prompt15-final-audit-report.md | Prompt 15 Final Audit Report | 0.1 | Draft | Technical Lead | 2026-08-09 |
| AC-DOC-028 | 28-security-assessment-report.md | Security Assessment Report | — | Not Started | Security Engineer | — |

### 4.8 Project Closure and Submission

| Doc ID | File | Title | Version | Status | Owner | Last Updated |
|---|---|---|---|---|---|---|
| AC-DOC-029 | 29-final-project-report.md | Final Project Report | — | Not Started | Technical Lead | — |
| AC-DOC-030 | 30-demo-video-script.md | Demo Video Script | 0.1 | Draft | Technical Writer | 2026-08-08 |
| AC-DOC-031 | 31-3mtt-submission-content.md | 3MTT Submission Content | 0.2 | Draft | Technical Lead | 2026-08-08 |
| AC-DOC-032 | 32-3mtt-final-submission-checklist.md | 3MTT Final Submission Checklist | 0.1 | Draft | Technical Lead | 2026-08-08 |
| AC-DOC-033 | 33-public-repository-checklist.md | Public Repository Release Checklist | 0.1 | Draft | Technical Lead | 2026-08-08 |

### 4.9 Architecture Decision Records

| Doc ID | File | Title | Version | Status | Owner | Last Updated |
|---|---|---|---|---|---|---|
| ADR-001 | adr/ADR-001-monorepo-structure.md | Monorepo Structure Decision | — | Not Started | Technical Lead | — |
| ADR-002 | adr/ADR-002-frontend-framework.md | Frontend Framework Decision | — | Not Started | Technical Lead | — |
| ADR-003 | adr/ADR-003-backend-framework.md | Backend Framework Decision | — | Not Started | Technical Lead | — |
| ADR-004 | adr/ADR-004-database-orm.md | Database ORM Decision | — | Not Started | Technical Lead | — |
| ADR-005 | adr/ADR-005-authentication-strategy.md | Authentication Strategy Decision | — | Not Started | Security Engineer | — |
| ADR-006 | adr/ADR-006-deployment-targets.md | Deployment Targets Decision | — | Not Started | DevOps Engineer | — |

---

## 5. Document Naming Convention

All document files follow the pattern:

```
NN-kebab-case-title.md
```

Where `NN` is the two-digit sequential number. Architecture Decision Records follow:

```
adr/ADR-NNN-kebab-case-title.md
```

---

## 6. Storage Location

All documents reside under:

```
/docs/
```

within the project repository at the root of the PNPM monorepo.

---

*End of Document Register*
