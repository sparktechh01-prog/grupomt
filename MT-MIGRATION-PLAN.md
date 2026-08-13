# MT Migration Plan

| Field | Value |
|---|---|
| Version | 0.6 (Phase 2 started — data-model foundation only) |
| Date | 2026-08-13 |
| Status | Draft for architecture and business sign-off — Phase 1 complete; Phase 2 in progress with the user as sole session decision-maker, formal RACI (D0-10) still not named |
| Product owner | Grupo M&T Executive Sponsor (TBD) |
| Technical owner | Engineering Lead / Solution Architect (TBD) |
| Authoritative functional source | `Mapa Funcional Sistema Grupo MT.pdf`, ST-MAP-2026-MT-001 v1.0 |

## Changelog

| Version | Date | Change |
|---|---|---|
| 0.6 | 2026-08-13 | Phase 2 started: `Group`/`Company`/`BankAccount`/`CompanyMembership` data-model foundation (minimal scope, no RBAC/scope-guard yet), designed from a direct read of the functional-map PDF (§02/§03/§23/§24), not just this plan's summary. `session.additionalFields.activeCompanyId` added. Fixed a pre-existing duplicate-migration bug found along the way (would have broken `migrate deploy` on any fresh database). Git initialized this session; see §16. |
| 0.5 | 2026-08-13 | Phase 1 (P1-01–P1-10) executed and validated: secret-handling/Swagger/upload hardening, dependency vulnerabilities (api 18→0, web 20→2 blocked-external), test/lint baseline repair, CI definition, production Dockerfiles + migration job, request-id observability. See §15 for full results and §"Phase 1 residual findings" for what's left. No Phase 2 (schema/multi-company) work performed; no Greenbush data touched. |
| 0.4 | 2026-08-13 | Phase 1 authorised under §14.4 Go/No-Go. Added reversible task register; no Phase 2 work authorised. |
| 0.3 | 2026-08-13 | Analysed `T0-01`–`T0-04` and `D0-01`–`D0-10` by phase dependency; added explicit Phase 1/Phase 2 decision gates. No Phase 1 work started. |
| 0.2 | 2026-08-13 | Phase 0 executed: original mobilisation tasks made traceable; evidence, blockers, decision register and missing-information register added. No application code changed. |
| 0.1 | 2026-08-13 | Initial plan based on repository assessment, dependency audit, and functional map. |

## Table of contents

