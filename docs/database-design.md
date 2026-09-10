# OnCampus Database Design Specification (PostgreSQL)

## 1. Database Design Principles

The OnCampus database is designed for **PostgreSQL** to support a mission-critical campus operations platform. The design adheres to the following foundational principles:

1. **Strong Relational Integrity**: Enforce foreign keys, check constraints, non-nullable columns, and relational invariants at the database engine level.
2. **ACID Transactions & Atomicity**: Critical state changes (e.g., status changes, assignments, emergency triggers) must execute atomically alongside audit logs and outbox events.
3. **Data Isolation & Ownership**: Schema layout must directly support server-side row-level filtering and ownership verification for Students, Staff, and Admins.
4. **Historical Immutability**: Critical lifecycle actions, status changes, assignments, and audit logs must be append-only to preserve operational history.
5. **Pragmatic Normalization**: Normalize core entities to eliminate anomalies while selectively retaining snapshot metadata (e.g., preserving category names or location strings on historical reports) to safeguard against destructive administrative renames.
6. **No Premature Complexity**: Single unified PostgreSQL database instance without unnecessary distributed or microservice-specific databases for the MVP.

---

## 2. Identifiers

### Evaluation: UUIDv7 vs. Sequential Integers vs. Random UUIDv4

| Criteria | Sequential Integer (BIGINT) | Random UUID (v4) | Time-Ordered UUID (UUIDv7) |
| :--- | :--- | :--- | :--- |
| **Public Enumeration Protection** | Poor (vulnerable to scraping) | Excellent | Excellent |
| **B-Tree Index Clustering** | Excellent (sequential append) | Poor (random I/O page splits) | Excellent (time-ordered sequential) |
| **Sorting / Ordering by ID** | Yes | No | Yes (embedded timestamp) |
| **Distributed / Client Generation** | No (requires central sequence) | Yes | Yes |

### Selected Strategy: UUIDv7 (128-bit Time-Ordered UUID)
* **Rationale**: UUIDv7 provides the privacy and distributed generation benefits of standard UUIDs while maintaining natural time-ordering at the database index layer. This prevents B-tree index fragmentation and page-split overhead common with UUIDv4, ensuring high write performance even as report and log tables scale to millions of records.

---

## 3. Users and Identity

To decouple authentication providers from core user profile data, the identity model separates application accounts from external authentication identities.

```mermaid
erDiagram
    users ||--o{ auth_identities : "has authentication links"
    users ||--o| student_profiles : "has"
    users ||--o| staff_profiles : "has"
```

### Entities
* **`users`**: Base identity record containing immutable platform ID, active status, system role (`STUDENT`, `STAFF`, `ADMIN`), and primary verified email.
* **`auth_identities`**: Decouples authentication providers from the user record. Supports local password credentials (managed hash), with native schema support for future OIDC/SAML institutional SSO links (`provider_name`, `provider_subject_id`).
* **`student_profiles`**: Student-specific attributes (Student Registration ID, Academic Department, Enrollment Year, Phone Number).
* **`staff_profiles`**: Staff-specific attributes (Employee ID, Office Location, Title, Operational Status).

---

## 4. Authorization Model

The system utilizes a hybrid model: **Role-Based Access Control (RBAC)** for broad access tiers, supplemented with **Scoped Permissions** for fine-grained departmental authority.

### Role Tiers
* **`STUDENT`**: Restricted strictly to their own submitted reports, public announcements, and emergency features.
* **`STAFF`**: Assigned to one or more departments; authorized to view and progress reports assigned to them or within their department.
* **`ADMIN`**: Global administrative capabilities across all departments, taxonomy, locations, and configuration.

### Scoped Permissions (`staff_department_scopes`)
* Rather than creating complex custom role tiers (e.g., "Department Manager"), a staff member is assigned one or more departments with explicit permission flags (e.g., `can_assign_reports`, `can_view_department_analytics`, `can_manage_department_staff`).

---

## 5. Departments

Departments represent organizational units responsible for campus maintenance, IT, security, and facility operations.

```mermaid
erDiagram
    departments ||--o{ department_memberships : "has members"
    users ||--o{ department_memberships : "assigned to"
    departments ||--o{ reports : "assigned department"
```

