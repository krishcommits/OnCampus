# OnCampus REST API Contract Specification (v1)

## 1. API Design Principles

The OnCampus API adheres to standard RESTful conventions over HTTPS, returning and accepting JSON payloads.

1. **Protocol & Encoding**: All endpoints communicate over TLS 1.2+ using `application/json` for request and response bodies. UTF-8 character encoding is mandatory.
2. **Resource-Oriented URIs**: URLs use plural nouns representing domain entities (e.g., `/api/v1/reports`, `/api/v1/departments`). Actions that represent state transitions are modeled either as PATCH operations or dedicated sub-resource transitions (e.g., `POST /api/v1/reports/{id}/confirm-resolution`).
3. **API Versioning**: Strict URI path versioning prefixed with `/api/v1`.
4. **Identifiers**: All resource identifiers are canonical **UUIDv7** strings (e.g., `018d3b2f-7c1a-7b3c-9a4f-8e2b9c7d1e0f`). Sequential integers are never exposed as primary keys.
5. **Timestamps**: All date-time values are transmitted as ISO 8601 UTC strings with second/millisecond precision and explicit timezone offset (e.g., `2026-09-10T11:45:00.000Z`).
6. **Server-Authoritative State**: The server computes and enforces all lifecycle state transitions, timestamps, author IDs, and location snapshots. Client-submitted roles, timestamps, or authorization scopes are rejected.

---

## 2. Authentication and Session Model

Authentication verifies identity and establishes a secure session context, completely separate from authorization.

### Session Lifecycle
* **Mechanism**: Session-based authentication using secure, HttpOnly, SameSite cookies or bearer JWTs issued by the authentication provider.
* **Header Support**: Bearer tokens are supported via `Authorization: Bearer <token>` for programmatic and mobile clients.
* **Identity Abstraction**: The backend interacts with an `IdentityProvider` interface. Local email/password authentication is utilized for MVP, while the session structure is engineered to accept future SAML 2.0 / OIDC assertions without modifying downstream endpoints.

### Authentication Endpoints
* `POST /api/v1/auth/register` - Student self-registration with institutional email validation.
* `POST /api/v1/auth/login` - Authenticate credentials and issue session.
* `POST /api/v1/auth/logout` - Invalidate active session/token.
* `GET /api/v1/auth/me` - Retrieve authenticated user identity, role, profile details, and active departmental scopes.

---

## 3. Authorization Model

Authorization is strictly enforced server-side on every request before business logic executes.

### Role Tiers
* **`STUDENT`**:
    * Full access to own profile, own report submissions, own notifications, public announcements, and emergency SOS triggers.
    * Forbidden from viewing other students' reports or accessing staff/admin operational views.
* **`STAFF`**:
    * Access to operational dashboards, reports assigned directly to them, and reports within their assigned department(s) when authorized.
    * Authorized to add progress notes (public/internal), change progress status, and mark assigned reports as `RESOLVED`.
    * Prohibited from accessing global institutional configurations or modifying user accounts.
* **`ADMIN`**:
    * Global administrative authority across all reports, staff assignments, departments, campus locations, taxonomy, user management, and system configuration.

### IDOR & Resource-Level Authorization Rules
1. **Report Access**: A request for `/api/v1/reports/{id}` verifies:
   * If user is `STUDENT`: `report.reporter_id == user.id`. If false, returns `404 Not Found` (to avoid leaking resource existence) or `403 Forbidden`.
   * If user is `STAFF`: `report.assigned_staff_id == user.id` OR user holds valid department scope for `report.department_id`.
   * If user is `ADMIN`: Granted access within institutional boundary.
2. **Knowing an ID Is Never Sufficient**: Every endpoint validates ownership and scope at the database query layer.

---

## 4. Standard API Response Format

All responses share a predictable top-level envelope.

### Successful Single Resource Response (`200 OK` / `201 Created`)
```json
{
  "data": {
    "id": "018d3b2f-7c1a-7b3c-9a4f-8e2b9c7d1e0f",
    "type": "report",
    "attributes": {
      "trackingNumber": "REP-2026-00142",
      "title": "Water leak in Room 302",
      "status": "IN_PROGRESS",
      "version": 3,
      "createdAt": "2026-09-10T10:15:30.000Z"
    }
  }
}
```

