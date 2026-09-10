# OnCampus Technical Architecture (v1)

## 1. System Overview

The OnCampus platform is designed as a secure, scalable, and highly available web application. It follows a decoupled client-server architecture, enabling independent scaling of frontend clients and backend API services while maintaining clear modular domain boundaries.

```mermaid
flowchart TD
    subgraph Clients
        SC[Student Client (Web / PWA)]
        AC[Admin/Staff Client (Web / PWA)]
    end

    subgraph CDN & Edge Security
        WAF[WAF / Load Balancer]
        CDN[CDN / Static Assets & Controlled Media Edge]
    end

    subgraph Application Layer
        API[Backend API Server - Modular Monolith]
        AuthMod[Auth & Identity Provider Abstraction]
        Worker[Background Worker Process]
    end

    subgraph Data & Storage
        DB[(Relational DB - PostgreSQL)]
        QueueStore[(Durable Queue Store - Redis)]
        CacheStore[(Cache Store - Redis)]
        Blob[Object Storage - S3 Compatible]
    end

    subgraph External Integrations
        Email[Email Gateway]
        Push[Push Notification Service]
        SMS[Emergency / SMS Gateway]
    end

    SC <-->|HTTPS| WAF
    AC <-->|HTTPS| WAF
    WAF --> CDN
    WAF <--> API
    
    SC -.->|Direct Upload via Signed Presigned URL| Blob
    
    API <--> AuthMod
    API <--> DB
    API <--> CacheStore
    
    API -.->|Enqueue Jobs / Outbox Dispatch| QueueStore
    QueueStore -.->|Pull & Process Jobs| Worker
    
    Worker <--> DB
    Worker -.-> Email
    Worker -.-> Push
    Worker -.-> SMS
```

---

## 2. Frontend Architecture

### Evaluation
*   **Responsive Web Application**: Fastest time-to-market, accessible on all desktop and mobile browsers without app store distribution hurdles.
*   **Progressive Web App (PWA)**: Augments responsive web with home-screen installation, background service workers, push notifications, and future offline caching capabilities.
*   **Native Mobile (Swift/Kotlin)**: Maximum device integration, but requires maintaining multiple independent codebases.
*   **Cross-platform Mobile (React Native/Flutter)**: Unified mobile codebase, but introduces app-store friction and overhead for initial deployment.

### Recommendation
For the MVP, both the Student and Admin experiences will be built as a **Responsive Web Application** configured with **Progressive Web App (PWA)** capabilities.
*   **Rationale**: Minimizes rollout friction across campus devices while supporting "Add to Home Screen" convenience. It keeps the development team focused on a single unified codebase, satisfies requirements without premature complexity, and does not block future native or cross-platform mobile app expansion via the shared REST API.

---

## 3. Backend Architecture

### Evaluation
*   **Monolith**: Single codebase and deployment unit. Simple to develop and deploy, but risks architectural drift without structured boundaries.
*   **Modular Monolith**: Codebase structured into strict, isolated domain modules (e.g., Identity, Reports, Locations, Notifications) with clear internal boundaries and interfaces.
*   **Microservices**: Distributed services across separate network boundaries. Introduces significant operational overhead (distributed transactions, network failure modes, complex deployments) not justified for initial requirements.

### Recommendation
**Modular Monolith**.
*   **Rationale**: Delivers the development, testing, and deployment simplicity of a single service while strictly enforcing domain boundaries. If specific domains (such as background job execution or future AI processing) require independent scaling later, they can be extracted cleanly without rewriting core business logic.

### Internal Boundaries & Flow
*   **API Layer**: Exposes REST controllers, handlers, and services to clients.
*   **Auth & Security Middleware**: Intercepts requests to validate authentication credentials and enforce server-side role/ownership authorization before passing control to business services.
*   **Domain Services**: Isolated modules encapsulating business logic (`Users`, `Reports`, `Locations`, `Departments`, `Taxonomy`, `Notifications`, `Emergency`).
*   **Reliable Event Publisher**: Emits domain events reliably using transactional consistency patterns.