### Structure & Rules
* **`departments`**: Unique department identifier, name, code (e.g., `FACILITIES`, `IT_SUPPORT`), operational status (`ACTIVE`, `INACTIVE`), and routing email.
* **`department_memberships`**: Join table mapping `users` (Staff) to `departments`.
* **Decision**: A staff member may belong to **multiple departments** (e.g., a technician handling both Electrical and General Facilities). One department is designated as `is_primary`.

---

## 6. Campus Location Hierarchy

The campus location model uses a strict hierarchical structure to ensure data consistency and prevent unstructured free-text entry from degrading reporting accuracy.

```mermaid
erDiagram
    campuses ||--o{ buildings : "contains"
    buildings ||--o{ floors : "contains"
    floors ||--o{ rooms_areas : "contains"
    rooms_areas ||--o{ reports : "located at"
```

### Hierarchy Levels
1. **`campuses`**: Physical campus site (e.g., `Main Campus`, `North Campus`).
2. **`buildings`**: Specific building within a campus (e.g., `Science Block A`).
3. **`floors`**: Specific floor within a building (e.g., `Floor 3`, `Basement`).
4. **`rooms_areas`**: Specific room, lab, corridor, or outdoor landmark (e.g., `Lab 302`, `Main Courtyard`).

### Historical Integrity & Location Changes
* **Immutable Historical Snapshot**: When a report is created, it stores the foreign key reference to `room_area_id`, but also snapshots the fully qualified location string (`"Main Campus > Science Block A > Floor 3 > Lab 302"`) at the moment of submission. This guarantees historical reports retain accurate location context even if buildings or rooms are reorganized or renamed later.
* **GPS Coordinates**: Optional `latitude` and `longitude` fields stored with high precision on the report record.

---

## 7. Issue Taxonomy (Categories & Priorities)

Categories and priorities are fully dynamic, database-driven entities managed by Administrators.

### Entities
* **`issue_categories`**: Dynamic taxonomy table (`name`, `description`, `icon`, `is_active`, `display_order`, `default_department_id`). Initial seeded categories include Electrical, Plumbing / Water, Internet / Wi-Fi, Cleaning / Hygiene, Furniture, Classroom / Lab, Hostel / Residence, Security, Transportation, Food / Cafeteria, Parking, Grounds / Landscaping, Equipment, Other.
* **`issue_priorities`**: Dynamic priority definitions (`code`, `name`, `rank_order`, `description`, `is_active`). Initial seeded priorities: `LOW`, `MEDIUM`, `HIGH`, `CRITICAL`.
* **Historical Preservation**: Reports maintain foreign key references while capturing snapshot strings of the category name and priority code at creation time.

---

## 8. Reports Model

The `reports` table is the central entity of OnCampus, coordinating state, actors, taxonomy, and location.

### Key Attributes
* **Identification**: `id` (UUIDv7), `tracking_number` (human-readable sequential code, e.g., `REP-2026-00124`).
* **Reporter**: `reporter_id` (FK to `users`, constrained to `STUDENT` role on creation).
* **Location**: `room_area_id` (FK), `location_snapshot` (TEXT), `gps_latitude` (NUMERIC), `gps_longitude` (NUMERIC).
* **Classification**: `category_id` (FK), `category_snapshot` (VARCHAR), `priority_id` (FK), `priority_snapshot` (VARCHAR).
* **Assignment**: `department_id` (FK), `assigned_staff_id` (FK to `users`).
* **Status**: `current_status` (VARCHAR/ENUM), `version` (INT for optimistic locking).
* **Description & Details**: `title` (VARCHAR), `description` (TEXT).
* **Lifecycle Timestamps**: `created_at`, `acknowledged_at`, `assigned_at`, `in_progress_at`, `resolved_at`, `closed_at`, `auto_closed_at`, `reopened_at`, `updated_at`.

---

## 9. Report State Machine & Transitions

The database enforces valid lifecycle transitions through structured status history and transactional validation.

