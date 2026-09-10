# OnCampus Implementation Roadmap

## 1. Implementation Principles

The OnCampus implementation will execute as a disciplined, staged rollout adhering strictly to project engineering rules and approved specifications:

1. **Incremental & Test-Driven Delivery**: Build in small, verifiable vertical slices. Every feature is accompanied by automated unit, integration, and authorization tests before being considered complete.
2. **Always-Deployable Main Branch**: The `main` branch must remain green and deployable at all times. Incomplete features are developed in isolated feature branches.
3. **Security & Authorization First**: Server-side authentication, role checks, and ownership scoping are integrated into every endpoint and query from day one—never retrofitted.
4. **Pragmatic Simplicity (Modular Monolith)**: Maintain strict internal domain boundaries within a single deployable Node.js/TypeScript application. Microservices, premature distributed architectures, and unnecessary infrastructure are strictly avoided for the MVP.
5. **Reliability Over Convenience**: State changes, outbox events, and audit logs are committed atomically in PostgreSQL. External failures in notification or storage providers must not corrupt core database integrity.
6. **No Unmanaged Secrets**: Zero secrets in source control. Environment configurations are strictly validated at application startup.

---

## 2. Repository Structure

A clean, modular monorepo/workspace layout with clear separation between frontend client, backend services, and shared contracts:

```
oncampus/
├── .agents/                      # Engineering and agent operational rules
│   └── rules/
├── docs/                         # Authoritative product and technical specifications
│   ├── requirements.md
│   ├── architecture.md
│   ├── database-design.md
│   ├── api-contract.md
│   └── implementation-roadmap.md
├── packages/
│   ├── shared/                   # Shared TypeScript contracts, DTOs, schemas, enums
│   │   ├── src/
│   │   │   ├── types/            # Report, User, Location, Emergency types
│   │   │   ├── schemas/          # Zod validation schemas shared across client/server
│   │   │   └── constants/        # Lifecycle states, roles, priority ranks
│   │   └── package.json
│   ├── backend/                  # Stateless Modular Monolith API & Background Worker
│   │   ├── src/
│   │   │   ├── config/           # Validated environment configuration
│   │   │   ├── database/         # Migrations, connection pool, seed scripts
│   │   │   ├── middleware/       # Auth, rate limiting, request ID, error handling
│   │   │   ├── modules/          # Domain modules (Modular Monolith boundaries)
│   │   │   │   ├── auth/         # IdentityProvider abstraction, login, session
│   │   │   │   ├── users/        # Student, Staff, Admin profile management
│   │   │   │   ├── departments/  # Department memberships & scoping
│   │   │   │   ├── locations/    # Campus -> Building -> Floor -> Room hierarchy
│   │   │   │   ├── taxonomy/     # Configurable Categories & Priorities
│   │   │   │   ├── reports/      # Core report state machine, assignment, notes
│   │   │   │   ├── media/        # Presigned upload URLs, S3 client, retention
│   │   │   │   ├── notifications/# In-app notifications & preference models
│   │   │   │   ├── emergency/    # Dedicated high-priority SOS workflow
│   │   │   │   ├── announcements/# Campus broadcasts & emergency notices
│   │   │   │   ├── lost-found/   # Lost & found listings & moderation
│   │   │   │   ├── services/     # Campus services directory
│   │   │   │   ├── audit/        # Append-only security & operational audit logs
│   │   │   │   └── config/       # Institutional settings & SLA controls
│   │   │   ├── workers/          # BullMQ queue processors & scheduled cron jobs
│   │   │   ├── outbox/           # Transactional outbox relay poller
│   │   │   └── app.ts            # Express / Fastify app entrypoint
│   │   ├── tests/                # Unit, integration, and security tests
│   │   └── package.json
│   └── frontend/                 # Responsive Web & PWA Client (React / Next.js)
│       ├── public/               # Manifest, icons, service-worker assets
│       ├── src/
│       │   ├── components/       # Shared UI components (tables, badges, forms)
│       │   ├── hooks/            # Auth, queries, mutations, notification hooks
│       │   ├── layouts/          # Student, Staff, and Admin layout shells
│       │   ├── pages/ (or app/)  # Role-specific views & routing
│       │   │   ├── student/      # Submission, tracking, SOS, lost/found
│       │   │   ├── staff/        # Assigned queues, status progression, notes
│       │   │   └── admin/        # Global queues, config, user management, audit
│       │   └── lib/              # API client, session management, helpers
│       ├── tests/                # Component & E2E tests
│       └── package.json
├── .gitignore
├── package.json                  # Root monorepo workspace configuration
└── README.md
```