---

## 4. Database

### Evaluation
*   **NoSQL (Document / Key-Value)**: High flexibility for unstructured data, but lacks robust relational constraints, transactional guarantees across complex entities, and efficient joins.
*   **Relational Database (PostgreSQL)**: ACID-compliant, strong foreign key enforcement, advanced indexing, rich querying capabilities, and native support for structured data along with JSONB when flexibility is needed.

### Recommendation
**Relational Database (PostgreSQL)**.
*   **Rationale**: The OnCampus data model is deeply relational. Reports explicitly reference Students, Assignees, Departments, Categories, Priorities, and multi-level Location hierarchies. Relational integrity and atomic multi-table state transitions (e.g., updating report status while recording audit logs and persisting domain events) are essential.

### Database Scaling Strategy
*   **MVP**: Single managed PostgreSQL instance with appropriate B-Tree indexes on foreign keys, status fields, and creation timestamps.
*   **Progressive Scaling**: Connection pooling (e.g., PgBouncer), read replicas for analytical read traffic, and table partitioning will be introduced based on measured operational workload rather than premature optimization.

---

## 5. Authentication

### Design & Identity Provider Abstraction
The application decouples authentication mechanisms from business logic using an internal `IdentityProvider` abstraction layer.

*   **MVP Strategy**: Utilize a mature, established/managed authentication mechanism (supporting secure password hashing with modern algorithms like bcrypt/Argon2, secure session/token issuance, and password recovery workflows) rather than building a custom authentication engine from scratch.
*   **Future SSO Compatibility**: The `IdentityProvider` interface allows pluggable integration with campus identity providers (SAML 2.0, OIDC, OAuth2) without altering core application logic or database ownership references.
*   **Token & Session Handling**: Following authentication, the client receives secure, short-lived tokens or HttpOnly/SameSite session cookies.
*   **Application-Level Responsibility**: The application remains strictly responsible for authorization, permission checks, and mapping external identity identifiers to internal roles (`STUDENT`, `STAFF`, `ADMIN`) and departmental scopes.

---

## 6. Authorization

### Model: Role-Based Access Control (RBAC) & Resource Scoping
Authorization is strictly enforced server-side. Knowing or guessing a resource ID will never grant access.

*   **STUDENT**:
    *   Authorized only for their own submitted reports, profile, and permitted broadcast announcements.
    *   Strict ownership verification (`report.student_id == current_user.id`) enforced on all report operations.
*   **STAFF**:
    *   Authorized to view and update reports assigned directly to them.
    *   Can view department-wide reports only when explicitly granted scoped departmental permissions.
    *   Prohibited from accessing administrative configuration and global settings.
*   **ADMIN**:
    *   Authorized for broad operational management within their administrative scope.
    *   Access to institutional configuration, departments, categories, locations, and audit logs.
*   **Future Scoped Permissions**: Authorization design accommodates fine-grained department-level management without granting global administrative rights.

---

## 7. Media Storage & CDN Security

### Direct Upload & Storage Model
*   **Storage Medium**: Managed, scalable Object Storage (e.g., S3-compatible service). Media is never stored directly in the relational database.
*   **Upload Workflow**:
    1. Client initiates upload request with metadata (MIME type, file size).
    2. Backend validates file type against an allowed whitelist (JPEG, PNG, MP4) and enforces strict file size limits.
    3. Backend issues a short-lived, single-use **Presigned Upload URL**.
    4. Client uploads binary data directly to Object Storage, bypassing the API server.
    5. Client references the verified object key upon report submission.

### CDN & Access Control
*   **Private Report Media**: Private report evidence must **never** be publicly accessible via open URLs or open CDN caching. Access is restricted using short-lived signed URLs generated on-demand only for authorized users (the submitting student, assigned staff, or authorized admin).
*   **Public Assets**: Static platform assets (icons, public campus maps, public announcement banners) may be cached aggressively at the CDN edge.
*   **Retention Enforcement**: Automated object storage lifecycle policies archive or delete media 12 months after report closure, subject to configurable institutional retention policies.