```mermaid
stateDiagram-v2
    [*] --> SUBMITTED
    SUBMITTED --> ACKNOWLEDGED : Admin / Dept acknowledges
    ACKNOWLEDGED --> ASSIGNED : Admin assigns to Staff
    ASSIGNED --> IN_PROGRESS : Staff begins work
    IN_PROGRESS --> RESOLVED : Staff marks resolved
    RESOLVED --> STUDENT_CONFIRMED : Student accepts fix
    STUDENT_CONFIRMED --> CLOSED : Terminal state
    RESOLVED --> CLOSED : 7-Day Auto-Close
    RESOLVED --> IN_PROGRESS : Student rejects resolution (Reopened)
```

### `report_status_history` (Append-Only Audit)
* **Attributes**: `id`, `report_id`, `from_status`, `to_status`, `actor_id`, `actor_role`, `transition_reason`, `is_automatic` (Boolean), `created_at`.
* **Transition Integrity**: Application updates to `reports.current_status` must execute within the same transaction that inserts a corresponding `report_status_history` record.

---

## 10. Report Assignment History

To track operational accountability and prevent overwriting assignment history, assignments are recorded in a dedicated audit table.

### `report_assignment_history`
* **Attributes**: `id`, `report_id`, `previous_department_id`, `new_department_id`, `previous_staff_id`, `new_staff_id`, `assigned_by_id`, `reassignment_reason`, `assigned_at`.
* Tracks both initial department assignment and subsequent individual technician reassignments.

---

## 11. Progress Notes & Visibility Control

Staff and Admins record progress updates, diagnostic notes, and work logs on reports.

### `report_progress_notes`
* **Attributes**: `id`, `report_id`, `author_id`, `author_role`, `note_text`, `visibility_scope`, `created_at`, `updated_at`.
* **Visibility Scopes**:
    * `PUBLIC`: Visible to the student reporter, assigned staff, and admins.
    * `INTERNAL`: Visible strictly to staff and admins (e.g., contractor quotes, internal diagnostic codes).

---

## 12. Media Metadata

Binary files are stored in external Object Storage (S3). PostgreSQL stores only metadata and verification state.

### `report_media`
* **Attributes**: `id`, `report_id`, `uploader_id`, `storage_bucket`, `storage_key`, `original_file_name`, `mime_type`, `file_size_bytes`, `sha256_checksum`, `upload_status` (`PENDING`, `VERIFIED`, `REJECTED`), `quarantine_status` (`CLEAN`, `SUSPICIOUS`, `QUARANTINED`), `retention_status` (`ACTIVE`, `SCHEDULED_DELETION`, `DELETED`), `created_at`, `deleted_at`.
* **Access Rule**: The API generates time-limited presigned URLs on-demand; open public CDN URLs are prohibited for private report media.

---

## 13. Notifications & User Preferences

### Entities
* **`notifications`**: In-app notifications deliverable directly to users.
    * `id`, `recipient_id`, `event_type`, `title`, `body`, `action_url`, `is_read`, `read_at`, `created_at`.
* **`notification_delivery_attempts`**: Multi-channel delivery tracking.
    * `id`, `notification_id`, `channel` (`IN_APP`, `EMAIL`, `PUSH`, `SMS`), `status` (`PENDING`, `SENT`, `FAILED`, `BOUNCED`), `attempt_count`, `last_error`, `sent_at`.
* **`user_notification_preferences`**: User-controlled notification opt-ins per category and channel.

---

## 14. Campus Announcements

### `announcements`
* **Attributes**: `id`, `author_id`, `title`, `content`, `priority` (`NORMAL`, `URGENT`, `EMERGENCY`), `target_audience` (`ALL`, `STUDENTS_ONLY`, `STAFF_ONLY`), `target_campus_id` (Optional FK), `published_at`, `expires_at`, `is_pinned`, `is_active`, `created_at`, `updated_at`.
* Distinguishes routine campus updates from urgent broadcasts.

---

## 15. Dedicated Emergency / SOS Model

The SOS system is an isolated, safety-sensitive operational workflow completely decoupled from standard maintenance reports.

```mermaid
erDiagram
    emergency_events ||--o{ emergency_delivery_attempts : "tracks dispatches"
    emergency_events ||--o{ emergency_audit_logs : "audit trail"
    users ||--o{ emergency_events : "triggered by"
```