---

## 3. Technology Decisions

| Domain | Technology Choice | Rationale & Operational Role |
| :--- | :--- | :--- |
| **Frontend Framework** | **React / Next.js (TypeScript)** | Responsive web client with PWA capabilities; zero-install student access with future mobile extensibility. |
| **Backend Framework** | **Node.js (TypeScript) + Fastify/Express** | High-performance asynchronous REST API; strict typing matching database and shared contracts. |
| **Database & ORM/Query Layer**| **PostgreSQL 16+ with Kysely / Prisma** | Type-safe relational querying, strict constraint enforcement, transactional migrations, and native JSONB support. |
| **Validation Layer** | **Zod** | Shared runtime schema validation for request bodies, query params, and environment variables. |
| **Authentication Engine** | **Established Session/JWT Engine** | Secure password hashing (Argon2id/bcrypt), HttpOnly session management, wrapped in `IdentityProvider` abstraction. |
| **Job Queue & Outbox** | **BullMQ + Redis 7+** | Durable job persistence, exponential backoff retries, stalled worker recovery, and dead-letter handling. |
| **Caching Layer** | **Redis 7+** | Selective caching for static taxonomy, location trees, and public announcements (distinct from BullMQ). |
| **Object Storage** | **AWS S3 / Cloudflare R2** | Presigned direct uploads, secure signed download URLs, and automated 12-month lifecycle retention policies. |
| **Testing Suite** | **Vitest / Supertest / Playwright** | Fast unit/integration tests and browser-based end-to-end user journeys. |
| **Observability & Logging** | **Pino + Sentry** | Structured JSON logging with `X-Request-Id` correlation and error tracking. |

---

## 4. Implementation Dependency Graph

```mermaid
flowchart TD
    P0[Phase 0: Project Foundation & Tooling] --> P1[Phase 1: Database Foundation & Migrations]
    P1 --> P2[Phase 2: Authentication & Authorization Engine]
    P2 --> P3[Phase 3: Core API Foundation & Middleware]
    
    P3 --> P4[Phase 4: Location & Taxonomy Management]
    P4 --> P5[Phase 5: Secure Media Upload Pipeline]
    
    P5 --> P6[Phase 6: Core Report Engine & State Machine]
    P6 --> P7[Phase 7: Transactional Outbox & Background Jobs]
    
    P7 --> P8[Phase 8: Student Experience & Dashboard]
    P7 --> P9[Phase 9: Staff Workflow & Operational Queues]
    P7 --> P10[Phase 10: Dedicated Emergency / SOS Engine]
    
    P8 --> P11[Phase 11: Announcements, Services, Lost & Found]
    P9 --> P12[Phase 12: Admin Operations & Institutional Config]
    P12 --> P13[Phase 13: Operational Analytics & Reporting]
    
    P10 --> P14[Phase 14: Security Hardening & End-to-End Testing]
    P11 --> P14
    P13 --> P14
    P14 --> P15[Phase 15: Observability, CI/CD & Deployment]
```

---

## 5. Detailed Implementation Phases

### Phase 0 — Project Foundation
* Initialize monorepo workspaces (`packages/shared`, `packages/backend`, `packages/frontend`).
* Configure TypeScript, ESLint, Prettier, and Vitest.
* Implement environment variable loading and validation via Zod schemas.
* Set up structured JSON logging (`Pino`) with `X-Request-Id` correlation middleware.
* Build standard health check routes (`GET /health/liveness`, `GET /health/readiness`).
* Implement standard API error-handling envelope and HTTP status translation.

