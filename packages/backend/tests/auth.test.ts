import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import { FastifyInstance } from 'fastify';
import { newDb } from 'pg-mem';
import { Kysely, PostgresDialect } from 'kysely';
import { buildServer } from '../src/server.js';
import { loadConfig } from '../src/config/index.js';
import { setCustomDb, closeDb, generateUuidV7 } from '../src/db/client.js';
import { Database } from '../src/db/types.js';
import * as initialMigration from '../src/db/migrations/001_initial_schema.js';
import { seedInitialTaxonomyAndConfig } from '../src/db/seed.js';
import { MockIdentityProvider } from '../src/auth/mock-provider.js';
import { setCustomIdentityProvider } from '../src/auth/identity-provider.js';
import { AuthMiddleware } from '../src/auth/middleware.js';

describe('Phase 2 Authentication & Authorization Engine', () => {
  let app: FastifyInstance;
  let testDb: Kysely<Database>;
  let mockIdp: MockIdentityProvider;
  let authMiddleware: AuthMiddleware;

  beforeAll(async () => {
    // 1. Initialize In-Memory PostgreSQL database for tests
    const mem = newDb();
    const adapter = mem.adapters.createPg();

    testDb = new Kysely<Database>({
      dialect: new PostgresDialect({
        pool: new adapter.Pool(),
      }),
    });

    setCustomDb(testDb);

    // 2. Run Phase 1 Migration and Seed
    await initialMigration.up(testDb);
    await seedInitialTaxonomyAndConfig(testDb);

    // 3. Setup Mock Identity Provider
    mockIdp = new MockIdentityProvider();
    setCustomIdentityProvider(mockIdp);

    // 4. Configure test backend server
    const config = loadConfig({
      NODE_ENV: 'test',
      LOG_LEVEL: 'fatal',
      DATABASE_URL: 'postgresql://test:test@localhost:5432/oncampus_test',
      AUTH_PROVIDER_TYPE: 'mock',
      ALLOWED_CAMPUS_EMAIL_DOMAINS:
        'am.students.amrita.edu,students.amrita.edu,amrita.edu,campus.edu,student.campus.edu,staff.campus.edu',
    });

    app = await buildServer(config);
    authMiddleware = (app as unknown as { authMiddleware: AuthMiddleware }).authMiddleware;

    // Register test route to verify role guards and scoped permissions
    app.get(
      '/api/v1/test/student-only',
      { preHandler: [authMiddleware.authenticate, authMiddleware.requireRole('STUDENT')] },
      async (req) => ({ data: { message: 'Student access granted', user: req.user } }),
    );

    app.get(
      '/api/v1/test/staff-only',
      {
        preHandler: [authMiddleware.authenticate, authMiddleware.requireRole('STAFF', 'ADMIN')],
      },
      async (req) => ({ data: { message: 'Staff access granted', user: req.user } }),
    );

    app.get(
      '/api/v1/test/admin-only',
      { preHandler: [authMiddleware.authenticate, authMiddleware.requireRole('ADMIN')] },
      async (req) => ({ data: { message: 'Admin access granted', user: req.user } }),
    );

    app.get(
      '/api/v1/test/departments/:deptId/manage',
      {
        preHandler: [
          authMiddleware.authenticate,
          authMiddleware.requireDepartmentScope('canManageDepartmentStaff'),
        ],
      },
      async (req) => ({ data: { message: 'Department management granted', user: req.user } }),
    );

    await app.ready();
  });

  afterAll(async () => {
    await closeDb();
    await app.close();
  });

  beforeEach(() => {
    // Keep provider clean between tests
  });

  describe('1. Student Registration & Self-Promotion Prevention', () => {
    it('registers a student successfully and creates user, auth_identity, and student_profile', async () => {
      const payload = {
        email: 'alice.student@student.campus.edu',
        password: 'StrongPassword123!',
        fullName: 'Alice Smith',
        studentIdNumber: 'STU-2026-0001',
        academicDepartment: 'Computer Science',
        enrollmentYear: 2026,
        phoneNumber: '+1-555-0101',
      };

      const response = await app.inject({
        method: 'POST',
        url: '/api/v1/auth/register',
        payload,
      });

      expect(response.statusCode).toBe(201);
      const body = JSON.parse(response.body);

      expect(body.data.user.email).toBe('alice.student@student.campus.edu');
      expect(body.data.user.role).toBe('STUDENT');
      expect(body.data.user.studentProfile.studentIdNumber).toBe('STU-2026-0001');
      expect(body.data.session.accessToken).toBeDefined();
      expect(body.data.session.tokenType).toBe('Bearer');

      // Verify cookie is set
      const cookieHeader = response.headers['set-cookie'];
      expect(cookieHeader).toBeDefined();
      expect(cookieHeader).toContain('oncampus_access_token');

      // Verify database records
      const userInDb = await testDb
        .selectFrom('users')
        .where('email', '=', 'alice.student@student.campus.edu')
        .selectAll()
        .executeTakeFirstOrThrow();

      expect(userInDb.role).toBe('STUDENT');
      expect(userInDb.is_active).toBe(true);

      const authIdentityInDb = await testDb
        .selectFrom('auth_identities')
        .where('user_id', '=', userInDb.id)
        .selectAll()
        .executeTakeFirstOrThrow();

      expect(authIdentityInDb.provider_name).toBe('mock');
      expect(authIdentityInDb.provider_subject_id).toBeDefined();
    });

    it('accepts registration with Amrita student email (am.sc.u4cse26044@am.students.amrita.edu)', async () => {
      const payload = {
        email: 'am.sc.u4cse26044@am.students.amrita.edu',
        password: 'StrongPassword123!',
        fullName: 'Amrita Student',
        studentIdNumber: 'STU-AMRITA-26044',
      };

      const response = await app.inject({
        method: 'POST',
        url: '/api/v1/auth/register',
        payload,
      });

      expect(response.statusCode).toBe(201);
      const body = JSON.parse(response.body);
      expect(body.data.user.email).toBe('am.sc.u4cse26044@am.students.amrita.edu');
      expect(body.data.user.role).toBe('STUDENT');
    });

    it('accepts registration case-insensitively for Amrita student email', async () => {
      const payload = {
        email: 'AM.SC.U4CSE26099@AM.STUDENTS.AMRITA.EDU',
        password: 'StrongPassword123!',
        fullName: 'Amrita Student Uppercase',
        studentIdNumber: 'STU-AMRITA-26099',
      };

      const response = await app.inject({
        method: 'POST',
        url: '/api/v1/auth/register',
        payload,
      });

      expect(response.statusCode).toBe(201);
      const body = JSON.parse(response.body);
      expect(body.data.user.email).toBe('am.sc.u4cse26099@am.students.amrita.edu');
    });

    it('rejects registration with an unauthorized non-campus email domain', async () => {
      const payload = {
        email: 'intruder@external-mail.com',
        password: 'StrongPassword123!',
        fullName: 'Eve Attacker',
      };

      const response = await app.inject({
        method: 'POST',
        url: '/api/v1/auth/register',
        payload,
      });

      expect(response.statusCode).toBe(409);
      const body = JSON.parse(response.body);
      expect(body.error.code).toBe('USER_EXISTS');
      expect(body.error.message).toContain('not authorized');
    });

    it('returns 500 with sanitized message when internal database/server failure occurs during registration', async () => {
      const authService = (app as unknown as { authService: AuthService }).authService;
      const originalRegister = authService.registerStudent.bind(authService);
      authService.registerStudent = async () => {
        throw new Error('DATABASE_URL is required to initialize the database connection');
      };

      try {
        const response = await app.inject({
          method: 'POST',
          url: '/api/v1/auth/register',
          payload: {
            email: 'student.failure@am.students.amrita.edu',
            password: 'StrongPassword123!',
            fullName: 'Test Student Failure',
          },
        });

        expect(response.statusCode).toBe(500);
        const body = JSON.parse(response.body);
        expect(body.error.code).toBe('INTERNAL_SERVER_ERROR');
        expect(body.error.message).toBe('Something went wrong. Please try again.');
        expect(body.error.message).not.toContain('DATABASE_URL');
        expect(body.error.message).not.toContain('database');
      } finally {
        authService.registerStudent = originalRegister;
      }
    });

    it('rejects duplicate registration with an already registered email', async () => {
      const payload = {
        email: 'alice.student@student.campus.edu',
        password: 'AnotherPassword123!',
        fullName: 'Alice Duplicate',
      };

      const response = await app.inject({
        method: 'POST',
        url: '/api/v1/auth/register',
        payload,
      });

      expect(response.statusCode).toBe(409);
      const body = JSON.parse(response.body);
      expect(body.error.message).toContain('already exists');
    });

    it('enforces that public registration NEVER assigns ADMIN or STAFF roles', async () => {
      // Even if attacker attempts to send extra role parameters in payload, Zod strips/ignores it
      const maliciousPayload = {
        email: 'bob.hacker@student.campus.edu',
        password: 'StrongPassword123!',
        fullName: 'Bob Attacker',
        role: 'ADMIN',
        departmentScopes: [{ canManageDepartmentStaff: true }],
      };

      const response = await app.inject({
        method: 'POST',
        url: '/api/v1/auth/register',
        payload: maliciousPayload,
      });

      expect(response.statusCode).toBe(201);
      const body = JSON.parse(response.body);
      expect(body.data.user.role).toBe('STUDENT');

      // Verify in DB that role is strictly STUDENT
      const user = await testDb
        .selectFrom('users')
        .where('email', '=', 'bob.hacker@student.campus.edu')
        .selectAll()
        .executeTakeFirstOrThrow();

      expect(user.role).toBe('STUDENT');
    });
  });

  describe('2. Login & Credential Authentication', () => {
    it('authenticates valid credentials and returns session + user context', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/v1/auth/login',
        payload: {
          email: 'alice.student@student.campus.edu',
          password: 'StrongPassword123!',
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.data.user.email).toBe('alice.student@student.campus.edu');
      expect(body.data.session.accessToken).toBeDefined();
    });

    it('rejects login with invalid password with 401 Unauthorized', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/v1/auth/login',
        payload: {
          email: 'alice.student@student.campus.edu',
          password: 'WrongPassword!',
        },
      });

      expect(response.statusCode).toBe(401);
      const body = JSON.parse(response.body);
      expect(body.error.code).toBe('INVALID_CREDENTIALS');
      expect(body.error.message).toBe('Invalid email or password');
    });

    it('rejects login for non-existent user with 401 Unauthorized', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/v1/auth/login',
        payload: {
          email: 'ghost@campus.edu',
          password: 'SomePassword123!',
        },
      });

      expect(response.statusCode).toBe(401);
      const body = JSON.parse(response.body);
      expect(body.error.code).toBe('INVALID_CREDENTIALS');
    });
  });

  describe('3. GET /api/v1/auth/me & Session Resolution', () => {
    it('returns authenticated user profile when valid Bearer token is provided', async () => {
      // Login first
      const loginRes = await app.inject({
        method: 'POST',
        url: '/api/v1/auth/login',
        payload: {
          email: 'alice.student@student.campus.edu',
          password: 'StrongPassword123!',
        },
      });
      const token = JSON.parse(loginRes.body).data.session.accessToken;

      const meRes = await app.inject({
        method: 'GET',
        url: '/api/v1/auth/me',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      expect(meRes.statusCode).toBe(200);
      const body = JSON.parse(meRes.body);
      expect(body.data.user.email).toBe('alice.student@student.campus.edu');
      expect(body.data.user.role).toBe('STUDENT');
      expect(body.data.user.studentProfile).toBeDefined();
    });

    it('returns 401 Unauthorized when no token is provided', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/v1/auth/me',
      });

      expect(response.statusCode).toBe(401);
      const body = JSON.parse(response.body);
      expect(body.error.code).toBe('UNAUTHORIZED');
    });

    it('returns 401 Unauthorized when token is invalid or expired', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/v1/auth/me',
        headers: {
          Authorization: 'Bearer invalid_garbage_token_123',
        },
      });

      expect(response.statusCode).toBe(401);
      const body = JSON.parse(response.body);
      expect(body.error.code).toBe('INVALID_TOKEN');
    });
  });

  describe('4. Role-Based Access Control (RBAC)', () => {
    let studentToken: string;
    let staffToken: string;
    let adminToken: string;
    let testDeptId: string;

    beforeAll(async () => {
      // 1. Get student token
      const studentLogin = await app.inject({
        method: 'POST',
        url: '/api/v1/auth/login',
        payload: {
          email: 'alice.student@student.campus.edu',
          password: 'StrongPassword123!',
        },
      });
      studentToken = JSON.parse(studentLogin.body).data.session.accessToken;

      // 2. Provision Staff user directly in DB
      const staffUserId = generateUuidV7();
      const staffProviderSub = generateUuidV7();
      await mockIdp.register({
        email: 'technician@staff.campus.edu',
        password: 'StaffPassword123!',
      });

      await testDb
        .insertInto('users')
        .values({
          id: staffUserId,
          role: 'STAFF',
          email: 'technician@staff.campus.edu',
          full_name: 'Bob Technician',
          is_active: true,
        })
        .execute();

      await testDb
        .insertInto('auth_identities')
        .values({
          id: generateUuidV7(),
          user_id: staffUserId,
          provider_name: 'mock',
          provider_subject_id: staffProviderSub,
          is_active: true,
        })
        .execute();

      await testDb
        .insertInto('staff_profiles')
        .values({
          user_id: staffUserId,
          employee_id_number: 'EMP-9001',
          title: 'Senior Electrician',
          operational_status: 'ACTIVE',
        })
        .execute();

      // Create a test department and grant scope
      testDeptId = generateUuidV7();
      await testDb
        .insertInto('departments')
        .values({
          id: testDeptId,
          name: 'Facilities & Maintenance',
          code: 'FACILITIES_TEST',
          is_active: true,
        })
        .execute();

      await testDb
        .insertInto('staff_department_scopes')
        .values({
          id: generateUuidV7(),
          user_id: staffUserId,
          department_id: testDeptId,
          can_assign_reports: true,
          can_view_department_analytics: true,
          can_manage_department_staff: true,
        })
        .execute();

      const staffLogin = await app.inject({
        method: 'POST',
        url: '/api/v1/auth/login',
        payload: {
          email: 'technician@staff.campus.edu',
          password: 'StaffPassword123!',
        },
      });
      staffToken = JSON.parse(staffLogin.body).data.session.accessToken;

      // 3. Provision Admin user
      const adminUserId = generateUuidV7();
      const adminProviderSub = generateUuidV7();
      await mockIdp.register({ email: 'admin@campus.edu', password: 'AdminPassword123!' });

      await testDb
        .insertInto('users')
        .values({
          id: adminUserId,
          role: 'ADMIN',
          email: 'admin@campus.edu',
          full_name: 'Campus Administrator',
          is_active: true,
        })
        .execute();

      await testDb
        .insertInto('auth_identities')
        .values({
          id: generateUuidV7(),
          user_id: adminUserId,
          provider_name: 'mock',
          provider_subject_id: adminProviderSub,
          is_active: true,
        })
        .execute();

      const adminLogin = await app.inject({
        method: 'POST',
        url: '/api/v1/auth/login',
        payload: {
          email: 'admin@campus.edu',
          password: 'AdminPassword123!',
        },
      });
      adminToken = JSON.parse(adminLogin.body).data.session.accessToken;
    });

    it('allows STUDENT to access student-only endpoint, rejects STAFF and ADMIN', async () => {
      const resStudent = await app.inject({
        method: 'GET',
        url: '/api/v1/test/student-only',
        headers: { Authorization: `Bearer ${studentToken}` },
      });
      expect(resStudent.statusCode).toBe(200);

      const resStaff = await app.inject({
        method: 'GET',
        url: '/api/v1/test/student-only',
        headers: { Authorization: `Bearer ${staffToken}` },
      });
      expect(resStaff.statusCode).toBe(403);
      expect(JSON.parse(resStaff.body).error.code).toBe('FORBIDDEN');
    });

    it('allows STAFF and ADMIN to access staff-only endpoint, rejects STUDENT', async () => {
      const resStaff = await app.inject({
        method: 'GET',
        url: '/api/v1/test/staff-only',
        headers: { Authorization: `Bearer ${staffToken}` },
      });
      expect(resStaff.statusCode).toBe(200);

      const resAdmin = await app.inject({
        method: 'GET',
        url: '/api/v1/test/staff-only',
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      expect(resAdmin.statusCode).toBe(200);

      const resStudent = await app.inject({
        method: 'GET',
        url: '/api/v1/test/staff-only',
        headers: { Authorization: `Bearer ${studentToken}` },
      });
      expect(resStudent.statusCode).toBe(403);
      expect(JSON.parse(resStudent.body).error.code).toBe('FORBIDDEN');
    });

    it('allows ADMIN to access admin-only endpoint, rejects STUDENT and STAFF', async () => {
      const resAdmin = await app.inject({
        method: 'GET',
        url: '/api/v1/test/admin-only',
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      expect(resAdmin.statusCode).toBe(200);

      const resStaff = await app.inject({
        method: 'GET',
        url: '/api/v1/test/admin-only',
        headers: { Authorization: `Bearer ${staffToken}` },
      });
      expect(resStaff.statusCode).toBe(403);

      const resStudent = await app.inject({
        method: 'GET',
        url: '/api/v1/test/admin-only',
        headers: { Authorization: `Bearer ${studentToken}` },
      });
      expect(resStudent.statusCode).toBe(403);
    });

    it('evaluates scoped staff departmental permissions correctly', async () => {
      // Authorized department for staff member
      const resDeptAuthorized = await app.inject({
        method: 'GET',
        url: `/api/v1/test/departments/${testDeptId}/manage`,
        headers: { Authorization: `Bearer ${staffToken}` },
      });
      expect(resDeptAuthorized.statusCode).toBe(200);

      // Unauthorized department for staff member
      const otherDeptId = generateUuidV7();
      const resDeptUnauthorized = await app.inject({
        method: 'GET',
        url: `/api/v1/test/departments/${otherDeptId}/manage`,
        headers: { Authorization: `Bearer ${staffToken}` },
      });
      expect(resDeptUnauthorized.statusCode).toBe(403);
      expect(JSON.parse(resDeptUnauthorized.body).error.message).toContain('scoped permission');

      // Admin always possesses global scope
      const resAdminDept = await app.inject({
        method: 'GET',
        url: `/api/v1/test/departments/${otherDeptId}/manage`,
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      expect(resAdminDept.statusCode).toBe(200);
    });
  });

  describe('5. Logout & Password Recovery Lifecycle', () => {
    it('handles logout and revokes active session', async () => {
      // 1. Register fresh user for logout test
      const regRes = await app.inject({
        method: 'POST',
        url: '/api/v1/auth/register',
        payload: {
          email: 'logout.test@student.campus.edu',
          password: 'Password123!',
          fullName: 'Logout Tester',
        },
      });
      const token = JSON.parse(regRes.body).data.session.accessToken;

      // 2. Call logout
      const logoutRes = await app.inject({
        method: 'POST',
        url: '/api/v1/auth/logout',
        headers: { Authorization: `Bearer ${token}` },
      });
      expect(logoutRes.statusCode).toBe(200);

      // 3. Verifying session with revoked token returns 401
      const meRes = await app.inject({
        method: 'GET',
        url: '/api/v1/auth/me',
        headers: { Authorization: `Bearer ${token}` },
      });
      expect(meRes.statusCode).toBe(401);
    });

    it('requests password recovery and resets password', async () => {
      const forgotRes = await app.inject({
        method: 'POST',
        url: '/api/v1/auth/forgot-password',
        payload: { email: 'alice.student@student.campus.edu' },
      });
      expect(forgotRes.statusCode).toBe(200);

      // Reset password with valid token
      const resetRes = await app.inject({
        method: 'POST',
        url: '/api/v1/auth/reset-password',
        payload: {
          token: 'alice.student@student.campus.edu',
          newPassword: 'BrandNewSecurePassword123!',
        },
      });
      expect(resetRes.statusCode).toBe(200);

      // Login with new password
      const newLogin = await app.inject({
        method: 'POST',
        url: '/api/v1/auth/login',
        payload: {
          email: 'alice.student@student.campus.edu',
          password: 'BrandNewSecurePassword123!',
        },
      });
      expect(newLogin.statusCode).toBe(200);
    });
  });

  describe('6. Browser HttpOnly Cookie Authentication & Token Hardening', () => {
    let studentCookie: string;

    it('1. establishes HttpOnly, SameSite=Lax cookie on login', async () => {
      const loginRes = await app.inject({
        method: 'POST',
        url: '/api/v1/auth/login',
        payload: {
          email: 'alice.student@student.campus.edu',
          password: 'BrandNewSecurePassword123!',
        },
      });

      expect(loginRes.statusCode).toBe(200);
      const setCookieHeader = loginRes.headers['set-cookie'];
      expect(setCookieHeader).toBeDefined();

      const cookieStr = Array.isArray(setCookieHeader)
        ? setCookieHeader.join('; ')
        : (setCookieHeader as string);
      expect(cookieStr).toContain('oncampus_access_token=');
      expect(cookieStr.toLowerCase()).toContain('httponly');
      expect(cookieStr.toLowerCase()).toContain('samesite=lax');
      expect(cookieStr).toContain('Path=/');

      // Extract cookie value for subsequent requests
      const match = cookieStr.match(/oncampus_access_token=([^;]+)/);
      expect(match).toBeTruthy();
      studentCookie = `oncampus_access_token=${match![1]}`;
    });

    it('2. allows browser GET /api/v1/auth/me via Cookie without Authorization header', async () => {
      const meRes = await app.inject({
        method: 'GET',
        url: '/api/v1/auth/me',
        headers: {
          cookie: studentCookie,
        },
      });

      expect(meRes.statusCode).toBe(200);
      const body = JSON.parse(meRes.body);
      expect(body.data.user.email).toBe('alice.student@student.campus.edu');
      expect(body.data.user.role).toBe('STUDENT');
    });

    it('3. allows protected route access via Cookie without Authorization header', async () => {
      const protectedRes = await app.inject({
        method: 'GET',
        url: '/api/v1/test/student-only',
        headers: {
          cookie: studentCookie,
        },
      });

      expect(protectedRes.statusCode).toBe(200);
      const body = JSON.parse(protectedRes.body);
      expect(body.data.message).toBe('Student access granted');
    });

    it('4. clears the HttpOnly cookie upon logout', async () => {
      const logoutRes = await app.inject({
        method: 'POST',
        url: '/api/v1/auth/logout',
        headers: {
          cookie: studentCookie,
        },
      });

      expect(logoutRes.statusCode).toBe(200);
      const setCookieHeader = logoutRes.headers['set-cookie'];
      expect(setCookieHeader).toBeDefined();

      const cookieStr = Array.isArray(setCookieHeader)
        ? setCookieHeader.join('; ')
        : (setCookieHeader as string);
      expect(cookieStr).toContain('oncampus_access_token=');
      expect(cookieStr).toContain('Max-Age=0');
    });

    it('5. returns 401 when invalid or expired cookie is sent', async () => {
      const invalidRes = await app.inject({
        method: 'GET',
        url: '/api/v1/auth/me',
        headers: {
          cookie: 'oncampus_access_token=forged_or_expired_cookie_token_xyz',
        },
      });

      expect(invalidRes.statusCode).toBe(401);
      const body = JSON.parse(invalidRes.body);
      expect(body.error.code).toBe('INVALID_TOKEN');
    });

    it('6. verifies no frontend source file uses localStorage or sessionStorage for token storage', async () => {
      const fs = await import('node:fs');
      const path = await import('node:path');

      const frontendSrcDir = path.resolve(__dirname, '../../frontend/src');

      function scanDir(dir: string): string[] {
        let results: string[] = [];
        const entries = fs.readdirSync(dir, { withFileTypes: true });
        for (const entry of entries) {
          const fullPath = path.join(dir, entry.name);
          if (entry.isDirectory()) {
            results = results.concat(scanDir(fullPath));
          } else if (/\.(ts|tsx|js|jsx)$/.test(entry.name)) {
            results.push(fullPath);
          }
        }
        return results;
      }

      const files = scanDir(frontendSrcDir);
      expect(files.length).toBeGreaterThan(0);

      for (const file of files) {
        const content = fs.readFileSync(file, 'utf-8');
        expect(content).not.toContain('localStorage.setItem');
        expect(content).not.toContain('localStorage.getItem');
        expect(content).not.toContain('sessionStorage.setItem');
        expect(content).not.toContain('sessionStorage.getItem');
        expect(content).not.toContain('oncampus_token');
      }
    });

    it('7. creates linking ticket, checks status, and verifies ticket successfully', async () => {
      const oauthSub = 'test-oauth-sub-' + Date.now();
      const campusEmail = 'teststudent@am.students.amrita.edu';

      // 1. Create linking ticket
      const createRes = await app.inject({
        method: 'POST',
        url: '/api/v1/auth/create-linking-ticket',
        payload: {
          oauthProviderSubjectId: oauthSub,
          campusEmail,
          providerName: 'google',
          fullName: 'Test Student',
        },
      });

      expect(createRes.statusCode).toBe(201);
      const createData = JSON.parse(createRes.body).data;
      expect(createData.ticketId).toBeDefined();
      expect(createData.status).toBe('PENDING');
      expect(createData.campusEmail).toBe(campusEmail);

      const ticketId = createData.ticketId;

      // 2. Check ticket status (should be PENDING)
      const statusRes = await app.inject({
        method: 'GET',
        url: `/api/v1/auth/linking-ticket-status?ticketId=${ticketId}`,
      });

      expect(statusRes.statusCode).toBe(200);
      const statusData = JSON.parse(statusRes.body).data;
      expect(statusData.status).toBe('PENDING');
      expect(statusData.campusEmail).toBe(campusEmail);

      // 3. Verify and link ticket
      const verifyRes = await app.inject({
        method: 'POST',
        url: '/api/v1/auth/verify-and-link-ticket',
        payload: {
          ticketId,
        },
      });

      expect(verifyRes.statusCode).toBe(200);
      const verifyData = JSON.parse(verifyRes.body).data;
      expect(verifyData.success).toBe(true);
      expect(verifyData.ticket.status).toBe('VERIFIED');
      expect(verifyData.user.email).toBe(campusEmail);

      // 4. Status check now returns VERIFIED
      const recheckStatus = await app.inject({
        method: 'GET',
        url: `/api/v1/auth/linking-ticket-status?ticketId=${ticketId}`,
      });
      expect(recheckStatus.statusCode).toBe(200);
      expect(JSON.parse(recheckStatus.body).data.status).toBe('VERIFIED');
    });
  });
});