### Entities
* **`emergency_events`**:
    * `id` (UUIDv7), `user_id` (FK to `users`), `status` (`TRIGGERED`, `ACKNOWLEDGED`, `DISPATCHED`, `RESOLVED`, `FALSE_ALARM`, `CLOSED`), `gps_latitude`, `gps_longitude`, `location_description`, `device_telemetry` (JSONB), `triggered_at`, `acknowledged_at`, `acknowledged_by_id`, `resolved_at`, `resolution_notes`.
* **`emergency_delivery_attempts`**:
    * `id`, `emergency_event_id`, `target_system` (`SECURITY_SMS`, `SECURITY_WEBHOOK`, `CAMPUS_POLICE`), `status` (`QUEUED`, `DELIVERED`, `FAILED`), `retry_count`, `error_message`, `dispatched_at`.
* **`emergency_audit_logs`**: Append-only log of every interaction, status shift, or note recorded during an active emergency.

---

## 16. Lost and Found

### `lost_found_items`
* **Attributes**: `id`, `reporter_id`, `item_type` (`LOST`, `FOUND`), `category_id` (FK), `title`, `description`, `location_found_id` (FK to `rooms_areas`), `photo_storage_key`, `status` (`OPEN`, `CLAIMED`, `MODERATED_HIDDEN`, `RETURNED`), `claimant_id` (Optional FK), `claim_notes`, `claim_approved_by_id`, `created_at`, `resolved_at`.

---

## 17. Campus Services Directory

### `campus_services`
* **Attributes**: `id`, `name`, `category` (`HEALTH`, `SECURITY`, `IT_SUPPORT`, `FACILITIES`, `STUDENT_AFFAIRS`), `description`, `contact_phone`, `contact_email`, `physical_location_id` (FK), `operating_hours` (JSONB), `display_order`, `is_active`, `created_at`, `updated_at`.

---

## 18. Append-Only Audit Logging

A centralized immutable audit table for security, operational governance, and compliance.

### `audit_logs`
* **Attributes**: `id` (UUIDv7), `actor_id` (FK to `users`, nullable for system jobs), `actor_role`, `action_type` (e.g., `USER_ROLE_CHANGED`, `REPORT_ASSIGNED`, `CONFIG_UPDATED`, `EMERGENCY_ACKNOWLEDGED`), `entity_type` (e.g., `reports`, `users`, `institutions`), `entity_id` (UUIDv7), `trace_id` (correlation ID), `client_ip`, `user_agent`, `metadata_before` (JSONB), `metadata_after` (JSONB), `created_at`.
* **Security Invariant**: Passwords, auth tokens, and raw private credentials must never be captured in `metadata_before` or `metadata_after`.

---

## 19. Institutional Configuration

Key-value and domain-specific configuration with versioning.

### `institutional_configurations`
* **Attributes**: `id`, `config_key` (e.g., `AUTO_CLOSE_DAYS`, `MEDIA_RETENTION_MONTHS`, `ENABLE_STUDENT_EMERGENCY_SMS`), `config_value` (JSONB), `description`, `updated_by_id` (FK), `updated_at`.
* **Seed Defaults**:
    * `AUTO_CLOSE_DAYS` = `7`
    * `MEDIA_RETENTION_MONTHS` = `12`

---

## 20. Transactional Outbox Pattern

The outbox table ensures absolute consistency between database transactions and asynchronous job queues, eliminating dual-write failure modes.

```mermaid
flowchart LR
    subgraph Transaction [Single Atomic DB Transaction]
        UpdateReport[Update Report Status]
        InsertHistory[Insert Status History]
        InsertOutbox[Insert Outbox Event Record]
    end
    
    InsertOutbox --> OutboxTable[(outbox_events Table)]
    OutboxTable --> RelayWorker[Relay Background Worker]
    RelayWorker --> RedisQueue[(Redis / BullMQ Queue)]
```

### `outbox_events`
* **Attributes**: `id` (UUIDv7), `event_type` (e.g., `REPORT_STATUS_CHANGED`, `REPORT_ASSIGNED`, `EMERGENCY_TRIGGERED`), `aggregate_type` (e.g., `REPORT`, `EMERGENCY`), `aggregate_id` (UUIDv7), `payload` (JSONB), `status` (`PENDING`, `PROCESSING`, `PUBLISHED`, `FAILED`), `retry_count` (INT), `next_retry_at` (TIMESTAMP), `locked_at` (TIMESTAMP), `locked_by` (VARCHAR), `error_details` (TEXT), `created_at`, `processed_at`.

