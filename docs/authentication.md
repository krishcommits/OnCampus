# OnCampus Authentication & Authorization Architecture (Phase 2)

## 1. Overview & System Responsibilities

The OnCampus platform strictly decouples **Authentication** (Identity Verification) from **Authorization** (Access Control and Permissions).

```
┌────────────────────────────────────────────────────────┐
│             AUTHENTICATION: Supabase Auth              │
├────────────────────────────────────────────────────────┤
│ • Secure password hashing (Argon2id / bcrypt)          │
│ • User credential authentication                       │
│ • Email verification & password reset flows            │
│ • Session issuance & cryptographic JWT signing         │
│ • Institutional SSO / SAML 2.0 / OIDC federation       │
└────────────────────────────────────────────────────────┘
                           │
                           │ Maps via provider_subject_id (UUID)
                           ▼
┌────────────────────────────────────────────────────────┐
│           AUTHORIZATION: OnCampus PostgreSQL           │
├────────────────────────────────────────────────────────┤
│ • Role Tiers (STUDENT, STAFF, ADMIN) in users table    │
│ • Identity Mapping in auth_identities table            │
│ • Department Membership & Scoped Staff Permissions     │
│ • Insecure Direct Object Reference (IDOR) Protection   │
│ • Append-Only Audit Logging in audit_logs              │
└────────────────────────────────────────────────────────┘
```

---

## 2. The `IdentityProvider` Abstraction Layer

To ensure the application remains independent of third-party SDKs and vendor-specific APIs, all authentication actions pass through the `IdentityProvider` interface:

```typescript
// packages/backend/src/auth/types.ts
export interface IdentityProvider {
  readonly providerName: string;
  register(credentials: { email: string; password: string }): Promise<AuthUserIdentity>;
  authenticate(credentials: { email: string; password: string }): Promise<AuthSessionResult>;
  verifySession(token: string): Promise<AuthUserIdentity>;
  revokeSession(token: string): Promise<void>;
  requestPasswordReset(email: string): Promise<void>;
  resetPassword(params: { token: string; newPassword: string }): Promise<void>;
  verifyEmail(token: string): Promise<void>;
}
```

### Implementations:
1. **`SupabaseIdentityProvider`** (`packages/backend/src/auth/supabase-provider.ts`):
   - Production and staging provider connecting to Supabase Auth (GoTrue).
   - Validates sessions, executes credential flows, and provisions identities.
2. **`MockIdentityProvider`** (`packages/backend/src/auth/mock-provider.ts`):
   - Offline in-memory test provider for deterministic, zero-network unit and integration testing.

---

## 3. User & Identity Mapping

The database mapping ties the external identity provider subject ID to the internal OnCampus user:

```mermaid
erDiagram
    users ||--o{ auth_identities : "maps to external provider"
    users ||--o| student_profiles : "has"
    users ||--o| staff_profiles : "has"
    users ||--o{ staff_department_scopes : "holds"
    
    users {
        uuid id PK "UUIDv7"
        varchar role "STUDENT | STAFF | ADMIN"
        varchar email "Unique verified email"
        varchar full_name
        boolean is_active
    }

    auth_identities {
        uuid id PK "UUIDv7"
        uuid user_id FK "References users.id"
        varchar provider_name "supabase | mock | oidc"
        varchar provider_subject_id "External subject ID"
        boolean is_active
    }
```

### Invariants:
- **No Passwords in OnCampus PostgreSQL**: Password hashes reside exclusively in the identity provider.
- **No Duplicate Identities**: `auth_identities` enforces unique mapping `(provider_name, provider_subject_id)`.
- **Self-Promotion Prevention**: Public registration (`POST /api/v1/auth/register`) strictly sets `role = 'STUDENT'`. STAFF and ADMIN roles must be assigned via administrative channels.

---

## 4. Authorization Model

