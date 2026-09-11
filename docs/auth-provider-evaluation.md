# OnCampus Authentication & Authorization Provider Evaluation (Phase 2)

**Document Status**: AUTH PROVIDER EVALUATION — READY FOR REVIEW  
**Phase**: Phase 2 Pre-Implementation  
**Authoritative Context**: [docs/requirements.md](file:///d:/A%20S%20Krishnajith/Web%20development/New%20folder/Maom%20Project/OnCampus/docs/requirements.md), [docs/architecture.md](file:///d:/A%20S%20Krishnajith/Web%20development/New%20folder/Maom%20Project/OnCampus/docs/architecture.md), [docs/database-design.md](file:///d:/A%20S%20Krishnajith/Web%20development/New%20folder/Maom%20Project/OnCampus/docs/database-design.md), [docs/api-contract.md](file:///d:/A%20S%20Krishnajith/Web%20development/New%20folder/Maom%20Project/OnCampus/docs/api-contract.md), [docs/implementation-roadmap.md](file:///d:/A%20S%20Krishnajith/Web%20development/New%20folder/Maom%20Project/OnCampus/docs/implementation-roadmap.md), and `.agents/rules/`.

---

## 1. Executive Summary & Architectural Invariants

The OnCampus platform requires a mature, production-grade authentication mechanism for **Phase 2 (Authentication & Authorization)** that fulfills initial MVP requirements (email/password, secure password hashing, email verification, password reset, session lifecycle, MFA readiness) while maintaining a strict, non-negotiable separation between **Authentication** (Identity Verification) and **Authorization** (Access Control and Permissions).

### Core Architectural Invariants:
1. **Separation of Concerns**:
   - **Identity Provider (IdP)**: Authenticates the user, manages credential hashing, verifies email domains, handles password resets, and issues cryptographically signed session tokens (JWTs / session tokens).
   - **OnCampus Platform (Backend & Database)**: Authorizes every request, maps provider subject IDs to internal user records, and enforces domain authorization (`STUDENT`, `STAFF`, `ADMIN`), scoped departmental permissions (`staff_department_scopes`), and resource ownership (preventing Insecure Direct Object References — IDOR).
2. **Decoupled Identity Abstraction**:
   - Application services never interact directly with provider-specific SDK internals.
   - All authentication operations pass through an internal `IdentityProvider` TypeScript interface in `packages/backend/src/auth/identity-provider.ts`.
3. **Database Authority**:
   - The OnCampus PostgreSQL database (`users`, `auth_identities`, `student_profiles`, `staff_profiles`, `departments`, `department_memberships`, `staff_department_scopes`) remains the single source of truth for all business attributes, user roles, student IDs, and department authority.
   - No custom refresh token storage or custom session tables are introduced in PostgreSQL; provider-managed sessions and asymmetric JWKS token validation are leveraged.
4. **Institutional SSO Roadmap**:
   - Must provide a transparent, future-proof bridge to university Single Sign-On (SAML 2.0 / OIDC) without requiring database migrations or backend business logic rewrites.

---

## 2. Evaluation Matrix

We evaluated four serious candidate identity platforms against 16 critical architectural and operational criteria:

1. **Supabase Auth (GoTrue)** — *Open-source managed auth service & JWKS ecosystem*
2. **SuperTokens** — *Developer-first, modular open-source & managed auth engine*
3. **Auth0 by Okta** — *Enterprise Customer Identity & Access Management (CIAM)*
4. **Clerk** — *React/Next.js component-centric hosted identity platform*

| Evaluation Criteria | Option 1: Supabase Auth | Option 2: SuperTokens | Option 3: Auth0 by Okta | Option 4: Clerk |
| :--- | :--- | :--- | :--- | :--- |
| **1. MVP Suitability** | **Excellent** | **Excellent** | **Good** (Heavyweight) | **Good** (UI-coupled) |
| **2. Email / Password Support** | Native (Argon2id/bcrypt) | Native (Argon2/bcrypt) | Native (bcrypt) | Native (bcrypt) |
| **3. Email Verification** | Built-in email templates & tokens | Built-in flow & email service | Built-in customizable flows | Built-in email code/links |
| **4. Password Recovery** | Built-in secure reset tokens | Built-in secure reset tokens | Built-in password reset | Built-in password reset |
| **5. Session Management** | Short-lived JWT + Refresh token | Rotating refresh + Access tokens | OIDC session + Refresh tokens | Short-lived JWT + session cookie |
| **6. MFA Capability** | Built-in TOTP / WebAuthn | Built-in TOTP & SMS recipes | Advanced MFA (TOTP/SMS/Push) | Built-in TOTP / SMS |
| **7. OIDC Support** | Native standard OIDC | Native OIDC / Social logins | Industry benchmark OIDC | Native OIDC / Social logins |
| **8. SAML / Enterprise SSO** | Native SAML 2.0 / SSO support | Supported via SAML Jackson plugin | Enterprise SAML standard | Supported (Enterprise tier only) |
| **9. Next.js Compatibility** | Outstanding (`@supabase/ssr`) | Excellent (`supertokens-web-js`) | Very good (`@auth0/nextjs-auth0`)| Outstanding (`@clerk/nextjs`) |
| **10. Fastify / Node Compatibility**| Outstanding (JWKS / REST API) | First-class (`supertokens-node`)| Outstanding (`jwks-rsa`/REST) | Good (`@clerk/backend`) |
| **11. Developer Experience** | Clean, minimalist, modular SDK | Excellent, highly customizable | Complex console / high learning curve | Excellent prebuilt widgets |
| **12. Production Maturity** | Battle-tested at global scale | Proven in high-scale production | Industry gold standard | Proven at high scale |
| **13. Vendor Lock-In Risk** | **Zero** (100% open source) | **Zero** (100% open source) | **High** (Proprietary cloud) | **High** (Proprietary cloud & UI) |
| **14. Pricing & MAU Tier** | **50,000 MAU Free** | **5,000 MAU Free** (or Self-host)| **7,000 MAU Free** (Steep scale)| **10,000 MAU Free** (Expensive SSO)|
| **15. Campus/Dev Friendliness** | **Outstanding** (Local Docker CLI) | **Outstanding** (Local Docker) | Moderate (Cloud sandbox only) | Moderate (Cloud sandbox only) |
| **16. Migration / Exit Path** | Trivial (export standard hashes) | Trivial (full DB export) | Difficult (proprietary exports) | Difficult (proprietary exports) |

---

## 3. Detailed Provider Profiles

### Option 1: Supabase Auth (GoTrue) — *Recommended*

* **Overview**: An open-source, RFC-compliant authentication server (GoTrue) available as a fully managed cloud service or as a local containerized service via Docker.
* **MVP Suitability**: Outstanding. Provides instant support for email/password sign-up, email verification with campus domain filters, secure password reset, and cryptographic JWT issuance without maintaining custom cryptography code.
* **Architecture Alignment**:
  * Emits standard asymmetric JWTs signed with RS256/ES256. Fastify validates tokens locally in microseconds using standard JSON Web Key Sets (JWKS) without making outbound HTTP calls per request.
  * Next.js frontend uses standard secure cookies via `@supabase/ssr` or custom API proxy routes.
* **Separation of Authorization**: Perfect fit. Supabase Auth stores only the identity credential (email, password hash, provider UUID). The OnCampus Fastify backend reads the authenticated subject ID (`sub`), maps it to `auth_identities.provider_subject_id`, joins `users`, and evaluates `users.role` and `staff_department_scopes` strictly within OnCampus PostgreSQL.
* **Enterprise SSO / Institutional Roadmap**: Native support for SAML 2.0 and OIDC single sign-on. Allows future binding of university identity providers (e.g., Shibboleth, Azure AD, Okta) into `auth_identities` with zero schema modifications.
* **Vendor Lock-In & Portability**: Zero lock-in. The underlying authentication engine is 100% open source. Password hashes and user records can be exported or migrated at any time.
* **Pricing & Limits**: Generous free tier with **50,000 Monthly Active Users (MAU)**, unlimited logins, and built-in SMTP integrations.
* **Disadvantages**:
  * Direct client access to PostgreSQL (Supabase postgREST/RLS) must be explicitly bypassed, as OnCampus routes all traffic through its own dedicated Fastify API layer. (This is a non-issue since we use Supabase purely as an Auth IdP).

---

### Option 2: SuperTokens — *Second-Best Alternative*

* **Overview**: An open-source, developer-first authentication solution designed specifically for decoupled full-stack architectures (React/Next.js frontend + Node.js/Fastify backend).
* **MVP Suitability**: Excellent. Provides pre-built backend recipes for EmailPassword, Session, EmailVerification, and PasswordReset.
* **Architecture Alignment**:
  * Provides official Fastify middleware plugin (`supertokens-node`) and client libraries (`supertokens-web-js`).
  * Implements bulletproof session security using rotating refresh tokens, cryptographically signed access tokens, and anti-CSRF protections.
* **Separation of Authorization**: Clean. SuperTokens explicitly recommends keeping business user data and authorization roles in the application database, matching our architecture exactly.
* **Enterprise SSO / Institutional Roadmap**: Supports enterprise SSO via social OIDC and SAML (integrating with BoxyHQ / SAML Jackson).
* **Vendor Lock-In & Portability**: Zero lock-in. Core is open source under Apache 2.0. Can run self-hosted via Docker or via SuperTokens Managed Cloud.
* **Pricing & Limits**: Free managed tier provides 5,000 MAU. Self-hosted core is 100% free with unlimited users.
* **Disadvantages**:
  * Slightly smaller community ecosystem than Supabase/Auth0.
  * Managed cloud free tier is limited to 5,000 MAU (compared to Supabase's 50,000 MAU).

---

### Option 3: Auth0 by Okta — *Enterprise CIAM Reference*

* **Overview**: The enterprise industry standard for Customer Identity and Access Management (CIAM).
* **MVP Suitability**: Good, but disproportionately complex and heavyweight for an early-stage campus MVP.
* **Architecture Alignment**: Standard OAuth2/OIDC authorization code flows with PKCE and JWKS token verification in Fastify (`@fastify/jwt` + `jwks-rsa`).
* **Enterprise SSO**: Unmatched institutional SSO support with deep connectors for SAML 2.0, WS-Federation, LDAP, Active Directory, and Shibboleth.
* **Disadvantages**:
  * **Aggressive Pricing & Gating**: Free tier is capped at 7,000 MAU. Enterprise SAML/SSO connections are gated behind high-cost enterprise subscription tiers ($1,000s/month), making it financially impractical for university campus deployments.
  * **Development Friction**: Local offline development requires cloud sandbox connectivity or mocking proxies; no official offline Docker container.
  * **Vendor Lock-In**: Proprietary cloud architecture makes migrating user credential hashes cumbersome.

---

### Option 4: Clerk — *UI-Centric Component Platform*

* **Overview**: A hosted identity platform built around prebuilt React components and Next.js integrations.
* **MVP Suitability**: Good for standard SaaS apps, but awkward for decoupled REST architectures where Fastify is the authoritative backend.
* **Architecture Alignment**: Heavily coupled to React frontend hooks (`<ClerkProvider />`, `<SignIn />`, `<UserButton />`). Fastify backend verification requires `@clerk/backend` network verification or JWKS parsing.
* **Disadvantages**:
  * **Tight Frontend Coupling**: Strongly steers development toward proprietary React UI components, hindering custom campus-branded UI design and PWA customization.
  * **Enterprise SSO Cost**: SAML 2.0 / Enterprise SSO is locked behind the Enterprise plan with custom contract pricing.
  * **Proprietary Lock-in**: Difficult to run locally offline without continuous internet access to Clerk cloud servers.

---

## 4. Final Recommendation & Selection Rationale

### Primary Recommendation: **Supabase Auth (GoTrue)**
### Second-Best Alternative: **SuperTokens**

### Why Supabase Auth Fits OnCampus:
1. **Zero Architectural Compromise**: Supabase Auth functions purely as an external identity provider behind our Fastify `IdentityProvider` interface. It does not dictate database schema, table naming, or frontend components.
2. **Standard JWKS / Stateless Token Verification**: Fastify validates bearer tokens locally in memory using standard RS256/ES256 public keys (JWKS). This achieves sub-millisecond API authentication latency with zero database overhead on every HTTP request.
3. **Robust Separation of Authorization**: Authentication is verified by the provider; authorization is resolved against our PostgreSQL database (`users.role`, `staff_department_scopes`, `reports.reporter_id`).
4. **Development & Testing Simplicity**: Can run entirely locally in Docker during offline development or testing, or connect to the managed cloud service in staging and production.
5. **Clear Campus Scale Economics**: 50,000 MAU free tier comfortably accommodates entire university campuses during MVP and pilot phases with zero cost.
6. **Future-Proof Enterprise SSO**: Out-of-the-box support for institutional OIDC and SAML 2.0 means campus IT single sign-on can be enabled later without database changes or backend rewrites.

---

## 5. Architectural Integration: The `IdentityProvider` Abstraction

To ensure complete decoupling, the backend interacts exclusively with an abstraction layer:

```mermaid
flowchart TD
    Client[Next.js Client / Mobile PWA] -->|1. POST /api/v1/auth/login| API[Fastify Backend API]
    API -->|2. Delegate Credential Validation| IdPInterface["IdentityProvider Interface (packages/backend/src/auth/identity-provider.ts)"]
    IdPInterface -->|3. Authenticate| SupabaseAuth["Supabase Auth / GoTrue Provider"]
    SupabaseAuth -->|4. Return Auth Subject ID & JWT| IdPInterface
    IdPInterface -->|5. Return Normalized Identity| API
    API -->|6. Query Role & Scopes via sub| DB[(OnCampus PostgreSQL: users & scopes)]
    API -->|7. Return Session Envelope| Client
```

### TypeScript Interface Specification:
```typescript
export interface AuthUserIdentity {
  providerSubjectId: string;
  email: string;
  isEmailVerified: boolean;
}

export interface AuthSession {
  accessToken: string;
  refreshToken?: string;
  expiresInSeconds: number;
  providerSubjectId: string;
}

export interface IdentityProvider {
  register(credentials: { email: string; password: string }): Promise<AuthUserIdentity>;
  authenticate(credentials: { email: string; password: string }): Promise<AuthSession>;
  verifySession(token: string): Promise<AuthUserIdentity>;
  revokeSession(token: string): Promise<void>;
  requestPasswordReset(email: string): Promise<void>;
  resetPassword(params: { resetToken: string; newPassword: string }): Promise<void>;
  verifyEmail(verificationToken: string): Promise<void>;
}
```

---

## 6. Data Boundary: PostgreSQL vs Identity Provider

The division of data ensures zero sensitive credential exposure while maintaining 100% database authority for campus operations:

```
┌────────────────────────────────────────────────────────┐
│               IDENTITY PROVIDER (Cloud / IdP)          │
├────────────────────────────────────────────────────────┤
│ • Password hashes (Argon2id/bcrypt)                    │
│ • Email verification tokens                            │
│ • Password reset tokens                                │
│ • Multi-factor authentication secrets (TOTP)           │
│ • OAuth / SAML token exchanges                         │
└────────────────────────────────────────────────────────┘
                           │
                           │ Maps via provider_subject_id (UUID)
                           ▼
┌────────────────────────────────────────────────────────┐
│             ONCAMPUS DATABASE (PostgreSQL)             │
├────────────────────────────────────────────────────────┤
│ • users (id, role: STUDENT|STAFF|ADMIN, email, name)   │
│ • auth_identities (provider_name, provider_subject_id) │
│ • student_profiles (student_id_number, dept, year)     │
│ • staff_profiles (employee_id_number, title)           │
│ • departments & department_memberships                 │
│ • staff_department_scopes (can_assign, can_analytics)  │
│ • reports, emergency_events, audit_logs                │
└────────────────────────────────────────────────────────┘
```

* **Zero Plaintext Passwords**: No passwords or raw hashes stored in application memory or non-auth database tables.
* **No Client Role Tampering**: Client tokens contain only the provider subject ID. Roles (`STUDENT`, `STAFF`, `ADMIN`) and permissions are loaded and verified server-side from PostgreSQL on every authorized request.

---

## 7. Phase 2 Implementation Boundaries

When approved, Phase 2 will execute strictly within these defined boundaries:

1. **Authentication Provider Adapter**:
   - Implement `SupabaseIdentityProvider` implementing `IdentityProvider`.
   - Configure local and staging/production environment variables (`AUTH_PROVIDER_URL`, `AUTH_PROVIDER_ANON_KEY`, `AUTH_PROVIDER_SERVICE_ROLE_KEY`, `AUTH_JWT_SECRET` / `AUTH_JWKS_URL`).
2. **Authentication REST Endpoints (`/api/v1/auth`)**:
   - `POST /api/v1/auth/register`: Validate campus email domain (e.g., `@campus.edu`), create identity in IdP, insert `users`, `auth_identities`, and `student_profiles` atomically.
   - `POST /api/v1/auth/login`: Validate credentials via IdP, look up user role, return session envelope.
   - `POST /api/v1/auth/logout`: Revoke session via IdP.
   - `GET /api/v1/auth/me`: Resolve authenticated user, active profile, and departmental scopes.
   - `POST /api/v1/auth/forgot-password` & `POST /api/v1/auth/reset-password`: Initiate and complete password reset.
3. **Authorization & Security Middleware**:
   - Fastify authentication pre-handler (`authenticateRequest`) validating bearer JWT via JWKS.
   - Role-guard decorator (`requireRole('STUDENT' | 'STAFF' | 'ADMIN')`).
   - Scoped departmental permission helper (`requireDepartmentScope(permission)`).
   - Resource ownership validator (`verifyReportOwnership`).
4. **Automated Testing Suite**:
   - Unit tests for `IdentityProvider` adapter and JWT parsing.
   - Integration tests for registration, login, logout, role enforcement, scoped permissions, and IDOR prevention.

---

## 8. Schema & Architectural Impact Assessment

* **Database Schema Changes Required**: **NONE**.
  * The approved Phase 1 schema already contains `users`, `auth_identities` (with `provider_name` and `provider_subject_id`), `student_profiles`, `staff_profiles`, `departments`, `department_memberships`, and `staff_department_scopes`.
* **Architecture Document Changes Required**: **NONE**.
  * Matches the `IdentityProvider` decoupled architecture in [docs/architecture.md](file:///d:/A%20S%20Krishnajith/Web%20development/New%20folder/Maom%20Project/OnCampus/docs/architecture.md) Section 5 & 6.
* **API Contract Changes Required**: **NONE**.
  * Fully satisfies the `/api/v1/auth/*` specifications in [docs/api-contract.md](file:///d:/A%20S%20Krishnajith/Web%20development/New%20folder/Maom%20Project/OnCampus/docs/api-contract.md) Section 2.

---

RECOMMENDATION:
Supabase Auth (GoTrue) behind the internal `IdentityProvider` abstraction layer, with SuperTokens as the approved second-best alternative.

IMPLEMENTATION STATUS:
NOT STARTED — AWAITING USER APPROVAL