### Successful Collection Response with Cursor Pagination
```json
{
  "data": [
    {
      "id": "018d3b2f-7c1a-7b3c-9a4f-8e2b9c7d1e0f",
      "type": "report",
      "attributes": { "trackingNumber": "REP-2026-00142", "status": "IN_PROGRESS" }
    }
  ],
  "pagination": {
    "limit": 20,
    "hasMore": true,
    "nextCursor": "ZXlKaGJHY2lPaUpTVXpVeE1...",
    "totalCount": 145
  }
}
```

### Standard Error Response Format
```json
{
  "error": {
    "code": "RESOURCE_NOT_FOUND",
    "message": "The requested report does not exist or you do not have access.",
    "details": {
      "resourceId": "018d3b2f-7c1a-7b3c-9a4f-8e2b9c7d1e0f"
    },
    "requestId": "req_8f1b2c3d-e4a5-6789-abcd-ef0123456789"
  }
}
```

---

## 5. Pagination, Filtering, Sorting, and Searching

### Query Conventions
* **Cursor Pagination (Recommended for dynamic streams/reports)**:
    * `?limit=20&cursor=eyJjcmVhdGVkQXQiOiIyMDI2LTA5...`
    * Max limit is capped at `100` records per request (default: `20`).
* **Offset Pagination (Allowed for static configuration/reference data)**:
    * `?page=1&limit=25`
* **Filtering**: Exact match attributes use direct keys:
    * `?status=IN_PROGRESS&categoryId=018d...&departmentId=018d...`
    * Multiple values: `?status=SUBMITTED,ACKNOWLEDGED`
* **Sorting**: Prefixed with `-` for descending order:
    * `?sort=-createdAt` (newest first), `?sort=priorityRank,-createdAt`
* **Text Search**: Simple query parameter `?search=leak` sanitizes input and performs indexed text search.
* **Validation**: Unrecognized query parameters or invalid cursor tokens return `400 BAD_REQUEST`.

---

## 6. Concurrency and Idempotency

### Optimistic Locking (`version` check)
To prevent lost updates (e.g., two administrators reassigning a ticket concurrently, or a student confirming resolution while staff updates notes), mutative requests on reports require the resource `version` in the payload or via the `If-Match` HTTP header.

* If the submitted version does not match the database state, the API returns:
  * **HTTP 409 Conflict** (`VERSION_CONFLICT`).

### Idempotency Keys
For critical state transitions and report creation, clients may supply an `Idempotency-Key` header (UUID):
* `Idempotency-Key: 550e8400-e29b-41d4-a716-446655440000`
* The API stores the outcome for 24 hours. Repeating the exact request returns the cached response without re-executing business logic or domain events.

---

## 7. Student APIs

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `POST` | `/api/v1/auth/register` | Register new student account |
| `GET` | `/api/v1/student/dashboard` | Aggregated dashboard: active reports, unread notifications, recent announcements |
| `GET` | `/api/v1/student/profile` | View student profile & contact details |
| `PATCH`| `/api/v1/student/profile` | Update contact information (phone) |
| `GET` | `/api/v1/student/reports` | List reports submitted by the authenticated student |
| `POST` | `/api/v1/reports` | Submit a new campus report |
| `GET` | `/api/v1/reports/{id}` | View detailed report information (ownership verified) |
| `GET` | `/api/v1/reports/{id}/timeline` | View chronological status history and public progress notes |
| `POST` | `/api/v1/reports/{id}/confirm-resolution` | Student accepts resolution -> Transitions report to `CLOSED` |
| `POST` | `/api/v1/reports/{id}/reject-resolution` | Student rejects resolution -> Reopens report to `IN_PROGRESS` |
| `POST` | `/api/v1/sos` | Trigger high-priority emergency alert |

---

## 8. Report APIs & State Machine

### Approved Lifecycle State Machine
```
SUBMITTED 
  → ACKNOWLEDGED (Admin/Dept)
  → ASSIGNED (Admin assigns Staff)
  → IN PROGRESS (Staff starts work)
  → RESOLVED (Staff/Admin finishes work)
  → STUDENT CONFIRMED (Student confirms)
  → CLOSED (Terminal state; or 7-day automated closure)
```
* **Rejection / Reopening**: From `RESOLVED`, student can submit a rejection reason, returning the state to `IN_PROGRESS`.