### Role Tiers:
- **`STUDENT`**: Restricted to own submitted reports, profile, notifications, and emergency alerts.
- **`STAFF`**: Operational management for assigned tickets and authorized departments.
- **`ADMIN`**: Global operational authority across all departments, taxonomy, users, and audit logs.

### Scoped Departmental Permissions (`staff_department_scopes` & `department_memberships`):
A staff member can belong to one or more departments (`department_memberships`) with explicit operational permissions (`staff_department_scopes`):
- `can_assign_reports`: Authorized to assign reports within the department.
- `can_view_department_analytics`: Authorized to view department metrics.
- `can_manage_department_staff`: Authorized to manage technicians within the department.

### Middleware Enforcers (`packages/backend/src/auth/middleware.ts`):
- **`authMiddleware.authenticate` / `authMiddleware.requireAuthenticatedUser`**: Extracts Bearer token or HttpOnly session cookie (`oncampus_access_token`), verifies session via `IdentityProvider`, resolves complete user context from database (role, profiles, memberships, scopes), and attaches `request.user`. (Returns HTTP 401 if invalid).
- **`authMiddleware.requireRole(...roles)` / `authMiddleware.requireAnyRole(...roles)`**: Asserts `request.user.role` matches one of the specified allowed roles. (Returns HTTP 403 if unauthorized).
- **`authMiddleware.requireDepartmentScope(scopeKey, getDepartmentId?)`**: Asserts `request.user` holds the specific permission flag for the target department (via route param `deptId`/`departmentId` or custom getter). ADMIN users possess global bypass across all departments. (Returns HTTP 403 if unauthorized).
- **`authMiddleware.requireOwnershipOrRole(getOwnerId, ...allowedRoles)`**: Insecure Direct Object Reference (IDOR) guard asserting that the authenticated user owns the resource (`request.user.id === ownerId`) or belongs to an allowed override role (e.g. `ADMIN`). (Returns HTTP 403 if unauthorized).

---

## 5. Authentication & Current-User API Endpoints

### Authentication Endpoints (`/api/v1/auth`)

| Method | Endpoint | Description | Access |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/auth/register` | Register new student account with institutional email | Public |
| `POST` | `/api/v1/auth/login` | Authenticate credentials and establish session | Public |
| `POST` | `/api/v1/auth/logout` | Invalidate active session and clear session cookie | Authenticated |
| `GET` | `/api/v1/auth/me` | Retrieve authenticated user profile and active scopes | Authenticated |
| `POST` | `/api/v1/auth/forgot-password` | Request password reset email instructions | Public |
| `POST` | `/api/v1/auth/reset-password` | Complete password reset using token | Public |
| `POST` | `/api/v1/auth/verify-email` | Confirm email address with token | Public |

### Current-User & Profile Endpoints (`/api/v1`)

| Method | Endpoint | Description | Access |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/student/profile` | Retrieve student profile details | STUDENT, ADMIN |
| `PATCH` | `/api/v1/student/profile` | Update student editable fields (`phoneNumber`, `academicDepartment`) | STUDENT |
| `GET` | `/api/v1/staff/profile` | Retrieve staff profile, department memberships, and scopes | STAFF, ADMIN |
| `PATCH` | `/api/v1/staff/profile` | Update staff editable fields (`officeLocation`, `title`) | STAFF |
| `PATCH` | `/api/v1/admin/users/:id/role` | Update user role and assign departmental scopes atomically with audit log | ADMIN |

### Privilege Escalation Protections:
- **Strict Zod Schemas**: Profile update schemas (`UpdateStudentProfileSchema`, `UpdateStaffProfileSchema`) use `.strict()` mode to reject forbidden fields (e.g. `role`, `studentIdNumber`, `employeeIdNumber`, `departmentScopes`) with HTTP 400 Validation Error.
- **Atomic Role Transitions**: Administrative role promotion/demotion updates `users.role`, creates `staff_profiles` if required, updates `department_memberships` and `staff_department_scopes`, and inserts an append-only `audit_logs` record inside a single database transaction.