---

## 8. API Architecture

### Style & Principles
*   **Protocol**: RESTful API communicating over HTTPS with JSON payloads.
*   **Structure & Standards**:
    *   **Controllers / Handlers / Services**: Clean layered separation of transport, business logic, and data access.
    *   **Versioning**: URI prefixing (e.g., `/api/v1/...`) to ensure backward compatibility for future mobile clients.
    *   **Pagination**: Mandatory cursor or limit/offset pagination on all collection endpoints.
    *   **Filtering & Sorting**: Standardized query parameters (e.g., `?department_id=...&status=IN_PROGRESS&sort=-created_at`).
    *   **Validation**: Strict input schema validation on all incoming request bodies and query parameters.
    *   **Idempotency**: Supported via client-provided idempotency keys on critical state transitions (e.g., resolution confirmation/rejection) to prevent duplicate processing on network retries.
    *   **Rate Limiting**: Applied per IP and per authenticated user to protect against brute-force and denial-of-service attempts.

---

## 9. Background Processing & Durable Queues

### Conceptual Separation
Caching and background job processing are treated as conceptually distinct concerns even if backed by Redis infrastructure.
*   **Cache Store**: Volatile, fast access for ephemeral or pre-calculated data. Loss of cache data does not compromise system integrity.
*   **Queue Store**: Durable, reliable job queue (Redis with BullMQ) providing robust job lifecycle guarantees.

### Required Queue & Job Properties
*   **Durable Job Persistence**: Jobs persisted across system restarts.
*   **Retry Handling & Exponential Backoff**: Automatic retry scheduling for transient external failures.
*   **Dead-Letter Handling**: Jobs that exceed maximum retry thresholds are routed to dead-letter queues for alerting and manual inspection.
*   **Worker Crash Recovery**: Locks and stalled-job detection ensure jobs are re-queued and processed if a worker process crashes unexpectedly.
*   **Idempotent Execution**: Background job handlers must be idempotent to tolerate duplicate deliveries safely.
*   **Job Monitoring**: Real-time visibility into queue depths, active workers, failure rates, and processing latencies.

### Target Asynchronous Workloads
*   Dispatching email and push notifications.
*   Scheduled execution of 7-day auto-closure for unresolved `RESOLVED` reports.
*   Media post-processing and asynchronous anti-malware verification.
*   Analytics aggregation.
*   Future asynchronous AI categorization/recommendation tasks.

---

## 10. Reliable Domain Events & Outbox Pattern

### Consistency Requirement
State changes to core business entities (e.g., report submission, status transition, assignment change, resolution confirmation, emergency trigger) must never become inconsistent with the generation of downstream notifications and background jobs (avoiding dual-write failure modes).

### Transactional Outbox Pattern
```mermaid
sequenceDiagram
    participant API as API Handler
    participant DB as PostgreSQL (Single Transaction)
    participant Relay as Event Relay Worker
    participant Queue as Durable Queue (BullMQ)

    API->>DB: BEGIN Transaction
    API->>DB: UPDATE Report Status
    API->>DB: INSERT Audit Log
    API->>DB: INSERT Outbox Event Record
    API->>DB: COMMIT Transaction
    API-->>API: Return HTTP 200 OK to Client
    
    Relay->>DB: Poll / Stream Pending Outbox Events
    Relay->>Queue: Enqueue Background Job
    Relay->>DB: Mark Outbox Event as Dispatched
```

*   **Mechanism**: When a domain state transition occurs, the entity update, audit log, and an outbox event record are committed in a single atomic database transaction.
*   **Reliable Dispatch**: An event relay process reads unpublished events from the database and enqueues them into the durable queue store, ensuring that if a database transaction commits, the event will reliably be queued and processed.

---

## 11. Notifications Architecture

### Multi-Channel Notification Flow
*   **Event-Driven Trigger**: Consumers process domain events from the queue and determine targeted recipients based on subscription rules and user preferences.
*   **Channels**:
    *   **In-App Notifications**: Stored in a database table and queried by clients; included in MVP.
    *   **Email Notifications**: Dispatched asynchronously via third-party transactional email services with retry and bounce handling.
    *   **Push Notifications**: Dispatched via standard push gateways (FCM/APNs) in future releases.