### Report State Transition Permissions Matrix

| From Status | To Status | Allowed Actors | Endpoint |
| :--- | :--- | :--- | :--- |
| `SUBMITTED` | `ACKNOWLEDGED` | Admin, Authorized Staff | `POST /api/v1/reports/{id}/acknowledge` |
| `ACKNOWLEDGED` | `ASSIGNED` | Admin, Authorized Staff | `POST /api/v1/reports/{id}/assign` |
| `ASSIGNED` | `IN_PROGRESS` | Assigned Staff, Admin | `POST /api/v1/reports/{id}/start-progress` |
| `IN_PROGRESS` | `RESOLVED` | Assigned Staff, Admin | `POST /api/v1/reports/{id}/resolve` |
| `RESOLVED` | `STUDENT_CONFIRMED`| Submitting Student | `POST /api/v1/reports/{id}/confirm-resolution` |
| `STUDENT_CONFIRMED`| `CLOSED` | System / Automatic | Automatic transition on confirmation |
| `RESOLVED` | `CLOSED` | System (Auto-Close) | Scheduled background job (7 days) |
| `RESOLVED` | `IN_PROGRESS` | Submitting Student | `POST /api/v1/reports/{id}/reject-resolution` |

---

## 9. Media Upload API (Secure S3 Workflow)

Direct-to-object-storage upload pattern prevents large binary data from passing through the API cluster.

```mermaid
sequenceDiagram
    participant Client as Student App
    participant API as API Server
    participant S3 as Object Storage (S3)

    Client->>API: POST /api/v1/media/upload-url (filename, mimeType, size)
    API->>API: Validate MIME (image/jpeg, image/png, video/mp4) & size (<=50MB)
    API->>API: Generate unique storageKey (UUIDv7)
    API-->>Client: 200 OK (uploadUrl, mediaId, storageKey, headers, expiresIn)
    Client->>S3: PUT [uploadUrl] (binary file data)
    Client->>API: POST /api/v1/reports (payload includes mediaId)
    API->>API: Verify media upload status & attach to Report
```

### Media Endpoints
* `POST /api/v1/media/upload-url`
  * **Input**: `{ "fileName": "photo.jpg", "mimeType": "image/jpeg", "fileSizeBytes": 4500000 }`
  * **Output**: `{ "mediaId": "018d3b...", "uploadUrl": "https://s3.amazonaws.com/...", "expiresInSeconds": 900 }`
* `GET /api/v1/media/{mediaId}/download-url`
  * **Access**: Authenticated users with authorization to the parent report.
  * **Output**: `{ "downloadUrl": "https://cdn.oncampus.edu/media/...?signature=...", "expiresInSeconds": 300 }`
  * **Constraint**: Media URLs expire quickly; raw bucket paths and public CDN access are strictly blocked.

---

## 10. Staff APIs