---

## 21. Soft Deletion & Data Retention

### Soft Deletion Strategy
* **Used for Reference Entities**: `users`, `departments`, `campuses`, `buildings`, `floors`, `rooms_areas`, `issue_categories`, `issue_priorities`, `announcements`.
    * Implemented via `is_active` (BOOLEAN) and `deleted_at` (TIMESTAMP).
    * Ensures historical reports referencing older buildings or deactivated categories remain valid via foreign keys.
* **Prohibited for Immutable Logs**: `report_status_history`, `report_assignment_history`, `audit_logs`, `emergency_audit_logs`.

### Media Retention Strategy
* Daily background jobs query `report_media` joined with `reports` where `reports.current_status = 'CLOSED'` and `reports.closed_at < NOW() - INTERVAL '12 months'`.
* Files are deleted from Object Storage and flagged as `retention_status = 'DELETED'` in PostgreSQL.

---

## 22. Concurrency & Locking Strategy

1. **Optimistic Locking on Reports**:
   * The `reports` table includes a `version` (INTEGER) column incremented on every update.
   * Concurrent updates (e.g., two admins reassigning simultaneously or a student confirming while an admin resolves) verify `WHERE id = :id AND version = :version`.
2. **Idempotency Keys**:
   * Critical state-transition endpoints accept a client-generated `idempotency_key` stored in `idempotency_records` (`key`, `user_id`, `response_payload`, `expires_at`) to prevent duplicate operations during network retries.
3. **Outbox Row-Level Locking**:
   * Relay workers fetch pending outbox events using `SELECT ... FOR UPDATE SKIP LOCKED LIMIT 50` to enable concurrent workers without race conditions.

---

## 23. Indexing Strategy

Targeted composite and partial B-Tree indexes aligned with real query patterns:

```sql
-- Student Dashboard: Fetch active reports submitted by student
CREATE INDEX idx_reports_reporter_status ON reports (reporter_id, current_status, created_at DESC);

-- Staff Dashboard: Fetch reports assigned to staff member
CREATE INDEX idx_reports_assigned_staff ON reports (assigned_staff_id, current_status, created_at DESC) 
WHERE assigned_staff_id IS NOT NULL;

-- Department Queues: Fetch reports pending assignment in department
CREATE INDEX idx_reports_department_status ON reports (department_id, current_status, created_at DESC);

-- Global Admin Filter: Filter by Category, Priority, and Status
CREATE INDEX idx_reports_category_priority ON reports (category_id, priority_id, current_status);

-- Location Hierarchy Traversal
CREATE INDEX idx_buildings_campus ON buildings (campus_id) WHERE is_active = true;
CREATE INDEX idx_floors_building ON floors (building_id) WHERE is_active = true;
CREATE INDEX idx_rooms_floor ON rooms_areas (floor_id) WHERE is_active = true;

-- Transactional Outbox Worker: Unprocessed events
CREATE INDEX idx_outbox_unprocessed ON outbox_events (status, next_retry_at, created_at) 
WHERE status IN ('PENDING', 'PROCESSING');

-- Unread Notifications for User
CREATE INDEX idx_notifications_unread ON notifications (recipient_id, created_at DESC) 
WHERE is_read = false;

-- Audit Log Lookup by Entity
CREATE INDEX idx_audit_logs_entity ON audit_logs (entity_type, entity_id, created_at DESC);
```

---

## 24. Database Constraints

* **Foreign Keys**: `ON DELETE RESTRICT` on all core taxonomy and location references to prevent accidental cascading deletion of active or historical reports.
* **CHECK Constraints**:
    * Coordinates: `CHECK (gps_latitude BETWEEN -90 AND 90 AND gps_longitude BETWEEN -180 AND 180)`
    * File Size: `CHECK (file_size_bytes > 0 AND file_size_bytes <= 52428800)` (50MB limit)
    * Positive Retries: `CHECK (retry_count >= 0)`