*   **Resilience & Rate Limiting**: Per-user rate limiting prevents notification storms. Failed dispatches leverage exponential backoff without blocking other user notifications.

---

## 12. Emergency / SOS Architecture

### Dedicated High-Priority Emergency Workflow
Emergency/SOS events represent a safety-sensitive workflow distinct from standard operational ticket tracking.

```mermaid
flowchart LR
    Student[Student App] -->|POST /api/v1/sos| API[API Gateway / Server]
    API -->|1. Atomic Insert & Outbox| DB[(PostgreSQL)]
    API -->|2. Fast Async Ack| Student
    API -->|3. High-Priority Queue| SOSQueue[(Priority SOS Queue)]
    SOSQueue --> Worker[Dedicated SOS Worker]
    Worker --> SMS[SMS / Voice Gateway]
    Worker --> AlertHook[Campus Security Webhooks]
    Worker --> Audit[Immediate Audit Log]
```

### Key Architectural Characteristics
*   **Rapid Acknowledgement**: The API immediately records the SOS event in the primary database and returns an immediate acknowledgement to the student with clear emergency guidance.
*   **Dedicated Priority Queue**: SOS processing runs through a dedicated, isolated high-priority queue to prevent delay by bulk notifications or report processing.
*   **Non-Blocking Reliable Delivery**: SOS notification dispatch (SMS, webhooks to security consoles) is executed by dedicated workers with immediate retries and fallbacks, avoiding unbounded synchronous HTTP request blocking.
*   **Delivery Status Tracking & Escalation**: Each dispatch attempt is tracked. If primary notification channels fail or timeout, secondary fallback channels (e.g., alternate SMS provider or automated escalation) are triggered immediately.
*   **Auditability & Abuse Prevention**: All SOS triggers are permanently logged with timestamps, network metadata, user identity, and location. Rate limiting and abuse detection flags protect system availability.
*   **Failure Behavior & System Boundary**: If external dispatch gateways experience total disruption, the event remains durably recorded and visible on administrator dashboards with alert indicators.
*   **Operational Disclaimer**: The platform UI and documentation must clearly state that OnCampus is an operational aid and **not a substitute for national or campus emergency services (e.g., 911 / Campus Police direct lines)**.

---

## 13. Caching Architecture

### Strategy: Selective & Safe Caching
Caching is applied strictly where data is read frequently, changes infrequently, and carries low sensitivity.
*   **Appropriate for Caching**:
    *   Static configuration metadata (Categories, Priority definitions, Department lists).
    *   Campus location hierarchies (Campuses, Buildings, Floors, Areas).
    *   Public campus announcements.
*   **Prohibited from Caching**:
    *   Private report details, user personal information, and active status tracking.
    *   Dynamic authorization decisions.
*   **Invalidation**: Configuration caches utilize time-to-live (TTL) bounds combined with explicit event-driven invalidation when an administrator updates configuration records.

---

## 14. Scalability Architecture

*   **Stateless Application Nodes**: API servers store no session or client state in memory, allowing horizontal auto-scaling behind load balancers during traffic spikes.
*   **Asynchronous Shock Absorption**: Bursts in report submissions or notification events are absorbed by the durable queue without degrading API response latency.
*   **Object Storage Offload**: Offloading all media uploads and downloads to dedicated object storage and CDN infrastructure eliminates bandwidth bottlenecks from the application cluster.
*   **Query Optimization**: Pagination and query filters prevent unbounded database result sets.

---

## 15. Security Architecture