| Method | Endpoint | Purpose | Allowed Roles |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/staff/dashboard` | Staff metrics: pending tasks, active assignments | `STAFF`, `ADMIN` |
| `GET` | `/api/v1/staff/reports` | List reports assigned directly to authenticated staff | `STAFF`, `ADMIN` |
| `GET` | `/api/v1/staff/departments/{deptId}/reports` | List department queue (requires department scope) | `STAFF` (Scoped), `ADMIN` |
| `POST` | `/api/v1/reports/{id}/progress-notes` | Add progress note (supports `isInternal` flag) | `STAFF`, `ADMIN` |
| `POST` | `/api/v1/reports/{id}/start-progress` | Transition assigned report to `IN_PROGRESS` | `STAFF`, `ADMIN` |
| `POST` | `/api/v1/reports/{id}/resolve` | Mark assigned report as `RESOLVED` with resolution notes | `STAFF`, `ADMIN` |

---

## 11. Admin APIs

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `GET` | `/api/v1/admin/dashboard` | High-level campus operational overview & metrics |
| `GET` | `/api/v1/admin/reports` | Global report search, multi-filter, and assignment queue |
| `POST` | `/api/v1/reports/{id}/reassign` | Reassign report to different department or staff member |
| `GET` | `/api/v1/admin/users` | List and search users across all roles |
| `PATCH`| `/api/v1/admin/users/{id}/role` | Update user role and departmental permissions |
| `GET` | `/api/v1/admin/analytics/overview` | Aggregated resolution times, department throughput |
| `GET` | `/api/v1/admin/audit-logs` | Query append-only security and operational audit logs |

---

## 12. Admin Configuration APIs

Administrators manage institutional taxonomy and location hierarchies without code changes or database scripts.

| Method | Endpoint | Resource |
| :--- | :--- | :--- |
| `GET` / `POST` | `/api/v1/admin/config/categories` | Issue Categories (Electrical, Plumbing, etc.) |
| `PATCH` | `/api/v1/admin/config/categories/{id}` | Update/Deactivate Category |
| `GET` / `POST` | `/api/v1/admin/config/priorities` | Issue Priorities (LOW, MEDIUM, HIGH, CRITICAL) |
| `GET` / `POST` | `/api/v1/admin/config/departments` | Operational Departments |
| `GET` / `POST` | `/api/v1/admin/config/locations/campuses` | Campus Sites |
| `GET` / `POST` | `/api/v1/admin/config/locations/buildings` | Buildings |
| `GET` / `POST` | `/api/v1/admin/config/locations/floors` | Floors |
| `GET` / `POST` | `/api/v1/admin/config/locations/rooms` | Rooms / Areas |
| `GET` / `PATCH`| `/api/v1/admin/config/institutional-settings` | Auto-close days (default 7), Retention (default 12m) |

---

## 13. Notifications API

MVP implements **in-app notifications** queried directly from the database.

* `GET /api/v1/notifications` - List user notifications (paginated, sorted by `createdAt DESC`).
* `GET /api/v1/notifications/unread-count` - Lightweight badge polling endpoint returning `{ "unreadCount": 4 }`.
* `PATCH /api/v1/notifications/{id}/read` - Mark single notification as read.
* `POST /api/v1/notifications/mark-all-read` - Bulk mark all active notifications as read.

---

## 14. Emergency / SOS API

The SOS workflow is an isolated, safety-sensitive API path designed for rapid acknowledgement and reliable asynchronous escalation.

```mermaid
sequenceDiagram
    participant Student as Student Client
    participant API as API Server
    participant DB as PostgreSQL
    participant Outbox as Outbox Relay / SOS Queue

    Student->>API: POST /api/v1/sos (latitude, longitude, locationNote)
    API->>DB: Atomic Insert: emergency_events & outbox_events
    API-->>Student: 202 Accepted (emergencyEventId, status: "DISPATCHING", instructions)
    Outbox->>Outbox: High-priority dispatch worker triggers SMS / Security Webhooks