* **Unique Constraints**:
    * Unique tracking numbers: `UNIQUE(tracking_number)`
    * Unique department codes: `UNIQUE(code)`
    * Unique building names per campus: `UNIQUE(campus_id, name)`
    * Unique room names per floor: `UNIQUE(floor_id, name)`

---

## 25. Data Privacy & Minimization

* **Data Minimization**: Reports require only necessary location and description data; student profile contact information is decoupled.
* **Sensitive Access Scoping**: Private report descriptions and media URLs are accessible only via server-side authorization checks.
* **Encryption at Rest**: PostgreSQL database storage and WAL logs encrypted via AES-256 at the storage volume level.
* **Zero Credential Storage**: Application database stores no plaintext passwords or OAuth client secrets.

---

## 26. Analytics & Operational Metrics

The schema supports direct operational reporting without a separate data warehouse for MVP:

* **Resolution Times**: Calculated via `reports.created_at` and `reports.resolved_at`.
* **Department Performance**: Aggregated via `reports.department_id` and `report_assignment_history`.
* **Campus Hotspots**: Aggregated via `reports.room_area_id` joined across `buildings` and `floors`.
* **Recurring Issues**: Monitored by grouping `category_id` and `room_area_id` over sliding time windows.

---

## 27. Entity Relationship Diagram

```mermaid
erDiagram
    users ||--o{ auth_identities : "has"
    users ||--o| student_profiles : "has"
    users ||--o| staff_profiles : "has"
    users ||--o{ department_memberships : "member of"
    departments ||--o{ department_memberships : "has"
    
    campuses ||--o{ buildings : "contains"
    buildings ||--o{ floors : "contains"
    floors ||--o{ rooms_areas : "contains"
    
    issue_categories ||--o{ reports : "categorizes"
    issue_priorities ||--o{ reports : "prioritizes"
    departments ||--o{ reports : "assigned to"
    rooms_areas ||--o{ reports : "located at"
    users ||--o{ reports : "submits (student)"
    users ||--o{ reports : "assigned (staff)"
    
    reports ||--o{ report_status_history : "tracks"
    reports ||--o{ report_assignment_history : "tracks"
    reports ||--o{ report_progress_notes : "contains"
    reports ||--o{ report_media : "attaches"
    
    users ||--o{ notifications : "receives"
    users ||--o{ emergency_events : "triggers"
    emergency_events ||--o{ emergency_delivery_attempts : "tracks"
    
    users ||--o{ audit_logs : "records actor"
```

---

## 28. Table Catalog