*   **Transport Security**: Mandatory TLS 1.3/1.2 on all endpoints. Strict HSTS headers.
*   **Input & File Validation**: Server-side validation of all payloads. Strict file MIME type and magic number verification, combined with size constraints prior to issuing presigned upload permissions.
*   **Injection & Cross-Site Defenses**: Parameterized queries via ORM/query builder, context-aware output encoding to prevent XSS, and proper CORS/CSRF configurations.
*   **Secrets Isolation**: All credentials, database URIs, and API keys are injected at runtime via environment variables or secret managers. No secrets in Git repositories.
*   **Audit Logging**: Comprehensive, append-only logging of sensitive actions (admin configuration edits, user role updates, SOS triggers, report reassignment).
*   **Principle of Least Privilege**: Application database users possess only necessary DML permissions (SELECT, INSERT, UPDATE, DELETE); administrative DDL migrations are executed separately.

---

## 16. Observability

*   **Structured Logging**: JSON-formatted logs containing correlation IDs (`trace_id`), timestamps, log levels, and request context.
*   **Error Monitoring**: Integrated exception tracking (e.g., Sentry) capturing unhandled errors, stack traces, and relevant execution context without leaking PII.
*   **Health Checks**: Dedicated `/health/liveness` and `/health/readiness` endpoints monitoring API process state, database connectivity, and queue availability.
*   **Metrics & Alerts**: Monitoring of HTTP latencies, 5xx error rates, queue depths, job failure rates, and background worker health.

---

## 17. Backups and Disaster Recovery

*   **Database Resilience**: Automated daily snapshots coupled with continuous Write-Ahead Log (WAL) archiving for Point-in-Time Recovery (PITR).
*   **Media Durability**: Redundant cloud object storage with high built-in durability.
*   **Target RPO / RTO (Recommended Guidelines)**:
    *   *Recovery Point Objective (RPO)*: < 5 minutes.
    *   *Recovery Time Objective (RTO)*: < 4 hours.
*   **Restore Testing**: Scheduled periodic disaster restore drills on staging infrastructure.

---

## 18. Environments

*   **Development**: Local development environment utilizing containerized services (PostgreSQL, Redis).
*   **Staging**: Pre-production mirror for integration testing, QA, and validation using sanitized or synthetic test data.
*   **Production**: High-availability, monitored live environment with strict access controls.
*   **Strict Isolation**: Staging and Production environments use entirely separate database instances, storage buckets, API keys, and credential sets.

---

## 19. Deployment Architecture

*   **Managed PaaS / Cloud Services**: Deployed on managed infrastructure (e.g., AWS App Runner / ECS Fargate, Render, or equivalent managed PaaS) with managed PostgreSQL and Redis services to minimize operational maintenance.
*   **Automated CI/CD**: Automated pipelines run linting, unit tests, and security scans on pull requests. Merges to `main` trigger automated staging deployments; production deployments require manual promotional approval.

---

## 20. Cost Awareness & Efficiency

*   **Low Baseline**: Starts with minimal resource allocation (single API container, small managed DB instance, pay-per-request object storage).
*   **Cost Hotspot Controls**:
    *   *Media Transfer*: Controlled by client-side compression, presigned uploads, and CDN caching for public assets.
    *   *Database Load*: Managed by selective caching of configuration data and strict pagination.
    *   *Notification Costs*: Prevented from runaway scaling through rate limiting and deduplication.

---

## 21. Future AI Architecture

*   **Decoupled & Asynchronous**: Future intelligent features (automatic issue categorization, priority recommendations, duplicate detection) will run as asynchronous consumers or isolated sidecar services.
*   **Non-Blocking Fallback**: AI services are strictly non-critical enhancements. If an AI service fails or times out, the report workflow continues seamlessly with manual categorization and prioritization. Core system availability never depends on AI components.

---

## 22. Technology Decision Matrix