### Phase 1 — Database Foundation
* Set up PostgreSQL migration runner (Kysely/Prisma/Flyway).
* Implement UUIDv7 generation utilities.
* Construct schema tables exactly per [docs/database-design.md](file:///d:/A%20S%20Krishnajith/Web%20development/New%20folder/Maom%20Project/OnCampus/docs/database-design.md):
  * `users`, `auth_identities`, `student_profiles`, `staff_profiles`
  * `departments`, `department_memberships`, `staff_department_scopes`
  * `campuses`, `buildings`, `floors`, `rooms_areas`
  * `issue_categories`, `issue_priorities`
  * `reports`, `report_status_history`, `report_assignment_history`, `report_progress_notes`
  * `report_media`, `notifications`, `announcements`, `lost_found_items`, `campus_services`
  * `emergency_events`, `emergency_delivery_attempts`, `emergency_audit_logs`
  * `audit_logs`, `institutional_configurations`, `outbox_events`, `idempotency_records`
* Seed initial taxonomy (14 categories, 4 priorities) and default configuration (`AUTO_CLOSE_DAYS=7`, `MEDIA_RETENTION_MONTHS=12`).

### Phase 2 — Authentication & Authorization
* Implement `IdentityProvider` interface with local email/password provider.
* Implement student registration (`POST /api/v1/auth/register`) with institutional domain validation.
* Implement login (`POST /api/v1/auth/login`), logout (`POST /api/v1/auth/logout`), and context retrieval (`GET /api/v1/auth/me`).
* Build server-side authorization middleware enforcing role tiers (`STUDENT`, `STAFF`, `ADMIN`).
* Implement departmental scoping helpers for Staff users (`staff_department_scopes`).
* Enforce resource ownership checks to protect against IDOR.

### Phase 3 — Core API Foundation
* Implement standardized REST response envelopes (`data`, `pagination`, `error`).
* Implement cursor and offset pagination utilities.
* Implement sorting, filtering, and text search query parsers.
* Implement optimistic locking validation (`version` / `If-Match`) returning `409 Conflict` on race conditions.
* Implement `Idempotency-Key` evaluation middleware for mutating POST endpoints.
* Implement multi-tier rate limiting middleware (Login, Reports, Media, SOS).

### Phase 4 — Location & Taxonomy Management
* Implement location hierarchy endpoints (`GET /api/v1/locations/campuses`, `.../buildings`, `.../floors`, `.../rooms`).
* Implement immutable location snapshot generation utility (`Campus > Building > Floor > Room`).
* Implement taxonomy listing endpoints (`GET /api/v1/admin/config/categories`, `.../priorities`).

### Phase 5 — Secure Media Upload Pipeline
* Implement presigned upload URL generator (`POST /api/v1/media/upload-url`) verifying MIME types (JPEG, PNG, MP4) and file size ($\le 50\text{ MB}$).
* Implement secure media metadata persistence (`report_media`).
* Implement authorized, short-lived signed download URL generator (`GET /api/v1/media/{id}/download-url`).
* Configure S3 lifecycle rules for 12-month retention deletion on closed reports.

### Phase 6 — Core Report Engine & State Machine
* Implement report submission (`POST /api/v1/reports`) linking location, category, priority, and media.
* Implement atomic state machine transitions:
  * `SUBMITTED` → `ACKNOWLEDGED` (`POST /reports/{id}/acknowledge`)
  * `ACKNOWLEDGED` → `ASSIGNED` (`POST /reports/{id}/assign`)
  * `ASSIGNED` → `IN_PROGRESS` (`POST /reports/{id}/start-progress`)
  * `IN_PROGRESS` → `RESOLVED` (`POST /reports/{id}/resolve`)
  * `RESOLVED` → `STUDENT_CONFIRMED` (`POST /reports/{id}/confirm-resolution`)
  * `STUDENT_CONFIRMED` → `CLOSED` (Automatic terminal transition)
  * `RESOLVED` → `IN_PROGRESS` (`POST /reports/{id}/reject-resolution` with rejection reason)
* Implement immutable `report_status_history` and `report_assignment_history` insertion on every transition.
* Implement progress notes endpoint (`POST /reports/{id}/progress-notes`) with `PUBLIC` vs `INTERNAL` visibility control.

### Phase 7 — Transactional Outbox & Background Jobs
* Integrate atomic `outbox_events` insertion within all report state update transactions.
* Build Outbox Relay polling worker with `SKIP LOCKED` concurrency protection.
* Configure BullMQ worker queues on Redis for durable asynchronous jobs.
* Implement notification event consumer generating in-app notification records.
* Implement scheduled cron worker executing 7-day automated report closure on inactive `RESOLVED` reports.

### Phase 8 — Student Experience & UI
* Implement Student Layout, Dashboard, and Navigation in React/Next.js.
* Build multi-step Report Creation form with cascading location selectors and direct-to-S3 media upload progress.
* Build Student Report List and Report Detail views with chronological timeline visualizer.
* Build Resolution Confirmation / Rejection modal flow.
* Build In-App Notification Center with real-time unread badge polling.

### Phase 9 — Staff Workflow & Operational Queues
* Implement Staff Layout and Dashboard.
* Build Assigned Reports Queue and Department Queue views with filtering.
* Build Staff Report Work Console: progress status updates, work notes entry (public vs internal), and resolution submission.

### Phase 10 — Dedicated Emergency / SOS Engine
* Implement `POST /api/v1/sos` endpoint returning immediate `202 Accepted` acknowledgement.
* Implement atomic persistence to `emergency_events` and high-priority outbox event creation.
* Build dedicated, isolated SOS background worker with multi-channel dispatch attempts and delivery tracking.
* Implement Responder Console for Campus Security/Admins (`POST /api/v1/admin/sos/{id}/acknowledge`, `.../resolve`).
* Implement prominent emergency disclaimer in client UI.

### Phase 11 — Announcements, Services, Lost & Found
* Implement Campus Announcements API and UI components (`GET /api/v1/announcements`, `POST /api/v1/admin/announcements`).
* Implement Campus Services Directory API and read-only student directory view (`GET /api/v1/campus-services`).
* Implement Lost & Found submission, listing, claim request, and admin moderation workflows (`/api/v1/lost-found`).

### Phase 12 — Admin Operations & Configuration UI
* Implement Admin Operational Dashboard and Global Report Management Table.
* Implement User Management (`GET /api/v1/admin/users`, `PATCH /users/{id}/role`).
* Implement Admin Configuration UI for Categories, Priorities, Departments, Locations, and Institutional Settings.
* Implement Audit Log Viewer (`GET /api/v1/admin/audit-logs`) with actor, entity, and timestamp filtering.

### Phase 13 — Operational Analytics & Reporting
* Implement database-optimized aggregation queries for report volume, resolution times, and department throughput.
* Build Admin Analytics Dashboard (`GET /api/v1/admin/analytics/overview`) with date-range filters.
* Implement recurring issue detection queries based on category and room/building clustering.

### Phase 14 — Security Hardening & End-to-End Testing
* Perform end-to-end authorization security audits (verifying Students cannot access Admin/Staff routes or foreign reports).
* Execute concurrency testing for simultaneous report assignment and resolution updates.
* Execute outbox fault-injection tests (verifying worker crashes do not drop events).
* Verify secure media access: confirm private report photos return `403/404` without valid signed URLs.
* Configure strict production CORS, CSP, HSTS, and anti-CSRF protections.

### Phase 15 — Observability, CI/CD & Deployment
* Set up GitHub Actions CI pipeline (Linting, TypeScript check, Unit/Integration tests, Security scans).
* Set up staging deployment environment with sanitized test database.
* Configure production health monitoring, Sentry error alerts, and PostgreSQL WAL/snapshot backup automation.

---

## 6. Testing Strategy Matrix

| Test Level | Scope & Coverage | Tools | Target Invariants Tested |
| :--- | :--- | :--- | :--- |
| **Unit Tests** | Domain models, validation schemas, utility functions | Vitest | Zod schemas, timestamp formatting, status transition logic |
| **Integration Tests**| REST controllers, middleware, database queries | Supertest + Postgres | Request/response contracts, pagination, optimistic locking |
| **Authorization Tests**| Role & scope boundaries, IDOR attacks | Supertest | Student vs Staff vs Admin route access, department scoping |
| **Concurrency Tests**| Simultaneous updates, race conditions | Vitest (Parallel) | `version` conflict (`409`), outbox `SKIP LOCKED` isolation |
| **Outbox & Queue Tests**| Event dispatch, worker crash recovery, retries | BullMQ + Redis Mock | Zero event loss, dead-letter routing, backoff verification |
| **E2E Tests** | Complete user journeys (Student, Staff, Admin) | Playwright | Submission → Assignment → Resolution → Confirmation |

---

## 7. Environment & Configuration Strategy

* **Local**: Docker Compose running PostgreSQL 16 and Redis 7; local mock S3/MinIO; hot-reloading Vite/Next.js and Node.js backend.
* **Test**: Isolated ephemeral PostgreSQL and Redis instances executing automated CI test suites.
* **Staging**: Cloud-hosted managed environment mirroring production architecture; synthetic test data; connected to staging S3 bucket.
* **Production**: High-availability managed containers (AWS App Runner / ECS / Render) with managed PostgreSQL and Redis; zero plaintext secrets in Git; all secrets injected via cloud secret managers.

---

## 8. Git Branching & Checkpoint Workflow

* **`main`**: Protected production-ready branch. Direct pushes prohibited; requires pull request approval and passing CI checks.
* **Feature Branches**:
  * `feature/auth-and-identity`
  * `feature/location-and-taxonomy`
  * `feature/media-upload-pipeline`
  * `feature/report-state-machine`
  * `feature/outbox-and-workers`
  * `feature/student-experience`
  * `feature/staff-operations`
  * `feature/emergency-sos`
  * `feature/admin-management`
  * `feature/analytics-and-audit`
* **Workflow**: Feature branches branch off `main`, undergo code review and automated CI validation, squash-merge into `main`, and are immediately deleted upon merge.

---

## 9. Milestone Definition of Done (DoD)

A milestone is considered **DONE** only when all of the following conditions are satisfied:
1. **Implementation Complete**: Code written in accordance with architecture and database specifications.
2. **Comprehensive Test Coverage**: Unit, integration, and authorization tests passing locally and in CI.
3. **Authorization Verified**: Server-side access control explicitly verified for all three roles (`STUDENT`, `STAFF`, `ADMIN`).
4. **Input & Concurrency Handled**: Request validation schemas enforced; optimistic locking verified where applicable.
5. **Observability & Error Handling**: Standardized error envelopes returned; structured logs and request correlation IDs emitted.
6. **Documentation Updated**: API contracts or schema updates reflected in documentation if adjustments occurred.
7. **Clean Review & Merged**: PR reviewed, approved, and merged to `main` with green CI pipeline.

---

## 10. Ordered Implementation Sequence (Milestones 0 to 15)

1. **Milestone 0**: Workspace initialization, tooling, linting, logging, and error handling framework.
2. **Milestone 1**: Database migrations, tables, constraints, UUIDv7 generator, and seed data.
3. **Milestone 2**: Authentication provider, session management, roles, and authorization middleware.
4. **Milestone 3**: REST routing, request validation, pagination, idempotency, and concurrency controls.
5. **Milestone 4**: Location hierarchy APIs, snapshot generator, and taxonomy configuration endpoints.
6. **Milestone 5**: Direct-to-S3 presigned upload pipeline and private signed download URL generator.
7. **Milestone 6**: Core report engine, lifecycle state machine, status/assignment history, and progress notes.
8. **Milestone 7**: Transactional Outbox relay, BullMQ worker configuration, in-app notifications, and 7-day auto-close cron.
9. **Milestone 8**: Student Web/PWA client: submission forms, report tracking, resolution confirmation/rejection, notification center.
10. **Milestone 9**: Staff Web/PWA client: operational queues, department filtering, status updates, internal notes, resolution console.
11. **Milestone 10**: Dedicated Emergency SOS API, priority queue worker, SMS/security webhook dispatch, and responder console.
12. **Milestone 11**: Campus announcements, services directory, and lost & found workflows.
13. **Milestone 12**: Admin Web/PWA console: user management, global report reassignment, taxonomy/location management, audit log viewer.
14. **Milestone 13**: Operational analytics aggregations and reporting dashboard.
15. **Milestone 14**: Security audit, penetration testing, concurrency validation, and end-to-end Playwright test suite.
16. **Milestone 15**: Production CI/CD automation, cloud deployment, and monitoring setup.

---

## 11. MVP vs. Future Scope Boundaries

| Capability | In Scope for MVP | Deferred to Future Releases |
| :--- | :--- | :--- |
| **Authentication** | Local Email/Password + IdentityProvider abstraction | Institutional SAML 2.0 / OIDC SSO integration |
| **Notifications** | In-App database notifications with unread badge polling | Push notifications (FCM/APNs), automated SMS updates |
| **Offline Mode** | Standard responsive web / installable PWA shell | Full offline synchronization & offline report drafting |
| **Location Verification** | Structured dropdown selection + optional GPS capture | GPS Geofencing & campus boundary enforcement |
| **Emergency / SOS** | Dedicated priority queue, webhook/SMS dispatch, responder console | Automated 911 / external emergency services dispatch integration |
| **Intelligence / AI** | None (pure deterministic business logic) | AI issue auto-categorization, duplicate detection, priority suggestions |
| **Architecture** | Stateless Modular Monolith | Microservices decomposition (only if justified by extreme scale) |

---

## 12. Implementation Risks & Mitigations

1. **Risk: Lost Updates during Concurrent Ticket Management**
   * *Mitigation*: Mandatory optimistic locking (`version` column check) on all report mutative endpoints returning `409 Conflict` on stale updates.
2. **Risk: Dual-Write Inconsistencies (DB commits but notification fails)**
   * *Mitigation*: Transactional Outbox pattern guarantees `outbox_events` commit atomically with report updates; BullMQ workers retry asynchronously with exponential backoff.
3. **Risk: Accidental Public Exposure of Private Evidence Media**
   * *Mitigation*: S3 bucket configured private; media download endpoints enforce server-side authorization before returning short-lived signed URLs.
4. **Risk: Emergency SOS Blocked by Slow Background Tasks**
   * *Mitigation*: Dedicated, isolated BullMQ priority queue for SOS events, executing independently of standard report and notification workers.

---

## 13. Final Implementation Readiness Verification

- [x] **Requirements Alignment**: Fully aligned with [docs/requirements.md](file:///d:/A%20S%20Krishnajith/Web%20development/New%20folder/Maom%20Project/OnCampus/docs/requirements.md).
- [x] **Architecture Alignment**: Fully aligned with [docs/architecture.md](file:///d:/A%20S%20Krishnajith/Web%20development/New%20folder/Maom%20Project/OnCampus/docs/architecture.md).
- [x] **Database Schema Alignment**: Fully aligned with [docs/database-design.md](file:///d:/A%20S%20Krishnajith/Web%20development/New%20folder/Maom%20Project/OnCampus/docs/database-design.md).
- [x] **API Contract Alignment**: Fully aligned with [docs/api-contract.md](file:///d:/A%20S%20Krishnajith/Web%20development/New%20folder/Maom%20Project/OnCampus/docs/api-contract.md).
- [x] **No Invented Features**: All milestones reflect confirmed decisions only.
- [x] **Engineering Status**: **🟢 COMPLETE, APPROVED, AND READY FOR PROJECT INITIALIZATION (PHASE 0)**.