1. [Executive decision](#1-executive-decision)
2. [Scope, assumptions, and inputs](#2-scope-assumptions-and-inputs)
3. [Target architecture](#3-target-architecture)
4. [Functional and non-functional requirements](#4-functional-and-non-functional-requirements)
5. [Phased delivery plan](#5-phased-delivery-plan)
6. [Data migration and compatibility](#6-data-migration-and-compatibility)
7. [Infrastructure and CI/CD](#7-infrastructure-and-cicd)
8. [Testing, validation, and acceptance](#8-testing-validation-and-acceptance)
9. [Cutover and operational runbook](#9-cutover-and-operational-runbook)
10. [Team, timeline, and governance](#10-team-timeline-and-governance)
11. [Risk register](#11-risk-register)
12. [Required artifacts and open questions](#12-required-artifacts-and-open-questions)
13. [Phase 0 execution register](#13-phase-0-execution-register)
14. [Phase-gate decision analysis](#14-phase-gate-decision-analysis)
15. [Phase 1 execution log](#15-phase-1-execution-log)
16. [Phase 2 execution log](#16-phase-2-execution-log)

## 1. Executive decision

The current Greenbush application is an event-production platform, not a construction platform. It must **not** be converted through branding substitutions or a single destructive database migration. The following is the proposed incremental replacement approach within the existing NestJS/Next.js repository; stakeholder approval remains required (see `D0-04`).

1. Stabilise the existing platform and delivery pipeline.
2. Introduce a mandatory multi-company security boundary.
3. Build construction capabilities in vertical slices behind feature flags.
4. Migrate only data approved as reusable; retain Greenbush data read-only or archive it.
5. Cut over one MT company and a controlled pilot project before group-wide release.

Confidence: high for the technical sequencing; medium for detailed effort until stakeholders confirm data volumes, integrations, hosting, and statutory requirements.

## 2. Scope, assumptions, and inputs

### In scope

- Repository cleanup, MT identity/configuration, security remediation, dependency updates, CI/CD, Docker and observability.
- A single application and PostgreSQL database with logical isolation for Grupo M&T and its companies: M&T Serviços, Maguta Construções, M&T Empreendimentos, and Mbeteti Construções.
- Company context, RBAC, auditability, construction-project hierarchy, budgeting, procurement/stock, BAMs, measurement/facturation, treasury, HR/attendance, fleet, technical archive, subcontractors, tenders, expenses, alerts, and group/company dashboards.
- Controlled migration/archival of reusable master data, documents, users, and audit records.

### Out of scope unless separately approved

- Replacing statutory accounting/payroll systems, banking integrations, e-invoicing integration, BIM, GPS/telematics, biometric attendance, and a native mobile application.
- Historical financial reconciliation beyond imported opening balances.
- A data-lake/warehouse or real-time BI platform. PostgreSQL reporting views and exports are sufficient for phase one.
- Permanent support of the Greenbush event workflow after MT cutover; it is retained only as read-only archive during the agreed retention period.

### Evidence reviewed

| Artifact | Finding / use |
|---|---|
| `Mapa Funcional Sistema Grupo MT.pdf` | Authoritative functional specification: multi-company construction controls and phased roadmap. |
| `PROJECT_MAP.md` | Existing route and Prisma-model inventory. |
| `api/package.json`, `web/package.json`, lockfiles | NestJS 11/Prisma 7 and Next.js 16/React 19 dependency baseline. |
| `api/prisma/schema.prisma`, migrations | Current event-domain model; no Company or tenant scope. |
| `compose.dev.yml`, `api/Dockerfile`, `justfile` | Incomplete/non-production deployment baseline. |
| API and Cypress tests | Broken Jest baseline; event-specific E2E coverage. |
| Repository audit performed 2026-08-13 | Security, branding, deployment, test, dependency and data hygiene findings. |

### Explicit assumptions

- One group owns all four companies and accepts a single logical database with enforced company isolation.
- Portuguese is the initial product language; MZN is default with USD support where contracts require it.
- PostgreSQL remains the system of record; NestJS and Next.js remain the primary implementation stack.
- The deployment target supports managed PostgreSQL, Redis, object storage, secrets management, image registry, and infrastructure-as-code.
- All existing Greenbush records are non-authoritative for MT accounting and construction operations unless explicitly mapped and approved.

## 3. Target architecture

### 3.1 Logical architecture

```text
Web (Next.js) ── same-origin /api proxy ──> API (NestJS)
      │                                           │
      │                                    Auth + company context
      │                                           │
      └──── documents (signed URL) ──> Object storage
                                                  │
                                      PostgreSQL (RLS-ready logical scope)
                                                  │
                                        Redis queues / scheduled alerts
                                                  │
                                      Logs, metrics, traces, audit store
```

### 3.2 Multi-company design

- `Group` owns `Company`; `Company` has legal name, NUIT, contacts, logo, tax regime/rate, currency, bank accounts, alvará and active status.
- `User` remains global. `CompanyMembership` grants a role and permitted scopes (company, project, warehouse where applicable). A session carries an active company context selected after authentication.
- Every company-owned operational record has non-null `companyId`, database foreign key, index, API guard, and service-level scope predicate. No client-supplied `companyId` is trusted.
- Group dashboards aggregate read-only scoped views. Operational creation/editing always uses one active company.
- Shared group masters (person, supplier, catalogue item, vehicle, technical document) have explicit ownership and sharing policy. Cross-company work uses an approved `IntercompanyAllocation`, not duplicated records.
- Start with application-enforced scope plus database constraints. Enable PostgreSQL row-level security after service-account and reporting-query validation; it is a phase-2 hardening gate, not a substitute for API authorization.

### 3.3 Domain modules and dependency order

1. Identity, Company, Membership, RBAC, audit and settings.
2. Project/Work Breakdown Structure: Project -> Building/Lot -> Specialty -> Chapter -> Article.
3. Budget, quantity composition and financial schedule.
4. Technical archive and BAM.
5. Requisition, purchase, supplier, warehouse, stock and delivery.
6. Measurement certificate, invoice reference, receipt and treasury reconciliation.
7. Staff/employment link, attendance, intercompany allocation, subcontractor, fleet and expenses.
8. Alerts, decision engines and group dashboards.

## 4. Functional and non-functional requirements

### Functional requirements

- Strict segregation by company; group read-only consolidation; no orphaned operational record.
- Project cost allocation at project, building/lot, phase/chapter and article level.
- Enforced comparison of planned quantity, BAM status, requisition, purchase, delivery, stock consumption and measurement.
- Measurement certificates with previous/current/cumulative quantities, tax/advance/contingency calculations, approval evidence and invoice linkage.
- Company-specific fiscal numbering, tax, currency and bank details.
- Full actor/time/state audit trail for approvals and material business changes; critical alerts require acknowledged action.
- Role matrix from section 23 of the functional map, including company/project/warehouse scope.

### Non-functional requirements

| Area | Baseline target |
|---|---|
| Availability | 99.5% monthly for production excluding announced maintenance. |
| Performance | p95 API reads <500 ms and writes <1 s at agreed pilot load; dashboard <3 s for one company. |
| Security | TLS in transit, encryption at rest, least privilege, MFA for privileged roles, secrets in vault, OWASP ASVS-aligned review. |
| Recovery | Daily encrypted backups; point-in-time recovery where available; RPO <=24 h and RTO <=4 h until operational targets are agreed. |
| Audit | Immutable append-only operational audit records retained per approved legal policy. |
| Accessibility | WCAG 2.1 AA for new/changed user interfaces. |
| Data | UTF-8, decimal currency/quantities, timezone `Africa/Maputo`, explicit currency and tax metadata. |

## 5. Phased delivery plan

### Phase 0 - Mobilisation and decision baseline (2 weeks, 18 person-days + 20% buffer)

**Objective:** approve scope, sources of truth, ownership, delivery architecture and pilot.

| Item | Owner | Deliverable |
|---|---|---|
| Confirm companies, pilot work, process owners and statutory boundary | Sponsor + Product Owner | Signed scope and RACI |
| Data/integration/infrastructure discovery | Architect + DevOps + Data Lead | Discovery register and access matrix |
| Reconcile PDF requirements into backlog | Product Owner + Construction SME | Prioritised requirements traceability matrix |
| Approve target data model and retention approach | Architecture Review Board | ADR set and migration strategy |

Entry: sponsor nominates decision-makers. Exit: pilot company/project, budget, compliance constraints and success measures are signed off. Rollback: no production change.

### Phase 1 - Security and delivery foundation (3 weeks, 42 person-days + 25% buffer)

**Objective:** make the repository buildable, deployable and safe enough for development.

Tasks: remove tracked uploads/sample client documents; rotate secrets; repair `SERVICE_ACCESS_TOKEN`; remove token logging; protect production Swagger; validate/limit uploads and use private object storage; upgrade audit findings; standardise Node/pnpm/env validation; repair API Jest transforms/mocks and web lint; add CI; create production web/API images and migration job.

Owners: 1 backend engineer, 1 frontend engineer, 1 DevOps/security engineer, QA (0.5), architect (0.25). Entry: Phase 0 approval. Exit: clean build, lint/typecheck, unit suite, image scan and zero high/critical production dependency findings. Rollback: image/tag revert; no schema-breaking change.

### Phase 2 - Multi-company foundation (4 weeks, 72 person-days + 25% buffer)

**Objective:** establish the non-bypassable company boundary before construction data exists.

Tasks: Group/Company/BankAccount/CompanyMembership/CompanyContext/IntercompanyAllocation schema; migration/backfill tooling; company selector; scoped repository/service guard; per-company settings/doc series; RBAC matrix; audit event schema; feature flags; scope-isolation integration tests; optional RLS proof of concept.

Exit criteria: a user cannot retrieve, mutate, export, upload against, or infer another company’s scoped record; group read models remain read-only; migration is reversible during expand phase. Rollback: disable multi-company flag; retain nullable columns until verification passes.

### Phase 3 - Construction project and commercial core (6 weeks, 110 person-days + 25% buffer)

**Objective:** deliver an operable pilot project from setup through budget tracking.

Tasks: construction project contract; work-breakdown tree; articles/quantities/compositions; cost/sales budgets; financial schedule; project states; technical repository; baseline reports and import templates.

Exit: pilot project loads an approved bill of quantities; planned/actual cost is visible by project/building/phase; calculations are tested against signed examples. Rollback: flag off new routes; preserve imported source files and pre-import snapshot.

### Phase 4 - Materials and procurement controls (6 weeks, 108 person-days + 25% buffer)

**Objective:** prevent unapproved/excess material flow.

Tasks: BAM workflow/versioning; requisition approval/quantity controls; supplier and purchase order; warehouse, stock movement, dispatch/delivery discrepancy; provisioning lead times; approval notifications.

Exit: system rejects requisition over approved/planned quantities without authorised override; stock is reconciled in pilot warehouse; audit exists for every approval/state transition. Rollback: retain manual process in parallel for one reporting cycle; export all transactions.

### Phase 5 - Revenue, treasury and cost attribution (6 weeks, 108 person-days + 25% buffer)

**Objective:** close the work-to-cash loop and show reliable project cash position.

Tasks: measurement certificate; variation orders; invoice references; receipts and allocation; retention; cash forecast; general expenses/cost centres; intercompany cost allocation.

Exit: signed pilot auto can be recreated; invoice/receipt reconciliation is correct; cost and cash reports reconcile to approved control workbook. Rollback: dual-run reconciliations; no automatic statutory posting.

### Phase 6 - Resources, fleet, subcontractors, alerts and dashboards (6 weeks, 102 person-days + 25% buffer)

**Objective:** complete operational controls and executive visibility.

Tasks: person/employment/company link; attendance/cost allocation; subcontractor phases/payments; vehicle/trip/fuel/maintenance; alert catalogue and acknowledgement; group/company dashboards; tender/proposal workflow where confirmed.

Exit: agreed alert scenarios fire and are acknowledged; dashboard figures reconcile to Phase 5; UAT for each role passes. Rollback: module flags and exported operational data.

### Phase 7 - Pilot cutover and scale-out (4 weeks, 62 person-days + 30% buffer)

**Objective:** cut over one company/project, stabilise, then prepare remaining companies.

Tasks: dry runs, production migration, training, hypercare, service review, remediation backlog and group rollout decision.

Exit: two complete reporting cycles, agreed support KPIs, sponsor acceptance. Rollback: redeploy prior image; restore backup only for data-corrupting migration; otherwise disable feature and continue manual fallback.

## 6. Data migration and compatibility

### Migration pattern

Use expand/migrate/verify/contract. Add nullable columns and new tables first; backfill with idempotent scripts; validate counts/totals/checksums; switch reads behind a feature flag; make constraints non-null only after sign-off; remove legacy fields only after retention expiry.

### Mapping rules

| Current entity | Treatment | Target |
|---|---|---|
| User / permissions | Reuse after identity review | User + CompanyMembership + scoped role |
| Client | Reuse only if a valid MT counterparty | Client/Employer/Supplier, with consent and company relation |
| Project | Map only approved construction projects | ConstructionProject + WBS |
| Lead / Proposal | Archive or map to Tender; do not force event fields | Tender/Proposal |
| CatalogItem | Curated import only | Group catalogue/material/equipment |
| Staff / Attendance | Reconcile to HR source first | Person + Employment + Attendance/Allocation |
| Attachments / uploads | Virus scan, classify, ownership check, object-storage migration | Technical archive/document |

Consent and ownership: each imported record requires legal owner, originating company, purpose, retention period, classification and approved importer. Do not carry personal/customer data without documented lawful basis and retention approval.

Backward compatibility: legacy routes are retained read-only only during a published transition window. New `/admin` construction routes and APIs are feature-gated by company. No destructive rename or endpoint repurposing without versioning and consumer sign-off.

## 7. Infrastructure and CI/CD

### Environments and IaC

- Environments: local, ephemeral PR, shared integration, staging, production. No production data in lower environments.
- IaC: Terraform is preferred unless the hosting standard mandates CloudFormation. Define network, managed Postgres with PITR, Redis, object storage, KMS, secrets, registry, compute, DNS/TLS, monitoring and alert rules.
- Secrets: vault/managed secret service; CI OIDC federation; no `.env` transfer or secret logging. Separate per-environment credentials and least-privilege database roles.
- Storage: private bucket/container, encryption, lifecycle/retention, malware scan, signed upload/download URLs, audit metadata.

### CI gates

On every PR: frozen install, format/lint, typecheck, unit tests, migration validation, integration tests, dependency/SAST/secret scans, build, container scan, SBOM. On protected release: deploy preview/staging, smoke tests, manual approval, immutable image promotion, migration gate.

### Deployment

Use blue/green application deployment with backward-compatible database migrations. Run migrations as a single controlled job before traffic switch; health checks must use a corrected secret contract and dependency checks. Canary one company/pilot project before wider traffic. Rollback application independently; database rollback requires a tested reverse migration or PITR decision by incident commander.

Cost impact: obtain cloud quotes before Phase 1. Main ongoing costs are managed Postgres/PITR, object storage/egress, Redis, observability retention, WAF and CI runners. Do not introduce Kubernetes, a data warehouse, or a new message broker unless pilot load or platform standards require it.

## 8. Testing, validation, and acceptance

- Unit: calculations, state transitions, authorisation/scoping, tax/currency, alert rules.
- Integration: Prisma migrations, RLS where enabled, API guards, storage, queues, email adapters and imports.
- E2E: company selection; prohibited cross-company action; pilot project creation; BAM-to-requisition; purchase-to-stock; measurement-to-receipt; attendance cost; key alert acknowledgement.
- Data: record counts, referential integrity, per-company totals, decimal rounding, file hash/object checks, sampled business reconciliation.
- Performance: baseline and load test the agreed pilot workload before each production module. Establish query budgets and indexes using production-like anonymised data.
- Security/compliance: SAST/dependency/secret scans, DAST against staging, threat model for tenancy/uploads, RBAC review, penetration test before Phase 7, backup restore exercise, access-log review.

Global acceptance: builds and CI green; no high/critical production dependency vulnerability; no cross-company data access in automated tests; signed UAT; restore tested; operations runbook rehearsed.

## 9. Cutover and operational runbook

### Release sequence

1. Freeze approved pilot master data and announce change window.
2. Verify backups, restore point, image digests, migration checksum and on-call roster.
3. Run migration in dry-run mode; validate counts/totals; obtain go/no-go approval.
4. Deploy green application, run migration job, smoke-test privileged and standard roles, then route pilot traffic.
5. Monitor error rate, authentication failures, queue depth, database connections, cross-company-denial events, upload failures and reconciliation totals for 48 hours.
6. Run daily hypercare triage; maintain manual fallback for the agreed operational process.

### Emergency procedure

- Incident commander owns severity declaration, business communication and rollback decision.
- Stop writes / disable the affected feature flag for suspected data isolation or financial-calculation defects.
- Preserve audit logs, request IDs and deployment metadata; do not alter evidence.
- Revert application for code defects. Use reverse migration/PITR only after data owner and DBA approve impact and RPO/RTO consequence.
- Publish incident summary, corrective actions and customer/data-subject notifications as legally required.

## 10. Team, timeline, and governance

### Staffing

| Role | Average allocation | Skills |
|---|---:|---|
| Product owner + construction SME | 0.6 FTE | Construction processes, UAT, priority decisions |
| Solution architect / TPM | 0.7 FTE | Multi-tenant architecture, delivery governance |
| Backend engineers | 2.0 FTE | NestJS, Prisma/Postgres, APIs, security |
| Frontend engineer | 1.5 FTE | Next.js, accessibility, workflow UX |
| DevOps/security engineer | 0.7 FTE | IaC, CI/CD, cloud, OWASP, observability |
| QA automation engineer | 1.0 FTE | API/E2E/performance testing, test data |
| Data/DB engineer | 0.5 FTE, peaks at cutover | Postgres migrations, reconciliation, backup recovery |

Calendar estimate: 37 weeks nominal, 43-46 weeks including phase buffers and approval latency. Delivery remains contingent on timely stakeholder decisions and access. Phase overlap is allowed only after Phase 2 security boundary; do not parallelise dependent financial/procurement controls before their data model is signed off.

### Governance

- Weekly delivery status: scope, milestones, risks, decision requests, burn-up, defect/security summary.
- Fortnightly architecture review: data model, integrations, ADRs, performance/security findings.
- Phase-end gate: sponsor, product owner, architecture, security, QA and operations sign-offs.
- Change control: material scope, compliance, data migration or go-live-date change needs written impact assessment and sponsor approval.

## 11. Risk register

| Risk | Impact | Likelihood | Mitigation / owner |
|---|---|---|---|
| Branding migration mistaken for functional migration | Critical | High | Enforce Phase 2 gate; product owner owns requirements traceability. |
| Cross-company data exposure | Critical | Medium | Mandatory scope, negative tests, audit, least privilege, RLS hardening; architect/security. |
| Incorrect financial quantities/totals | Critical | Medium | Decimal calculations, signed examples, dual-run reconciliation; finance SME/QA. |
| Incomplete source data or undocumented ownership | High | High | Data inventory, ownership/consent register, staged imports; data lead. |
| Production outage during schema change | High | Medium | Expand/contract migrations, rehearsal, backups/PITR, blue/green; DevOps/DBA. |
| Current security vulnerabilities delay release | High | High | Phase 1 release gate; dependency update/scan and verified lockfiles; security lead. |
| Legacy test/build instability | High | High | Repair baseline before feature work; CI prevents regression; engineering lead. |
| Scope expands into statutory accounting/payroll | High | Medium | Maintain out-of-scope boundary and integration ADR; sponsor. |
| Inadequate construction-domain availability | High | Medium | Named SME, weekly UAT and scenario sign-off; product owner. |
| Low adoption / parallel spreadsheets persist | Medium | High | Pilot champions, imports, training, operational reports, staged decommission; change lead. |

## 12. Required artifacts and open questions

### Required before final plan sign-off

- Read access to current hosting, DNS, CI, cloud billing, image registry, monitoring, Postgres/Redis topology and backup policy.
- Existing data extracts and data dictionary for spreadsheets: BAMs, quantities, schedules, measurements, investment map, procurement, warehouse, staff/payroll link, fleet and finance.
- Company legal/tax/banking data, document-series rules, retention policy, contracts and approval limits.
- Integration contracts for accounting, payroll, banking, email, object storage, identity/MFA, document signing, fleet and biometric systems where applicable.
- Named sponsor, product owner, finance owner, technical director, warehouse lead, HR lead, compliance/privacy contact, operations/on-call lead and acceptance signatories.
- Current audit report evidence, vulnerability-remediation policy, penetration-test requirement, and Mozambique legal/privacy counsel guidance.

### Decisions required

1. Confirm pilot company, project, user roles and cutover date.
2. Confirm whether Greenbush historic data is archived, exported, or retained read-only, and for how long.
3. Confirm cloud/provider, IaC standard, data residency, RPO/RTO, uptime and support-hours targets.
4. Confirm accounting/payroll/fiscal integrations and statutory responsibilities.
5. Approve the multi-company schema/tenant boundary and whether PostgreSQL RLS is required at go-live.
6. Approve security controls: MFA, document classification/retention, incident-notification process and external penetration testing.

## 13. Phase 0 execution register

**Phase boundary:** this register records discovery and decisions only. No Phase 1+ code, schema, dependency, infrastructure, or deployment changes were made.

### Status definitions

- `TODO`: not yet investigated.
- `IN_PROGRESS`: investigation has started and no external decision currently prevents its completion.
- `BLOCKED`: completion depends on a stakeholder decision, access, or source artifact not present in the repository.
- `DONE`: conclusion is directly evidenced and needs no external decision to state.

### Original Phase 0 tasks, now traceable

| ID | Status | Original task / objective | Technically determined | Stakeholder dependency / blocking condition | Evidence |
|---|---|---|---|---|---|
| T0-01 | `BLOCKED` | Confirm companies, pilot work, process owners and statutory boundary; produce signed scope and RACI. | The functional map identifies four companies: **M&T Serviços, Lda; Maguta Construções, Lda; M&T Empreendimentos, Lda; Mbeteti Construções, Lda**. It identifies Hospital Distrital de Vilankulo as a worked project example, not as an approved pilot. | [DECISION REQUIRED] Name the pilot company, pilot project, executive sponsor, product owner, process owners, statutory-accounting boundary, and RACI. | Functional map cover and §02; functional map §05 uses Hospital Distrital de Vilankulo as an example. No RACI, stakeholder list, pilot approval, or legal mandate exists in repository. |
| T0-02 | `BLOCKED` | Data, integration and infrastructure discovery; produce discovery register and access matrix. | Current local runtime is PostgreSQL 16 + Redis 7 (`compose.dev.yml`), API is NestJS/Prisma, web is Next.js; email uses SMTP, file storage can use Vercel Blob or local disk. The repository contains no CI workflow, IaC, production deployment manifest, cloud account/configuration, monitoring configuration, or integration contract. | [DECISION REQUIRED] Grant read access or provide exports for cloud/DNS/registry/CI/monitoring/backup configuration and all corporate integration contracts. | `api/package.json`, `web/package.json`, `compose.dev.yml`, `api/.env.example`, `api/src/common/blob-storage.service.ts`; repository file inventory found only `api/Dockerfile` and no `.github`, Terraform, Kubernetes, Helm, CloudFormation, or CI file. |
| T0-03 | `BLOCKED` | Reconcile the functional map into a prioritised requirements traceability matrix. | The PDF is authoritative and specifies multi-company foundation, project/WBS/budget, BAM/materials/procurement/stock, measurement/treasury, people/fleet/subcontractors, alerts and RBAC. Its own §25 starts with group foundation and then projects/budget before administrative expansion. | [DECISION REQUIRED] Product Owner and construction SME must validate priority, regulatory constraints, pilot process variants, and acceptance examples; the repository cannot decide business priority. | Functional map §§01-25, especially §§02, 05-13, 16-23 and §25; current `PROJECT_MAP.md` and Prisma schema show event-domain functionality rather than construction coverage. |
| T0-04 | `BLOCKED` | Approve target data model and retention approach; produce ADRs and migration strategy. | Current Prisma schema has no `Company`/tenant scope. The proposed target needs `Group`, `Company`, company membership/context and mandatory `company_id` operational scope. An expand/migrate/verify/contract strategy is technically appropriate. Existing tracked uploads include Greenbush materials and must not be treated as approved MT migration data. | [DECISION REQUIRED] Approve tenancy boundary/RLS posture; authorise migration of each data class; select archive vs read-only vs export retention; appoint legal data owner and retention periods. | `api/prisma/schema.prisma`; `api/uploads` tracked files; functional map §§02, 03, 15, 24; prior repository audit results recorded in this plan. |

### Phase 0 evidence tasks completed

| ID | Status | Conclusion | Evidence |
|---|---|---|---|
| T0-05 | `DONE` | Functional source of truth established: `Mapa Funcional Sistema Grupo MT.pdf` (ST-MAP-2026-MT-001 v1.0) is the authoritative specification. `PROJECT_MAP.md` is the current code/route/schema inventory, not a business source of truth. | User instruction; functional-map cover; `PROJECT_MAP.md`. |
| T0-06 | `DONE` | The current application is a Greenbush event-production system. Its current domain includes leads/orders, proposals, event projects, catalog/equipment, staff, client portal, finance and notifications; it is not multi-company construction software. | Root/API/web READMEs; `PROJECT_MAP.md`; `api/prisma/schema.prisma`; audit findings. |
| T0-07 | `DONE` | Current technical baseline identified: NestJS 11 + Prisma 7 API, Next.js 16.2.6 + React 19 web, PostgreSQL + Redis local compose, Better Auth, SMTP mail, optional Vercel Blob/local file storage. | `api/package.json`, `web/package.json`, `compose.dev.yml`, `api/.env.example`, `api/src/auth/auth.config.ts`, `api/src/common/blob-storage.service.ts`. |
| T0-08 | `DONE` | Existing technical integration points are SMTP email, PostgreSQL, Redis/BullMQ, Better Auth session/authentication, Vercel Blob-compatible storage and a client portal. No accounting, payroll, banking, fiscal, ERP, fleet, biometric, SSO/MFA provider, or external construction-system integration is evidenced. | API imports/configuration and source search; no connector/configuration artifacts found for the absent systems. |
| T0-09 | `DONE` | Current deployment evidence is development-only: `compose.dev.yml` supplies Postgres/Redis and `api/Dockerfile` builds the API. No web Dockerfile, production deployment definition, CI/CD pipeline, IaC, cloud account, backup policy, monitoring or alerting configuration is present. | `compose.dev.yml`, `api/Dockerfile`, root file inventory, repository search. |
| T0-10 | `DONE` | Initial technical migration posture established: preserve legacy Greenbush records as untrusted legacy data; assess each class independently; use expand/migrate/verify/contract and feature-gated read switching; do not delete or convert records until owner/legal approval. | Current event-domain schema; tracked uploads; functional map §24 audit/retention principles; migration pattern in §6 of this plan. |

### Required Phase 0 decisions and information gaps

| ID | Status | Decision / missing information | Why it cannot be inferred | Required owner / artifact |
|---|---|---|---|---|
| D0-01 | `BLOCKED` | Select pilot company and named pilot construction project; nominate pilot users/roles and target date. | The PDF has an example project only; no approved pilot exists in code, docs or configuration. | Executive Sponsor + Direcção Técnica: signed pilot charter. |
| D0-02 | `BLOCKED` | Confirm legal identities, NUITs, tax regimes/rates, bank accounts, alvará data, document series and fiscal obligations for every company. | Names in the PDF do not establish legal/fiscal master data or obligations. | Finance/Legal: company-master and tax/fiscal policy. |
| D0-03 | `BLOCKED` | Confirm which PDF processes are mandatory for pilot versus later rollout, and provide signed calculation/workflow examples. | The PDF specifies broad scope but cannot choose the business priority or local exception rules. | Product Owner + Construction/Finance SMEs: prioritised traceability matrix and UAT cases. |
| D0-04 | `BLOCKED` | Approve target tenancy model, including whether PostgreSQL RLS is mandatory at go-live and group-view permissions. | It is a risk/security and governance decision, not deducible from code. | Architecture Review Board + Security + Sponsor: ADR. |
| D0-05 | `BLOCKED` | Decide Greenbush data disposition per class: archive, read-only retention, export/delete, or approved transformation; set retention periods and lawful basis. | Repository data cannot establish ownership, consent, contractual retention or legal basis. | Legal/Privacy + Data Owner: retention and migration register. |
| D0-06 | `BLOCKED` | Provide deployment provider/account, CI, DNS, registry, observability, secret-vault and backup/PITR access/policy. | No production infrastructure artifacts or credentials are in scope/repository. | DevOps/IT owner: access matrix and architecture diagram. |
| D0-07 | `BLOCKED` | Confirm external integrations: accounting, payroll/INSS, banking, e-invoicing, identity/MFA, document signing, fleet/GPS and biometric attendance. | None is configured or documented in repository; their applicability is business-specific. | Process owners + IT: contracts, APIs, sandbox credentials and data owners. |
| D0-08 | `BLOCKED` | Set availability, support hours, RPO, RTO, data residency and budget/cost ceiling. | The prior 99.5% / 24h / 4h figures are planning targets only, not approved service objectives. | Sponsor + IT/Operations + Finance: service-level and DR approval. |
| D0-09 | `BLOCKED` | Confirm privacy, employment-record, tax/audit and document-retention requirements applicable in Mozambique and to the group’s contracts. | No legal opinion, policy, jurisdictional requirement or data-classification policy is present. | Legal/Compliance: written requirements and retention schedule. |
| D0-10 | `BLOCKED` | Nominate Executive Sponsor, Product Owner, Finance Owner, Technical Director, Warehouse Lead, HR Lead, Security/Privacy contact, Operations owner and acceptance signatories. | Current plan labels all such roles TBD; repository contains no stakeholder directory. | Grupo M&T leadership: signed RACI. |

### Confirmed versus proposed architecture and recovery posture

| Topic | Phase 0 status | Evidence / constraint |
|---|---|---|
| Target architecture | `IN_PROGRESS` | The technical target in §3 is a **proposed** single logical PostgreSQL tenancy with application scoping, database constraints, scoped memberships and later RLS hardening. It is not approved until `D0-04`. |
| Deployment environment | `BLOCKED` | Only local Docker Compose evidence exists. Production hosting and staging are unknown (`D0-06`). |
| Security baseline | `IN_PROGRESS` | Existing code uses Better Auth, Helmet, throttling, validation and audit logging, but audit evidence found vulnerable dependencies, public/local upload risk, token/config mismatch and no production controls. Final MFA, encryption/KMS, WAF, monitoring and access policies require `D0-06`, `D0-07` and `D0-09`. |
| Legal/fiscal requirements | `BLOCKED` | The functional map requires company NUIT/tax/bank/document handling; exact laws, tax rules, e-invoicing and retention requirements are not in the repository (`D0-02`, `D0-09`). |
| RPO/RTO | `BLOCKED` | The values in §4 are provisional planning targets and must not be used as an operational commitment until `D0-08`. |
| Greenbush archive/retention | `BLOCKED` | The initial technical strategy is stated in `T0-10`; retention, ownership, lawful basis and operational disposition require `D0-05`. |

### Phase 0 exit gate

Phase 0 discovery and evidence collection are **complete**. Its outstanding decisions are intentionally carried into the phase gates in §14: only the decisions listed as mandatory for a given phase must be approved before that phase starts. All remaining decisions must be resolved or formally accepted as deferred risks by the named sponsor before their stated latest-safe point.

## 14. Phase-gate decision analysis

**Scope of this analysis:** this section classifies decisions by the earliest point at which they are needed. `Does not block Phase 1 start` never means that the decision is unnecessary; it means repository-only, reversible Phase 1 work can proceed without it. Any destructive operation on Greenbush data remains blocked until `D0-05` and `D0-09` are resolved.

### Analysis of blocked original tasks

| Item | Necessary decision | Why it is necessary | Phase impact | Minimum to unblock | Safe to defer without rework |
|---|---|---|---|---|---|
| T0-01 | Nominate accountable sponsor, technical delivery/security owner and Phase 1 change approver; subsequently name pilot, process owners and full RACI. | Security and repository changes need authority and an escalation path; pilot/process design is business-owned. | **Phase 1:** blocks start only until the minimum three accountable roles are named. **Phase 2:** full RACI and company/process owners required before acceptance. **Phase 3:** approved pilot required. | Names, contact/escalation route, authority to approve Phase 1 scope; no pilot data is needed for Phase 1. | Pilot company/project and detailed operational RACI may wait until Phase 3 planning. |
| T0-02 | Select/provide CI and deployment ownership/access; provide current environment and integration inventory. | CI, image publishing, staging, secrets and recovery cannot be configured or validated without a platform owner and access. | **Phase 1:** does not block source-only remediation, but blocks CI/CD, image publication and deployment deliverables/exit. **Phase 2:** blocks staging validation and deployment of the multi-company boundary. | CI platform/repository owner, staging/production platform owner, and read access or approved architecture exports; integrations may be documented as “none for Phase 1”. | Accounting/payroll/bank/fleet integration contracts can wait for their respective domain phases. |
| T0-03 | Confirm pilot process priority and supply signed workflow/calculation examples. | The functional map defines required capabilities, but not the pilot’s chosen sequence, exceptions or acceptance values. | **Phase 1:** no block. **Phase 2:** no block to generic tenancy foundation. **Phase 3+:** blocks project/budget implementation and UAT design. | Prioritised pilot process list, named SMEs and at least one approved example each for quantity/budget/measurement calculations. | Non-pilot modules and detailed later-phase workflows can remain open until their planning gate. |
| T0-04 | Approve multi-company data model/ADR and Greenbush retention/migration governance. | `Company`, scope, membership and audit design become expensive to change after schema/API work begins; retention governs irreversible data handling. | **Phase 1:** target-model approval does not block technical debt/security work; data deletion/export is blocked. **Phase 2:** blocks start. **Phase 3+:** blocks all real-data migration. | Signed ADR for tenant boundary, company context, group view and RLS decision; named data owner; decision to preserve legacy data untouched until formal retention decision. | Exact legacy retention duration and field-by-field transformation may wait, provided no legacy data is deleted, exported or migrated. |

### Analysis of individual decisions

| ID | Necessary decision | Why it is necessary | Phase impact | Minimum to unblock | Safe to defer without rework |
|---|---|---|---|---|---|
| D0-01 | Select pilot company, construction project, users/roles and target date. | A pilot determines real workflow, data, UAT and cutover scope. | Does **not** block Phase 1 or generic Phase 2 foundation. Blocks Phase 3 pilot implementation, UAT and Phase 7 cutover. | Legal company name, project identifier, pilot sponsor, core roles and target window. | Target date and full user roster may be refined before Phase 3 planning; do not defer company/project selection past that gate. |
| D0-02 | Confirm company legal/fiscal master data and document-series obligations. | Per-company fields, tax calculation, document numbering and legal ownership cannot be safely finalised from company names alone. | Does **not** block Phase 1. Blocks Phase 2 company-master acceptance and all fiscal/commercial phases. | Legal name, NUIT, active status, currency, tax regime/rate source, primary address/contact, and owner for later bank/document-series data. | Bank accounts, detailed alvará and final document-series configuration may wait until the fiscal/commercial module, if placeholders are not used as production values. |
| D0-03 | Confirm pilot process priority, rules and calculation examples. | Priorities determine what “done” means for construction workflows and financial controls. | Does **not** block Phases 1–2. Blocks Phase 3 and subsequent domain delivery for any unconfirmed process. | Ordered pilot modules, exception/approval rules, named SMEs and signed sample calculations. | Later non-pilot processes may remain open until their own phase gate. |
| D0-04 | Approve tenant boundary, group-view access and RLS-at-go-live posture. | This controls schema shape, authorization model, API design and security test design. | Does **not** block Phase 1. **Blocks Phase 2 start.** | Signed ADR selecting single logical database with mandatory company scope or an alternative; group read-only policy; RLS required/not required and rationale. | RLS rollout mechanics can be scheduled within Phase 2 after the yes/no policy is approved. |
| D0-05 | Decide disposition, ownership and retention of Greenbush data by data class. | Deletion, export, migration and access to personal/client documents require ownership and lawful retention decisions. | Does **not** block Phase 1 start if it is non-destructive. Blocks any Phase 1 removal of tracked uploads and all real-data migration from Phase 2 onward. | Named data owner; explicit “preserve untouched” instruction or approved class-level archive/read-only/export/delete treatment. | Final retention durations and transformations can wait while the data is quarantined/read-only and no irreversible action is taken. |
| D0-06 | Confirm deployment provider, CI, environments, access, secrets, monitoring and backup/PITR policy. | Deployment, staging, secret rotation, CI/CD, recovery tests and production security controls need a real platform. | Does **not** block local/repository Phase 1 remediation. Blocks Phase 1 CI/CD/deployment completion and Phase 2 staging validation. | Platform/CI owner, hosting target, staging availability or approved creation path, secret-management owner and read-only architecture/backup evidence. | Production sizing/cost optimisation may wait until load forecasts; platform and security ownership may not. |
| D0-07 | Confirm external integration scope and owners. | Integration boundaries alter data contracts, security and sequencing, but no external integration is evidenced today. | Does **not** block Phases 1–2. Blocks the respective later module only when an integration is approved as required. | Per integration: required/not required, owner, system of record, API/documentation and sandbox path. | Any integration not needed by pilot can remain open until the associated domain phase. |
| D0-08 | Approve availability, support, RPO/RTO, residency and cost objectives. | These determine backup, monitoring, support and production architecture commitments. | Does **not** block Phase 1 start or Phase 2 development with synthetic data. Blocks production/staging operational acceptance, DR implementation and Phase 7 cutover. | Service owner; target RPO/RTO, support hours, allowed data location, budget guardrail and DR approver. | Performance sizing and exact cost forecast may wait until pilot load data exists, within the agreed service envelope. |
| D0-09 | Confirm privacy, employment, tax/audit and retention obligations. | Personal, financial and employment data needs a lawful basis, safeguards and retention controls. | Does **not** block non-destructive Phase 1 remediation. Blocks data disposal/export and use of real personal/financial data in Phase 2+ migration/UAT. | Applicable jurisdictions, legal/privacy owner, data categories, minimum retention and handling restrictions. | Detailed records schedule may wait if real data stays out of lower environments and is not transformed/deleted. |
| D0-10 | Nominate sponsor, product, finance, technical, security/privacy, operations and acceptance owners. | Decisions otherwise have no accountable approver, escalation route or sign-off authority. | **Blocks Phase 1 start** until a minimum sponsor, technical delivery/security owner and change approver exist. Blocks Phase 2 acceptance until full required RACI exists. | Three minimum named roles for Phase 1: sponsor/change approver, technical delivery owner, security/operations escalation owner. | Warehouse, HR, finance and detailed module acceptance owners may be named before their associated module phase, except Finance/Legal are needed for `D0-02`. |

### 14.1 Decisions mandatory before Phase 1

The following are the minimum Go conditions to begin **reversible, repository-only** Phase 1 work:

1. `D0-10` / `T0-01`: named sponsor/change approver, technical delivery owner and security/operations escalation owner.
2. Written authority from that sponsor defining Phase 1 as non-destructive until `D0-05` and `D0-09` are resolved; specifically, no deletion/export/migration of Greenbush data or documents.
3. If Phase 1 includes CI publication, staging deployment, secret rotation against real services, or removal of tracked uploads: the relevant minimum access/ownership from `D0-06`, plus the applicable data-handling approval from `D0-05`/`D0-09`, is mandatory **before that individual action**.

`D0-01`, `D0-02`, `D0-03`, `D0-04`, `D0-07` and `D0-08` may remain pending when initiating this limited Phase 1 scope.

### 14.2 Decisions mandatory before Phase 2

Before starting the multi-company schema/API/security boundary, approve:

1. `D0-04` / `T0-04`: tenant-boundary ADR, group-view policy and RLS-at-go-live decision.
2. `D0-02`: minimum company legal master and tax ownership required to model `Company` correctly.
3. `D0-10` / `T0-01`: full Phase 2 RACI for product, architecture, finance/legal, security/privacy and operational acceptance.
4. `D0-06` / `T0-02`: staging/deployment and secrets/backup ownership sufficient to validate scope isolation outside a developer machine.
5. `D0-09`: legal/privacy handling rules before any real personal or financial data is migrated or used in UAT.

### 14.3 Decisions that can remain open during implementation

| Decision | Latest safe decision point | Constraint while open |
|---|---|---|
| D0-01 pilot company/project | Before Phase 3 planning | Do not build or claim pilot-specific workflows/UAT/cutover. |
| D0-03 pilot priorities/examples | Before Phase 3 planning; per later module thereafter | Limit work to approved generic foundation and do not implement domain exceptions. |
| D0-05 detailed retention/disposition | Before any data deletion, export, transformation or real-data migration | Quarantine/preserve legacy data; no irreversible handling. |
| D0-07 external integrations | Before the affected domain module begins | Design adapters only after system-of-record and contract are confirmed; no speculative connectors. |
| D0-08 final service levels/RPO/RTO/cost | Before staging/production operational acceptance and Phase 7 | Do not claim operational SLA or DR compliance; use synthetic data for development. |
| D0-02 deferred company details | Before fiscal/commercial configuration | Do not use placeholder fiscal/bank/document-series values in production. |

### 14.4 Phase 1 Go/No-Go

**GO for limited Phase 1 only when:**

- A sponsor/change approver, technical delivery owner and security/operations escalation owner are named (`D0-10`, minimum `T0-01`).
- The sponsor authorises a non-destructive Phase 1 scope.
- For any real-service action, its platform owner/access is available (`D0-06`); for any legacy-data action, data/privacy approval is available (`D0-05`, `D0-09`).

**May remain pending at Phase 1 start:** `D0-01` pilot, `D0-02` full legal/fiscal master, `D0-03` workflow priorities, `D0-04` tenancy ADR, `D0-07` integrations and `D0-08` service objectives. These decisions must be resolved at the gates stated above; their pending status does not authorise Phase 2.

**NO-GO:** no named accountable approvers, no non-destructive scope authority, or an attempt to delete/export/migrate Greenbush data without the applicable owner/legal approval.

## 15. Phase 1 execution log

**Authorisation:** user authorised Phase 1 on 2026-08-13 under §14.4, limited to reversible, non-destructive changes. No production migration, schema change, Greenbush-data removal/export/migration, or Phase 2 work is permitted.

| ID | Status | Task | Reversibility / boundary | Files / commands / result |
|---|---|---|---|---|
| P1-01 | `DONE` (code); local `.env` fix `BLOCKED` on user | Standardise `SERVICE_ACCESS_TOKEN` and remove health-token logging. | Source/config-example and test-only changes; no secret values or `.env` data changed. | Audited every logger/console call site — no code path logs the token or `Authorization` header. Found the real defect instead: `api/.env` line 10 has a typo, `SERVICE_ACCES_TOKEN` (missing an "S"), so `process.env.SERVICE_ACCESS_TOKEN` is silently `undefined` and `/api/health/so` always returns 401 regardless of the token sent. `api/.env.example` already has the correct name. Per this row's own boundary, the real `.env` was intentionally left untouched — fix the key name yourself, or ask me to do it as an explicit exception. `api/src/config/validate-env.ts` (new, see P1-05) now logs a loud warning naming this exact variable at every real server startup so the misconfiguration can't go unnoticed again. |
| P1-02 | `DONE` | Restrict Swagger exposure. | Configuration-only; Swagger can be re-enabled through an explicit environment flag. | `api/src/main.ts`: `swaggerEnabled` now requires `ENABLE_SWAGGER=true` **and** `NODE_ENV!=='production'` — Swagger UI/JSON can no longer be exposed in production even if the flag is left on by mistake. `api/.env.example` comment updated to match. |
| P1-03 | `DONE` | Harden upload entry points. | Adds validation and request limits only; does not alter existing uploads or storage objects. | All 8 `FileInterceptor(...)` call sites (leads, proposals, projects ×2, financial, attendance ×3) previously had no multer-level limits — an oversized/arbitrary-type file was fully buffered into memory before `BlobStorageService` rejected it after the fact. Added `api/src/common/upload.constants.ts` (shared `UPLOAD_OPTIONS`: size cap from `UPLOAD_MAX_FILE_SIZE_BYTES`, `files: 1`, MIME allowlist) and wired it into every call site. |
| P1-04 | `DONE` | Resolve production dependency vulnerabilities within compatible patch/minor ranges. | Lockfile/package changes only; no database change. | `pnpm audit --prod`: api 18→0 (was 5 high/11 moderate/2 low), web 20→2 (was 11 high/8 moderate/1 low). Fixed via `pnpm-workspace.yaml` `overrides` (transitive: multer, fast-uri, js-yaml, hono, @hono/node-server, body-parser, qs, valibot, undici on api; postcss, nanoid, sharp, dompurify on web) plus a direct `next` bump 16.2.6→16.2.12 (same-minor patch release, fixes 4 high-severity Next.js findings). Full tree (incl. devDependencies) also audited clean on api. Residual: **2 high findings remain on web, both `xlsx`** — npm's registry only has 0.18.5 published; SheetJS ships 0.19.3+/0.20.2+ (the patched versions) only via their own CDN (`cdn.sheetjs.com`), not npm. Fixing this needs an explicit decision (trust the external CDN source, or replace `xlsx`) — not something to silently script in. |
| P1-05 | `DONE` | Standardise Node, pnpm and environment validation. | Manifest/example/config changes only; existing user `.env` preserved. | Added `engines.node` (`>=20.9.0`) + pinned `packageManager: pnpm@11.9.0` to both `api/package.json` and `web/package.json`; root `.nvmrc` (`22`). Removed `web/bun.lock` (stale — pnpm is the declared package manager; the repo has run both at different times) and the dead Bun-only `ignoreScripts`/`trustedDependencies` package.json keys (pnpm's real equivalent, `allowBuilds`, already lived in `pnpm-workspace.yaml`). Added `api/src/config/validate-env.ts`, called from `bootstrap()` in `main.ts` (not from `ConfigModule.forRoot`, deliberately — ordering that way would hard-crash the whole app, not just the health endpoint, on the exact P1-01 typo): hard-fails startup if `DATABASE_URL`/`BETTER_AUTH_SECRET`/`WEB_ORIGIN` are missing, warns (doesn't crash) if `SERVICE_*` observability vars are missing/short. |
| P1-06 | `DONE` | Repair API test and web lint/typecheck baseline. | Test/tooling configuration and minimal source-format changes only. | **API unit tests:** were `2 suites failing / 1 passing`, only 1 test actually ran. Root causes: (1) jest `transform` regex excluded `.tsx` (broke the mailer's React-email templates); (2) `users.controller.spec.ts` / `users.service.spec.ts` mocked `../generated/prisma/client` down to `{ PrismaClient: jest.fn() }`, stripping the `PermissionSection`/`PermissionLevel` enums a DTO's `@IsEnum()` decorator needs at class-definition time. Fixed both; now **3/3 suites, 13/13 tests pass**. **API e2e:** didn't boot at all (`test/jest-e2e.json` had no `moduleNameMapper` for the generated client's `.js`-suffixed relative imports, then hit an ESM-only `.mjs` in `@thallesp/nestjs-better-auth`, then Prisma 7's WASM query-compiler needing `--experimental-vm-modules` with no live DB available anyway). Fixed by aligning `jest-e2e.json` with the working unit config, mocking better-auth/`auth.config`/`better-auth/crypto` (same pattern already used in the unit specs), and overriding `PrismaService` with a no-op stub via `.overrideProvider()` — this suite was never going to reach a real Postgres in CI without one. Now **3/3 e2e tests pass**. **API lint:** `pnpm run lint` (has `--fix`) auto-fixed formatting, 417→207 problems; remaining 191 errors/16 warnings are pre-existing `@typescript-eslint/no-unsafe-*` (loosely-typed Better Auth admin-plugin responses) — cataloged, not blindly fixed (each needs a real type, not a mechanical rule). **Web:** `node_modules/.bin` was entirely missing (previous install never linked bins — root cause likely the leftover Bun tooling from P1-05); clean reinstall fixed it. `biome check --write` (safe fixes only) dropped 289→96 errors, 64→61 warnings; remaining need judgment (35 `useKeyWithClickEvents` / 17 `noStaticElementInteractions` a11y, 45 `noNonNullAssertion`, 18 `noArrayIndexKey`, 17 `useExhaustiveDependencies` — two sampled hook-dep "fixes" would have changed real runtime behavior, confirming these can't be auto-applied blind). `tsc --noEmit` and `next build` both clean. **Security finding surfaced along the way (not fixed — flagging, not silently patching):** `web/src/app/(dashboard)/admin/projects/[id]/page.tsx:1265` renders `project.description` via `dangerouslySetInnerHTML` with no sanitization — stored-XSS risk if that field can ever carry attacker-influenced HTML (it's Tiptap rich-text input). Recommend a sanitizer (e.g. `dompurify`) before Phase 2. |
| P1-07 | `DONE` | Add repository CI validation definition. | CI configuration only; no external CI execution/configuration without `D0-06`. | Added `.github/workflows/ci.yml`: `api` job (install, lint check-only, typecheck, unit tests, e2e tests, build, `pnpm audit --prod --audit-level=high`), `web` job (same minus e2e, plus its own audit), `docker` job (builds both images, no push — see P1-08). Inert until this repository has a real git remote and Actions is enabled — no such decision has been made. **Will not be green on day one**: the `api` lint step and `web` lint step will fail on the P1-06 backlogs (191 / 96 errors) until triaged; the `web` audit step will fail on the 2 residual `xlsx` findings until that decision is made. This is intentional — the gate is real, not a placebo. |
| P1-08 | `DONE` (authored/reviewed); build unvalidated locally | Prepare production Dockerfiles and a safe migration-job definition. | Build/deployment artifacts only; migration job will run `prisma migrate deploy` only when explicitly invoked by deployment. | Rewrote `api/Dockerfile`: multi-stage, pinned `pnpm@11.9.0`, non-root `app` user, `HEALTHCHECK`. **Caught and fixed a real bug in my own first draft**: `--ignore-scripts` (chosen to keep the build reproducible/fast) silently skips Puppeteer's Chromium download, but `proposal-pdf.service.ts` and `tasks-pdf.service.ts` call `puppeteer.launch()` in production for PDF export — that combination would have shipped a broken PDF feature. Fixed with the standard Alpine pattern: `apk add chromium` + `PUPPETEER_EXECUTABLE_PATH`/`PUPPETEER_SKIP_DOWNLOAD`. Migration is never run on container start; documented invocation is `docker run --rm --env-file api/.env <image> pnpm exec prisma migrate deploy`, also wrapped as `just migrate-deploy`. New `web/Dockerfile` (Next.js `standalone` output, added to `next.config.ts` — inert for a Vercel deploy) and `.dockerignore`. New `compose.staging.yml`: single-host reference deployment wiring `db`/`redis`/`api`/`web`/a profile-gated `migrate` job together, for validating the images end-to-end on any Docker host pending `D0-06`. **Residual**: could not run a live `docker build` in this session — Docker Desktop's Linux engine returned `500` on `_ping` across ~15 minutes and roughly ten attempts (looks like a broken engine in this sandbox, not a slow-starting one); both Dockerfiles got a careful manual re-read instead (that's how the Puppeteer bug above was actually caught). The new `docker` CI job builds both images on every PR once connected, which is a more durable validation path than a one-off local build anyway. **Also surfaced**: `web/next.config.ts`'s own comments reveal real prior production history — web was deployed on Vercel, the API on a custom domain (`sparktechh.com`). Worth feeding into the `D0-06` hosting decision rather than treating that as fully unknown. |
| P1-09 | `DONE` | Add repository-level observability/configuration validation. | Application configuration/logging only; no external monitoring service decision. | `RequestIdMiddleware` already generated/propagated an `x-request-id` per request, but neither `LoggingInterceptor` nor `AllExceptionsFilter` used it — a client-reported error couldn't be correlated to a server log line. Both now include `reqId=...`; `AllExceptionsFilter`'s JSON error body also returns `requestId` so it can be surfaced in a bug report or support ticket. Env validation itself is covered under P1-05 (`validate-env.ts`) rather than duplicated here. |
| P1-10 | `DONE` | Run Phase 1 validation gates and record residual blockers. | Read/build/test commands; no production deployment. | Final sweep, all green except the two disclosed/cataloged backlogs: api (`build` ✅, unit `13/13` ✅, e2e `3/3` ✅, `audit --prod` clean ✅, eslint 191 errors/16 warnings — cataloged); web (`tsc --noEmit` clean ✅, `next build` ✅, `audit --prod` 2 high — blocked on external registry, biome 96 errors/61 warnings — cataloged). Full residual list and required decisions below. |

### Phase 1 residual findings and decisions required

None of the following block calling Phase 1 "done" as scoped (reversible, non-destructive, repository-only) — they're the concrete, disclosed list of what a Phase 2 kickoff (or a dedicated Phase 1.1 hardening pass) should pick up first, in priority order.

| # | Finding | Action needed | Owner |
|---|---|---|---|
| 1 | `api/.env` line 10: `SERVICE_ACCES_TOKEN` typo (should be `SERVICE_ACCESS_TOKEN`) breaks `/api/health/so` locally. | One-character rename in a local, non-secret file — left untouched only because P1-01's boundary excluded `.env` edits. | You, or explicitly ask me to make this one exception. |
| 2 | `xlsx` stuck on 0.18.5 (2 high CVEs) — patched versions aren't on npm's registry, only SheetJS's own CDN. | Decide: accept the risk short-term, install from `cdn.sheetjs.com` (new supply-chain trust surface — needs review), or replace `xlsx` with an alternative library. | Security/architecture owner. |
| 3 | `project.description` rendered via unsanitized `dangerouslySetInnerHTML` (`web/.../projects/[id]/page.tsx:1265`) — stored-XSS surface from Tiptap rich-text input. | Add a sanitizer (e.g. `dompurify`) before this field's data can reach production users. | Frontend owner — flagging now rather than bundling an unreviewed new dependency into Phase 1. |
| 4 | api eslint backlog: 191 errors / 16 warnings, almost entirely `@typescript-eslint/no-unsafe-*` from loosely-typed Better Auth admin-plugin responses. | Needs real types/assertions per call site, not a mechanical fix — budget a focused pass. | Backend owner. |
| 5 | web biome backlog: 96 errors / 61 warnings — 52 accessibility (`useKeyWithClickEvents`/`noStaticElementInteractions`), 45 `noNonNullAssertion`, 18 `noArrayIndexKey`, 17 hook-dependency findings (two sampled would change runtime behavior if auto-fixed). | Case-by-case review; ties directly to the plan's own WCAG 2.1 AA NFR (§4). | Frontend owner. |
| 6 | `.github/workflows/ci.yml` and `docker` build job are authored but inert, and — once connected — will immediately fail on findings #4/#5/#2 above. | This is intentional (a real gate, not a green placebo), but the person connecting CI to a real remote should expect red on day one and have a triage plan, not be surprised. | DevOps/CI owner. |
| 7 | Neither Dockerfile has been validated with a live `docker build` (broken Docker engine in this session's sandbox). The Puppeteer/Chromium fix in P1-08 was caught by manual review, not a build. | Run `docker build ./api` and `docker build ./web` (or just let the new CI `docker` job do it) before relying on these images; smoke-test `prisma migrate deploy` and one real PDF export specifically. | DevOps owner. |
| 8 | `web/next.config.ts` comments show real prior production hosting: web on Vercel, API on `sparktechh.com`. | Feed into the `D0-06` decision — this repository is not evidence-free on hosting history, even though no current infra access exists. | Whoever owns `D0-06`. |
| 9 | ~~This repository has no git history~~ — **resolved 2026-08-13**: git initialized at Phase 2 kickoff (user's explicit choice), with an initial baseline commit capturing all Phase 1 work, and atomic commits per Phase 2 step from that point on. | None — informational. | — |

## 16. Phase 2 execution log

**Authorisation:** user authorised Phase 2 start on 2026-08-13, as sole decision-maker for this session (no formal multi-stakeholder RACI named — see residual finding below), using the plan's proposed tenancy default (§3.2: single logical Postgres database, application-enforced + DB-constrained `companyId` scope, RLS deferred to a later hardening pass, not required at go-live). Custom `Company`/`CompanyMembership` tables were chosen over Better Auth's official `organization` plugin — the plugin's flat, generic SaaS model doesn't fit the Group→Company hierarchy or the domain-specific fields (NUIT, alvará, tax regime, bank accounts) without fighting its assumptions.

Grounding note: this slice was designed from a **direct extraction of the functional-map PDF** (§02 Arquitectura Multi-Empresa, §03 Identidade/Acessos/Perfis, §23 Matriz de Permissões, §24 Modelo de Dados), not only the plan's own summary — the PDF specifies exact field names, a 16-role catalog, and a full RBAC matrix that materially sharpened the design versus §3.2 of this document.

| ID | Status | Task | Result |
|---|---|---|---|
| P2-01 | `DONE` | Data-model foundation, minimal scope (user-selected, not full RBAC): `Group`, `Company`, `BankAccount`, `CompanyMembership`, `Session.activeCompanyId`. | `api/prisma/schema.prisma` — new models matching Mapa Funcional §2.2 field names exactly (`legalName`/`nome_legal`, `nuit` unique, `taxRegime`, `defaultVatRate`, `baseCurrency`, `alvaraClass`/`alvaraExpiresAt`, `active`). `CompanyMembership` is a minimal enum-role join (`COMPANY_ADMIN`/`MEMBER`), not yet the full §3.2 Atribuição (role catalog, scope, approval limit, temporal validity) — deferred to the next slice by explicit user choice. `activeCompanyId` added to `Session` via `session.additionalFields` in `auth.config.ts` (same pattern as existing `user.additionalFields`), not by hand-editing Better Auth's core schema. Migration `20260813214400_add_group_company_foundation` created and applied against a local, empty (0-table, never-migrated) Postgres instance — no Greenbush data present or touched. Build, unit tests (13/13), e2e (3/3) all green after. |
| P2-02 | `DONE` | Bugfix discovered while creating the above migration: duplicate `attendance_sheets_multiple` migration (see residual finding). | Removed the redundant migration folder; confirmed via `prisma migrate status` that the local database had zero applied migrations, so no drift risk. This also unblocks `prisma migrate deploy` against any fresh database going forward — it would have failed identically before this fix. |
| P2-03 | `DONE` | Company-isolation guard skeleton (user-selected next step). | `CompanyContextGuard` — global `APP_GUARD`, no-op unless a route carries the new `@RequireCompanyContext()` decorator (same architecture as the existing `SectionAccessGuard`/`@RequireSection`). Confirms `Session.activeCompanyId` is set, the user has an active `CompanyMembership` for it, and the company itself is active; exposes `{ companyId, role }` via `request.companyContext` and a matching `@ActiveCompany()` param decorator. New `CompaniesModule`: `GET /api/companies/mine` (context selector list) and `POST /api/companies/:id/select` (context switch — writes `activeCompanyId` directly via Prisma, since the field is `input:false` and not reachable through Better Auth's own client API). Not yet applied to any existing route — no operational table has `companyId` yet (residual finding #3 below). 9 new unit tests (5 guard, 4 service); build, unit (22/22), e2e (3/3) green. |

### Phase 2 residual findings and decisions required (in addition to the Phase 1 register above)

| # | Finding | Action needed | Owner |
|---|---|---|---|
| 1 | No formal RACI/named stakeholders exist for Phase 2 (`D0-10`, `D0-02`, `D0-06`, `D0-09` in §14.2 remain unresolved) — the user proceeded as sole decision-maker for this session rather than convening the formal gate. | Acceptable for continued draft/technical work; real company legal/fiscal data, a staging environment, and production go-live still need the actual named owners and decisions before Phase 2 can be considered *complete*, not just started. | Sponsor. |
| 2 | `CompanyMembership` is intentionally a minimal placeholder — no scope (project/warehouse/direction), no per-assignment approval limit, no temporal validity, and no dynamic `Papel`/`Permissão` catalog (the 16-role matrix in §23). Existing `UserPermission`/`PermissionSection` continues to govern fine-grained module access, orthogonally, for now. | Next Phase 2 slice: design and build the full Atribuição model, seed the 16-role catalog with its C/R/A/T matrix from §23, and wire the segregation-of-duties rule (same user can't both request and approve). | You + whoever owns product/process design for MT. |
| 3 | No company-isolation guard exists yet — `Company`/`CompanyMembership` are pure data model with no enforcement layer. Nothing in the running application currently reads or requires `companyId` scope on any existing operational record (Lead, Project, etc.). | Next slice (deferred by explicit user choice this session): the actual scope/guard mechanism, plus retrofitting `companyId` onto existing operational tables — that's a schema-migration decision of its own and should probably get its own explicit go-ahead given it touches every existing table. | You. |
| 4 | Company/BankAccount fields were modeled from the PDF directly, but the PDF's `24.2` cross-cutting rules (every record needs `criado_por`/`actualizado_por` actor tracking, not just timestamps; money at 4 decimal places, not 2) are not yet applied anywhere, including these new tables. | Decide whether to retrofit actor-tracking and the 4-decimal money convention now (touches new tables only, cheap) or defer to when the broader operational schema gets `companyId` (finding #3), since that's a bigger migration anyway. | You. |