| Capability | Evaluated Options | Recommendation & Rationale |
| :--- | :--- | :--- |
| **Frontend** | React / Next.js (Web/PWA) vs React Native | **React / Next.js (Web/PWA)**: Optimal responsive web experience, zero-install onboarding, unified codebase, extensible to mobile. |
| **Backend API** | Node.js (TypeScript) vs Python (FastAPI) | **Node.js (TypeScript)**: End-to-end type safety, robust ecosystem for web APIs, rich tooling for asynchronous event and queue processing. |
| **Database** | PostgreSQL vs MongoDB | **PostgreSQL**: Strong ACID guarantees, robust relational data modeling, proven performance, rich indexing. |
| **Authentication** | Managed/Established Auth Engine vs Scratch JWT | **Managed / Established Auth with IdentityProvider Abstraction**: Mature security, reliable password handling, clean path to future SAML/OIDC SSO. |
| **Object Storage**| Cloud Object Storage (S3 API) vs Local Disk | **Cloud Object Storage (S3 API)**: Scalable, durable, supports presigned direct uploads and automated lifecycle rules. |
| **Background & Queues** | Redis + BullMQ vs Cloud SQS | **Redis + BullMQ**: Durable, feature-rich job scheduling (retries, backoff, dead-letter, stalled job recovery) with minimal vendor lock-in. |
| **Hosting** | Managed PaaS / Containers vs Raw VMs | **Managed PaaS / Container Services**: Eliminates server administration overhead while allowing straightforward horizontal scaling. |

---

## 23. Architectural Principles

1.  **Security by default**: Deny access by default; enforce authorization server-side on every request.
2.  **Reliability over convenience for critical workflows**: Critical state changes, domain events, and emergency alerts must be designed so failures are detected, retried, audited, and recoverable.
3.  **Stateless application layer**: Keep API instances stateless to support frictionless horizontal scaling.
4.  **Decoupled long-running work**: Offload slow, external, or failure-prone operations to durable background queues.
5.  **Object storage for media**: Keep binary files completely outside the relational database.
6.  **Transactional integrity**: Atomic state updates and transactional outbox patterns protect data consistency across domain events.
7.  **AI optional**: AI features serve strictly as progressive enhancements and must never block core platform operations.
8.  **Strict environment separation**: Complete isolation of credentials, data stores, and environments.

---

## 24. Architectural Risks & Mitigations

1.  **Risk**: Inconsistent downstream events (e.g., report updated but notification lost due to process crash).
    *   *Mitigation*: Transactional Outbox pattern ensures event records are committed atomically with business entity updates.
2.  **Risk**: Accidental public exposure of private student issue photos via CDN.
    *   *Mitigation*: Strict enforcement of authorization-checked signed URLs for private report media; CDN edge configured not to serve report media publicly without valid signatures.
3.  **Risk**: Emergency/SOS workflow blocked by downstream gateway delays or queue backup.
    *   *Mitigation*: Dedicated priority queue for SOS events, fast asynchronous client acknowledgement, strict timeout limits, and secondary fallback alerting paths.
4.  **Risk**: Complexity during future institutional SSO integration.
    *   *Mitigation*: `IdentityProvider` abstraction layer cleanly isolates authentication providers from internal authorization and user records.

---

## 25. Implementation Readiness Assessment

### Summary
*   **Recommended Architecture**: Modular Monolith backend paired with a Responsive Web / PWA frontend, backed by PostgreSQL, Redis (Durable Queue + Cache), and Object Storage.
*   **Recommended Technology Stack**: Node.js/TypeScript (Backend), React/Next.js (Frontend), PostgreSQL (Primary Relational Database), Redis with BullMQ (Background Queue & Caching), S3-compatible Object Storage (Media).
*   **Major Decisions**:
    *   Modular monolith selected for maintainable, low-complexity scalability.
    *   Established/managed authentication foundation under an abstract `IdentityProvider` interface for clean future OIDC/SAML institutional SSO integration.
    *   Transactional Outbox pattern mandated for reliable event dispatch.
    *   Dedicated high-priority emergency SOS workflow with fallback and delivery tracking.
    *   Controlled, signed access for private media files.
    *   Pragmatic PostgreSQL scaling strategy based on measured load.
*   **Remaining Assumptions**: Default 7-day auto-close and 12-month media retention serve as baseline defaults until institutional administrators adjust them via configuration.
*   **Implementation Status**: **🟢 ARCHITECTURE HARDENED & APPROVED (v1)**.
*   **Next Steps**: Proceed to the **Database Schema Design** and **API Contract Specification** phases.