| Table Name | Purpose | Primary Key | Important Foreign Keys | Sensitivity | Retention Strategy |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `users` | Base user identity | `id` (UUIDv7) | - | High | Soft delete |
| `auth_identities` | Auth credentials / SSO links | `id` (UUIDv7) | `user_id` | Critical | Soft delete |
| `student_profiles` | Student details | `user_id` (UUIDv7) | `user_id` | High | Soft delete |
| `staff_profiles` | Staff details | `user_id` (UUIDv7) | `user_id` | Medium | Soft delete |
| `departments` | Operational units | `id` (UUIDv7) | - | Low | Soft delete |
| `department_memberships` | Staff department mapping | `id` (UUIDv7) | `user_id`, `department_id` | Medium | Soft delete |
| `campuses` | Campus sites | `id` (UUIDv7) | - | Low | Soft delete |
| `buildings` | Campus buildings | `id` (UUIDv7) | `campus_id` | Low | Soft delete |
| `floors` | Building floors | `id` (UUIDv7) | `building_id` | Low | Soft delete |
| `rooms_areas` | Specific rooms/locations | `id` (UUIDv7) | `floor_id` | Low | Soft delete |
| `issue_categories` | Configurable categories | `id` (UUIDv7) | `default_department_id` | Low | Soft delete |
| `issue_priorities` | Configurable priorities | `id` (UUIDv7) | - | Low | Soft delete |
| `reports` | Core issue records | `id` (UUIDv7) | `reporter_id`, `room_area_id`, `category_id`, `priority_id`, `department_id`, `assigned_staff_id` | High | Retained indefinitely |
| `report_status_history` | Status audit log | `id` (UUIDv7) | `report_id`, `actor_id` | Medium | Immutable |
| `report_assignment_history`| Assignment history | `id` (UUIDv7) | `report_id`, `new_department_id`, `new_staff_id`, `assigned_by_id` | Medium | Immutable |
| `report_progress_notes` | Staff notes & updates | `id` (UUIDv7) | `report_id`, `author_id` | Medium | Immutable |
| `report_media` | Evidence file metadata | `id` (UUIDv7) | `report_id`, `uploader_id` | High | 12-month deletion |
| `notifications` | In-app alerts | `id` (UUIDv7) | `recipient_id` | Medium | 90-day cleanup |
| `announcements` | Campus broadcasts | `id` (UUIDv7) | `author_id`, `target_campus_id` | Low | Soft delete |
| `emergency_events` | Dedicated SOS logs | `id` (UUIDv7) | `user_id`, `acknowledged_by_id` | Critical | Retained indefinitely |
| `emergency_delivery_attempts`| SOS dispatch tracking | `id` (UUIDv7) | `emergency_event_id` | High | Retained indefinitely |
| `emergency_audit_logs` | Emergency audit trail | `id` (UUIDv7) | `emergency_event_id`, `actor_id` | Critical | Retained indefinitely |
| `lost_found_items` | Lost & found records | `id` (UUIDv7) | `reporter_id`, `category_id`, `location_found_id` | Medium | Soft delete |
| `campus_services` | Service directory | `id` (UUIDv7) | `physical_location_id` | Low | Soft delete |
| `audit_logs` | System security audit | `id` (UUIDv7) | `actor_id` | High | Immutable |
| `institutional_configurations`| System parameters | `id` (UUIDv7) | `updated_by_id` | Medium | Versioned |
| `outbox_events` | Transactional event outbox | `id` (UUIDv7) | - | Low | Pruned after dispatch |
| `idempotency_records` | Duplicate request prevention | `key` (VARCHAR) | `user_id` | Low | 24-hour expiration |

---

## 29. Design Decisions Summary

* **Identifier Strategy**: UUIDv7 for all primary keys (distributed generation, index clustering, enumeration safety).
* **Identity & Roles**: Decoupled auth identities supporting local auth and future SSO; three distinct roles (`STUDENT`, `STAFF`, `ADMIN`) with scoped departmental permissions for staff.
* **Assignment Workflow**: Explicit `REPORT → DEPARTMENT → STAFF` flow backed by immutable assignment history.
* **Location Model**: Structured 4-level hierarchy (`Campus → Building → Floor → Room/Area`) with snapshot preservation and optional GPS coordinates.
* **State Machine Protection**: Relational status history tracking paired with optimistic locking (`version` column) and outbox event creation.
* **Media Strategy**: PostgreSQL tracks metadata and retention flags only; binaries reside in S3 with signed URL access.
* **Reliable Events**: Transactional Outbox pattern implemented directly via `outbox_events` table.
* **Emergency Separation**: Dedicated tables for SOS events, dispatch attempts, and audits to ensure high reliability and isolation.

---

## 30. Database Design Risks & Mitigations

1. **Risk**: Rapid growth of `outbox_events` table degrading polling performance.
   * *Mitigation*: Partial index on `status IN ('PENDING', 'PROCESSING')` keeps the working index extremely small; a scheduled maintenance job archives/purges `PUBLISHED` events older than 7 days.
2. **Risk**: Performance degradation from large `audit_logs` and `report_status_history` tables.
   * *Mitigation*: Tables are append-only and indexed by timestamp and entity; table partitioning by month/year can be enabled seamlessly when data volume warrants.
3. **Risk**: Concurrency conflicts during high-volume report reassignments or updates.
   * *Mitigation*: Optimistic locking (`version` check) prevents silent overwrites; outbox workers use `SKIP LOCKED` to prevent worker contention.

---

## 31. Implementation Readiness Assessment

* **Database Design Status**: **🟢 COMPLETE & READY FOR SPECIFICATION**
* **Next Phase**: **API Contract Design** (REST endpoints, JSON schemas, authentication/authorization middleware contracts, and error structures).