```

* `POST /api/v1/sos`
  * **Request**: `{ "latitude": 12.9716, "longitude": 77.5946, "locationDetails": "Library 2nd floor staircase" }`
  * **Response (`202 Accepted`)**:
    ```json
    {
      "data": {
        "emergencyId": "018d3b2f-9999-7b3c-9a4f-8e2b9c7d1e0f",
        "status": "DISPATCHING",
        "acknowledgedAt": "2026-09-10T11:45:01.000Z",
        "notice": "Emergency broadcast initiated. Campus security is being dispatched. If in immediate life danger, call 911."
      }
    }
    ```
* `GET /api/v1/sos/{id}/status` - Polling status for active emergency event.
* `POST /api/v1/admin/sos/{id}/acknowledge` - Responding campus security acknowledges active event.
* `POST /api/v1/admin/sos/{id}/resolve` - Close event with official incident report notes.

---

## 15. Announcements API

* `GET /api/v1/announcements` - List active announcements targeted to the authenticated user's role and campus.
* `GET /api/v1/announcements/{id}` - Retrieve full announcement details.
* `POST /api/v1/admin/announcements` - Create and publish campus announcement (Admin only; supports `priority: "EMERGENCY"` flag).
* `PATCH /api/v1/admin/announcements/{id}` - Edit or archive announcement.

---

## 16. Lost & Found API

* `GET /api/v1/lost-found` - List active lost & found items with category and location filters.
* `POST /api/v1/lost-found` - Create a new lost or found listing (Student or Staff).
* `GET /api/v1/lost-found/{id}` - View item listing and photo.
* `POST /api/v1/lost-found/{id}/claim` - Initiate an item match or claim request.
* `POST /api/v1/admin/lost-found/{id}/moderate` - Admin moderation to approve, hide, or mark item as returned.

---

## 17. Campus Services API

* `GET /api/v1/campus-services` - Read-only public directory of active campus services (Health Center, Campus Police, IT Helpdesk, Shuttle Schedules) grouped by category.

---

## 18. Location Hierarchy APIs

Location traversal endpoints support cascading dropdowns in client submission forms:
* `GET /api/v1/locations/campuses` - List active campuses.
* `GET /api/v1/locations/campuses/{campusId}/buildings` - List buildings in campus.
* `GET /api/v1/locations/buildings/{buildingId}/floors` - List floors in building.
* `GET /api/v1/locations/floors/{floorId}/rooms` - List rooms/areas on floor.

---

## 19. Audit and Operational APIs (Admin Only)

* `GET /api/v1/admin/audit-logs`
  * **Query Params**: `?actorId=...&entityType=reports&entityId=...&from=2026-09-01&to=2026-09-10`
  * Returns immutable records of state shifts, assignments, role updates, and configuration modifications. Internal password hashes and secrets are never returned.

---

## 20. Rate Limiting and Abuse Prevention

Rate limiting is enforced at the API gateway layer per IP and authenticated User ID using standard HTTP headers:
* `X-RateLimit-Limit`: Maximum allowed requests in window.
* `X-RateLimit-Remaining`: Requests remaining.
* `X-RateLimit-Reset`: Unix timestamp when quota resets.

### Policy Limits by Endpoint Category
| Endpoint Category | Window | Limit per User | Limit per IP | Status on Exceeded |
| :--- | :--- | :--- | :--- | :--- |
| `POST /auth/login` | 15 minutes | - | 10 attempts | `429 Too Many Requests` |
| `POST /reports` | 1 hour | 20 reports | 50 requests | `429 Too Many Requests` |
| `POST /media/upload-url`| 1 hour | 50 uploads | 100 requests| `429 Too Many Requests` |
| `POST /sos` | 10 minutes | 3 triggers | 5 triggers | `429` (Logs alert to Security) |
| Standard Read Endpoints| 1 minute | 120 requests | 240 requests | `429 Too Many Requests` |

---

## 21. Security Requirements

1. **Transport**: HTTPS mandatory with HSTS (`max-age=31536000; includeSubDomains`).
2. **CORS**: Restricted strictly to authorized frontend origins (e.g., `https://app.oncampus.edu`). Wildcard origins (`*`) are prohibited.
3. **CSRF Protection**: SameSite cookies paired with anti-CSRF tokens for browser-based session mutations.
4. **Input Sanitization**: Strict JSON schema validation; HTML tags in descriptions are stripped/escaped to prevent Stored XSS.
5. **Correlation ID**: Every request is assigned a `X-Request-Id` header (UUIDv7) propagated through logging and error responses.
6. **Error Redaction**: Database errors, stack traces, and internal service topology are stripped from client-facing error payloads.

---

## 22. Complete API Endpoint Catalog