---

## 6. Environment Configuration

### Backend (`packages/backend/.env`):
```ini
# Server
NODE_ENV=development
PORT=4000
HOST=0.0.0.0
LOG_LEVEL=info
CORS_ORIGIN=http://localhost:3000

# Database
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/oncampus_dev

# Authentication (Supabase Auth)
AUTH_PROVIDER_TYPE=supabase
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=your-supabase-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-role-key
ALLOWED_CAMPUS_EMAIL_DOMAINS=campus.edu,student.campus.edu,staff.campus.edu
```

### Frontend (`packages/frontend/.env.local`):
```ini
NEXT_PUBLIC_API_URL=http://localhost:4000
NEXT_PUBLIC_APP_NAME=OnCampus
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
```

> **Security Note**: Never expose `SUPABASE_SERVICE_ROLE_KEY` in frontend configuration files.

---

## 7. Local Development & Offline Testing Setup

1. **Zero-Cloud Testing**:
   - For offline test execution, `AUTH_PROVIDER_TYPE=mock` or `NODE_ENV=test` automatically uses the `MockIdentityProvider`, running the full test suite in milliseconds without external internet access or credentials.
2. **Local Supabase CLI Development**:
   - Install Supabase CLI: `npm install -g supabase`
   - Start local Supabase stack: `npx supabase start`
   - Use the locally emitted `API URL` and `anon key` in `.env`.

---

## 8. Institutional SSO Roadmap (OIDC / SAML 2.0)

When integrating university identity providers (e.g., Azure AD, Okta, Shibboleth):
1. Configure SAML 2.0 / OIDC connection in Supabase Auth Dashboard.
2. The user authenticates against the university Single Sign-On portal.
3. Upon return, the backend reads `provider_subject_id` and checks `auth_identities`.
4. Role assignment and departmental authority continue to be managed entirely in OnCampus PostgreSQL without requiring schema migrations or code rewrites.

---

## 9. Browser HttpOnly Cookie Architecture & Token Hardening

To prevent Cross-Site Scripting (XSS) token exfiltration, OnCampus strictly adheres to a hardened browser session model:

1. **HttpOnly Cookie Authentication for Web Clients**:
   - Web browsers authenticate via an `HttpOnly`, `SameSite=Lax`, `Path=/` (and `Secure` in production) cookie named `oncampus_access_token`.
   - The cookie is automatically set on successful login and student registration, and cleared with `Max-Age=0` upon logout.
   - All frontend browser requests use `credentials: 'include'` to send the cookie automatically to the backend Fastify server.

2. **Zero Client-Side Token Storage**:
   - Raw authentication tokens (JWTs) are **never** stored in browser-accessible persistent storage (`localStorage`, `sessionStorage`, `IndexedDB`).
   - React state (`AuthContext`) maintains only the resolved `user` profile and UI state (`isLoading`, `error`) without retaining raw JWT access tokens.
   - Session hydration occurs by invoking `GET /api/v1/auth/me` with `credentials: 'include'`.

3. **Server-Side Authorization & Session Resolution**:
   - All permission checks and role evaluations (`STUDENT`, `STAFF`, `ADMIN`, and departmental scopes) remain strictly server-side in Fastify middleware and PostgreSQL.
   - For legitimate programmatic/API clients and mobile integrations, standard `Authorization: Bearer <token>` headers remain supported.

4. **Supabase JWT Verification & Configuration Note**:
   - Session verification uses Supabase Auth's authoritative server verification (`SupabaseClient.auth.getUser(token)`), which cryptographically checks the token's digital signature, expiration (`exp`), issuer (`iss`), and audience (`aud`).
   - `SUPABASE_JWT_SECRET` is retained in the backend environment schema as an optional parameter for offline JWT verification fallback; it is not required by the primary production verification path and is never exposed to the frontend.