| Method | Path | Purpose | Allowed Roles | Idempotent |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/auth/register` | Student registration | Anonymous | No |
| `POST` | `/api/v1/auth/login` | User login | Anonymous | No |
| `POST` | `/api/v1/auth/logout` | User logout | Authenticated | Yes |
| `GET` | `/api/v1/auth/me` | Current user context | Authenticated | Yes |
| `GET` | `/api/v1/student/dashboard` | Student dashboard summary | `STUDENT` | Yes |
| `GET` | `/api/v1/student/profile` | Student profile | `STUDENT` | Yes |
| `PATCH`| `/api/v1/student/profile` | Update contact info | `STUDENT` | Yes |
| `GET` | `/api/v1/student/reports` | List student's own reports | `STUDENT` | Yes |
| `POST` | `/api/v1/reports` | Submit new report | `STUDENT` | Yes (Header) |
| `GET` | `/api/v1/reports/{id}` | Get report details | Owner, Assigned Staff, Admin | Yes |
| `GET` | `/api/v1/reports/{id}/timeline` | Status history & notes | Owner, Assigned Staff, Admin | Yes |
| `POST` | `/api/v1/reports/{id}/acknowledge` | Acknowledge report | `STAFF`, `ADMIN` | Yes |
| `POST` | `/api/v1/reports/{id}/assign` | Assign to Dept/Staff | `STAFF` (Scoped), `ADMIN` | Yes |
| `POST` | `/api/v1/reports/{id}/reassign` | Reassign report | `ADMIN`, `STAFF` (Scoped) | Yes |
| `POST` | `/api/v1/reports/{id}/start-progress`| Begin work on report | Assigned `STAFF`, `ADMIN` | Yes |
| `POST` | `/api/v1/reports/{id}/progress-notes`| Add progress note | `STAFF`, `ADMIN` | No |
| `POST` | `/api/v1/reports/{id}/resolve` | Resolve report | Assigned `STAFF`, `ADMIN` | Yes |
| `POST` | `/api/v1/reports/{id}/confirm-resolution` | Confirm resolution -> Closed | Report Owner (`STUDENT`) | Yes |
| `POST` | `/api/v1/reports/{id}/reject-resolution` | Reject resolution -> Reopen | Report Owner (`STUDENT`) | Yes |
| `POST` | `/api/v1/media/upload-url` | Get presigned upload URL | Authenticated | No |
| `GET` | `/api/v1/media/{id}/download-url`| Get signed media download URL| Authorized Report Viewers | Yes |
| `GET` | `/api/v1/staff/dashboard` | Staff dashboard summary | `STAFF`, `ADMIN` | Yes |
| `GET` | `/api/v1/staff/reports` | List assigned reports | `STAFF`, `ADMIN` | Yes |
| `GET` | `/api/v1/staff/departments/{id}/reports` | List department queue | `STAFF` (Scoped), `ADMIN` | Yes |
| `GET` | `/api/v1/admin/dashboard` | Admin operational dashboard | `ADMIN` | Yes |
| `GET` | `/api/v1/admin/reports` | Global report list & filter | `ADMIN` | Yes |
| `GET` | `/api/v1/admin/users` | List & filter users | `ADMIN` | Yes |
| `PATCH`| `/api/v1/admin/users/{id}/role`| Update user role / scopes | `ADMIN` | Yes |
| `GET` | `/api/v1/admin/config/categories` | List categories | `ADMIN` | Yes |
| `POST` | `/api/v1/admin/config/categories` | Create category | `ADMIN` | No |
| `PATCH`| `/api/v1/admin/config/categories/{id}` | Update category | `ADMIN` | Yes |
| `GET` | `/api/v1/admin/config/priorities` | List priorities | `ADMIN` | Yes |
| `GET` | `/api/v1/admin/config/departments` | List departments | `ADMIN` | Yes |
| `POST` | `/api/v1/admin/config/departments` | Create department | `ADMIN` | No |
| `GET` | `/api/v1/admin/config/institutional-settings` | Get system config | `ADMIN` | Yes |
| `PATCH`| `/api/v1/admin/config/institutional-settings` | Update system config | `ADMIN` | Yes |
| `GET` | `/api/v1/notifications` | List in-app notifications | Authenticated | Yes |
| `GET` | `/api/v1/notifications/unread-count`| Unread notification count | Authenticated | Yes |
| `PATCH`| `/api/v1/notifications/{id}/read` | Mark notification read | Recipient | Yes |
| `POST` | `/api/v1/notifications/mark-all-read` | Mark all read | Recipient | Yes |
| `POST` | `/api/v1/sos` | Trigger emergency alert | `STUDENT`, `STAFF` | Yes (Header) |
| `GET` | `/api/v1/sos/{id}/status` | Check SOS status | Initiator, Responders | Yes |
| `POST` | `/api/v1/admin/sos/{id}/acknowledge` | Acknowledge SOS | `ADMIN`, Security | Yes |
| `POST` | `/api/v1/admin/sos/{id}/resolve` | Resolve SOS event | `ADMIN`, Security | Yes |
| `GET` | `/api/v1/announcements` | List announcements | Authenticated | Yes |
| `POST` | `/api/v1/admin/announcements` | Create announcement | `ADMIN` | No |
| `GET` | `/api/v1/lost-found` | List lost & found items | Authenticated | Yes |
| `POST` | `/api/v1/lost-found` | Create lost/found post | Authenticated | No |
| `POST` | `/api/v1/lost-found/{id}/claim`| Claim lost/found item | Authenticated | Yes |
| `GET` | `/api/v1/campus-services` | Directory of services | Authenticated | Yes |
| `GET` | `/api/v1/locations/campuses` | List campuses | Authenticated | Yes |
| `GET` | `/api/v1/locations/campuses/{id}/buildings` | List buildings | Authenticated | Yes |
| `GET` | `/api/v1/locations/buildings/{id}/floors` | List floors | Authenticated | Yes |
| `GET` | `/api/v1/locations/floors/{id}/rooms` | List rooms/areas | Authenticated | Yes |
| `GET` | `/api/v1/admin/analytics/overview` | Operational analytics | `ADMIN` | Yes |
| `GET` | `/api/v1/admin/audit-logs` | Query audit logs | `ADMIN` | Yes |

---

## 23. Request & Response Schemas (Representative Examples)

### 23.1 Create Report (`POST /api/v1/reports`)

**Request Body**:
```json
{
  "categoryId": "018d3b2f-7c1a-7b3c-9a4f-8e2b9c7d1e01",
  "priorityId": "018d3b2f-7c1a-7b3c-9a4f-8e2b9c7d1e02",
  "roomAreaId": "018d3b2f-7c1a-7b3c-9a4f-8e2b9c7d1e03",
  "title": "Broken AC Unit leaking water",
  "description": "The AC in room 302 is blowing warm air and dripping onto the desks.",
  "mediaIds": [
    "018d3b2f-7c1a-7b3c-9a4f-8e2b9c7d1e04"
  ],
  "gps": {
    "latitude": 12.971598,
    "longitude": 77.594562
  }
}
```

**Response (`201 Created`)**:
```json
{
  "data": {
    "id": "018d3b2f-7c1a-7b3c-9a4f-8e2b9c7d1e05",
    "type": "report",
    "attributes": {
      "trackingNumber": "REP-2026-00089",
      "title": "Broken AC Unit leaking water",
      "description": "The AC in room 302 is blowing warm air and dripping onto the desks.",
      "status": "SUBMITTED",
      "category": { "id": "018d3b...", "name": "Electrical" },
      "priority": { "id": "018d3b...", "code": "HIGH" },
      "location": {
        "roomAreaId": "018d3b...",
        "formattedAddress": "Main Campus > Science Block A > Floor 3 > Lab 302"
      },
      "media": [
        { "id": "018d3b...", "mimeType": "image/jpeg", "uploadStatus": "VERIFIED" }
      ],
      "version": 1,
      "createdAt": "2026-09-10T11:45:00.000Z",
      "updatedAt": "2026-09-10T11:45:00.000Z"
    }
  }
}
```

---

### 23.2 Assign Report (`POST /api/v1/reports/{id}/assign`)

**Request Body**:
```json
{
  "version": 1,
  "departmentId": "018d3b2f-7c1a-7b3c-9a4f-8e2b9c7d1e10",
  "assignedStaffId": "018d3b2f-7c1a-7b3c-9a4f-8e2b9c7d1e11",
  "reason": "Routing electrical and cooling failure to Facilities Team"
}
```

**Response (`200 OK`)**:
```json
{
  "data": {
    "id": "018d3b2f-7c1a-7b3c-9a4f-8e2b9c7d1e05",
    "type": "report",
    "attributes": {
      "trackingNumber": "REP-2026-00089",
      "status": "ASSIGNED",
      "departmentId": "018d3b2f-7c1a-7b3c-9a4f-8e2b9c7d1e10",
      "assignedStaffId": "018d3b2f-7c1a-7b3c-9a4f-8e2b9c7d1e11",
      "assignedAt": "2026-09-10T12:00:00.000Z",
      "version": 2,
      "updatedAt": "2026-09-10T12:00:00.000Z"
    }
  }
}
```

---

### 23.3 Resolve Report (`POST /api/v1/reports/{id}/resolve`)

**Request Body**:
```json
{
  "version": 2,
  "resolutionNotes": "Replaced the compressor capacitor and cleared condensation drain line.",
  "mediaIds": [
    "018d3b2f-7c1a-7b3c-9a4f-8e2b9c7d1e20"
  ]
}
```

**Response (`200 OK`)**:
```json
{
  "data": {
    "id": "018d3b2f-7c1a-7b3c-9a4f-8e2b9c7d1e05",
    "type": "report",
    "attributes": {
      "trackingNumber": "REP-2026-00089",
      "status": "RESOLVED",
      "resolvedAt": "2026-09-10T14:30:00.000Z",
      "autoCloseExpiresAt": "2026-09-17T14:30:00.000Z",
      "version": 3,
      "updatedAt": "2026-09-10T14:30:00.000Z"
    }
  }
}
```

---

## 24. HTTP Status Code Matrix

| Status Code | Meaning | Used For |
| :--- | :--- | :--- |
| **`200 OK`** | Request succeeded | Standard reads, successful updates, queries. |
| **`201 Created`** | Resource created | Successful report submission, entity creation. |
| **`202 Accepted`**| Asynchronous job started | Emergency SOS trigger acknowledgement. |
| **`204 No Content`**| Succeeded without body | Logout, item deletion. |
| **`400 Bad Request`**| Invalid input syntax | Malformed JSON, invalid query parameters. |
| **`401 Unauthorized`**| Unauthenticated | Missing or expired auth session/token. |
| **`403 Forbidden`** | Unauthorized access | Student accessing staff routes, unassigned staff. |
| **`404 Not Found`** | Resource missing | Unknown report ID (also used to protect IDOR). |
| **`409 Conflict`** | State / Version conflict | Optimistic locking failure, invalid state transition. |
| **`422 Unprocessable`**| Validation error | Missing required fields, invalid file type/size. |
| **`429 Too Many Requests`**| Rate limit exceeded | Login brute-force prevention, API throttling. |
| **`500 Server Error`**| Internal failure | Unhandled server exceptions (redacted in response). |
| **`503 Unavailable`** | Service maintenance | Database or queue unavailability. |

---

## 25. API Versioning and Compatibility

1. **Path Prefix**: All routes are bound to `/api/v1`.
2. **Backward Compatibility Guarantee**:
   * Additive changes (new optional request fields, new response fields) are non-breaking and will not increment the major version.
   * Removing fields, changing field types, or altering state-machine transitions requires a new major path (`/api/v2`).
3. **Deprecation Policy**: Endpoints marked for deprecation will return a `Deprecation: @timestamp` and `Sunset: @timestamp` HTTP header at least 90 days prior to retirement.

---

## 26. External Integrations and Webhooks

* **MVP Scope**: No external incoming public webhooks are required for MVP operation.
* **Internal Event Propagation**: All domain events (e.g., `REPORT_STATUS_CHANGED`, `EMERGENCY_TRIGGERED`) are dispatched via PostgreSQL Transactional Outbox to Redis/BullMQ workers internally.
* **Future External Webhooks**: External campus security dispatch endpoints will be consumed outbound by background workers, strictly decoupled from the synchronous client API.

---

## 27. Implementation Readiness Checklist

- [x] **Authentication & Session Lifecycle**: Defined `/auth/register`, `/auth/login`, `/auth/logout`, `/auth/me` with SSO abstraction.
- [x] **Authorization Matrix**: Defined RBAC and scoped department permissions for Student, Staff, and Admin tiers.
- [x] **Report Lifecycle & State Machine**: Fully specified state transitions (`SUBMITTED` -> `CLOSED`), actor permissions, and auto-close timestamp mechanics.
- [x] **Secure Media Workflow**: S3 Presigned upload URL generation and private signed download URL lifecycle mapped.
- [x] **Emergency SOS Isolation**: Separate high-priority `POST /api/v1/sos` workflow with immediate 202 acknowledgement.
- [x] **Admin Configuration**: Endpoints for dynamic management of categories, priorities, departments, locations, and institutional settings.
- [x] **Notifications**: In-app listing, unread count polling, and mark-read mechanics.
- [x] **Concurrency & Idempotency**: Optimistic locking (`version`), `If-Match`, and `Idempotency-Key` headers specified.
- [x] **Rate Limiting & Security**: Rate limit thresholds, CORS, CSRF, X-Request-Id, and error redaction rules detailed.
- [x] **Schema Consistency**: Verified complete alignment with `requirements.md`, `architecture.md`, and `database-design.md`.
