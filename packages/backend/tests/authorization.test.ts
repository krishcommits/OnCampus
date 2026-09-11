import { describe, it, expect, beforeAll, afterAll } from 'vitest';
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

describe('Phase 3 Authorization & Current User Foundation', () => {
  let app: FastifyInstance;
  let testDb: Kysely<Database>;
  let mockIdp: MockIdentityProvider;
  let authMiddleware: AuthMiddleware;

  let studentUserId: string;
  let studentToken: string;
  let studentCookie: string;

  let staffUserId: string;
  let staffToken: string;
  let deptAId: string;
  let deptBId: string;

  let adminUserId: string;
  let adminToken: string;

  beforeAll(async () => {
    // 1. Initialize In-Memory PostgreSQL
    const mem = newDb();
    const adapter = mem.adapters.createPg();

    testDb = new Kysely<Database>({
      dialect: new PostgresDialect({
        pool: new adapter.Pool(),
      }),
    });

    setCustomDb(testDb);

    // 2. Run Migrations & Seed
    await initialMigration.up(testDb);
    await seedInitialTaxonomyAndConfig(testDb);

    // 3. Setup Mock Identity Provider
    mockIdp = new MockIdentityProvider();
    setCustomIdentityProvider(mockIdp);

    // 4. Configure Test Server
    const config = loadConfig({
      NODE_ENV: 'test',
      LOG_LEVEL: 'fatal',
      DATABASE_URL: 'postgresql://test:test@localhost:5432/oncampus_test',
      AUTH_PROVIDER_TYPE: 'mock',
      ALLOWED_CAMPUS_EMAIL_DOMAINS: 'campus.edu,student.campus.edu,staff.campus.edu',
    });

    app = await buildServer(config);
    authMiddleware = (app as unknown as { authMiddleware: AuthMiddleware }).authMiddleware;

    // Register test route for ownership checks
    app.get(
      '/api/v1/test/resource/:ownerId',
      {
        preHandler: [
          authMiddleware.authenticate,
          authMiddleware.requireOwnershipOrRole(
            (req) => (req.params as { ownerId: string }).ownerId,
            'ADMIN',
          ),
        ],
      },
      async (req) => ({ data: { message: 'Ownership access granted', user: req.user } }),
    );

    // Register test routes for department scoping
    app.get(
      '/api/v1/test/dept-assign/:deptId',
      {
        preHandler: [
          authMiddleware.authenticate,
          authMiddleware.requireDepartmentScope('canAssignReports'),
        ],
      },
      async () => ({ data: { success: true } }),
    );

    app.get(
      '/api/v1/test/dept-manage-staff/:deptId',
      {
        preHandler: [
          authMiddleware.authenticate,
          authMiddleware.requireDepartmentScope('canManageDepartmentStaff'),
        ],
      },
      async () => ({ data: { success: true } }),
    );

    await app.ready();

    // 5. Seed Test Departments
    deptAId = generateUuidV7();
    deptBId = generateUuidV7();

    await testDb
      .insertInto('departments')
      .values([
        {
          id: deptAId,
          name: 'Facilities Management',
          code: 'FACILITIES_P3',
          is_active: true,
        },
        {
          id: deptBId,
          name: 'Campus Security',
          code: 'SECURITY_P3',
          is_active: true,
        },
      ])
      .execute();

    // 6. Provision Student via Registration
    const regRes = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/register',
      payload: {
        email: 'carol.student@student.campus.edu',
        password: 'Password123!',
        fullName: 'Carol Student',
        studentIdNumber: 'STU-P3-001',
        academicDepartment: 'Civil Engineering',
        phoneNumber: '+1-555-0199',
      },
    });
    const regBody = JSON.parse(regRes.body);
    studentUserId = regBody.data.user.id;
    studentToken = regBody.data.session.accessToken;
    studentCookie = regRes.headers['set-cookie'] as string;

    // 7. Provision Staff User with Scope for Dept A only
    staffUserId = generateUuidV7();
    const staffSub = generateUuidV7();
    await mockIdp.register({
      email: 'dan.staff@staff.campus.edu',
      password: 'StaffPassword123!',
    });

    await testDb
      .insertInto('users')
      .values({
        id: staffUserId,
        role: 'STAFF',
        email: 'dan.staff@staff.campus.edu',
        full_name: 'Dan Staff',
        is_active: true,
      })
      .execute();

    await testDb
      .insertInto('auth_identities')
      .values({
        id: generateUuidV7(),
        user_id: staffUserId,
        provider_name: 'mock',
        provider_subject_id: staffSub,
        is_active: true,
      })
      .execute();

    await testDb
      .insertInto('staff_profiles')
      .values({
        user_id: staffUserId,
        employee_id_number: 'EMP-P3-002',
        title: 'Maintenance Lead',
        office_location: 'Shop 1',
        operational_status: 'ACTIVE',
      })
      .execute();

    await testDb
      .insertInto('department_memberships')
      .values({
        id: generateUuidV7(),
        user_id: staffUserId,
        department_id: deptAId,
        is_primary: true,
      })
      .execute();

    await testDb
      .insertInto('staff_department_scopes')
      .values({
        id: generateUuidV7(),
        user_id: staffUserId,
        department_id: deptAId,
        can_assign_reports: true,
        can_view_department_analytics: true,
        can_manage_department_staff: false,
      })
      .execute();

    const staffLoginRes = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/login',
      payload: {
        email: 'dan.staff@staff.campus.edu',
        password: 'StaffPassword123!',
      },
    });
    staffToken = JSON.parse(staffLoginRes.body).data.session.accessToken;

    // 8. Provision Admin User
    adminUserId = generateUuidV7();
    const adminSub = generateUuidV7();
    await mockIdp.register({
      email: 'eva.admin@campus.edu',
      password: 'AdminPassword123!',
    });

    await testDb
      .insertInto('users')
      .values({
        id: adminUserId,
        role: 'ADMIN',
        email: 'eva.admin@campus.edu',
        full_name: 'Eva Admin',
        is_active: true,
      })
      .execute();

    await testDb
      .insertInto('auth_identities')
      .values({
        id: generateUuidV7(),
        user_id: adminUserId,
        provider_name: 'mock',
        provider_subject_id: adminSub,
        is_active: true,
      })
      .execute();

    await testDb
      .insertInto('staff_profiles')
      .values({
        user_id: adminUserId,
        employee_id_number: 'EMP-P3-003',
        title: 'System Administrator',
        operational_status: 'ACTIVE',
      })
      .execute();

    const adminLoginRes = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/login',
      payload: {
        email: 'eva.admin@campus.edu',
        password: 'AdminPassword123!',
      },
    });
    adminToken = JSON.parse(adminLoginRes.body).data.session.accessToken;
  });

  afterAll(async () => {
    await closeDb();
    await app.close();
  });

  describe('1. Current User Resolution & Profile Context', () => {
    it('resolves full authenticated user context including profiles, memberships, and scopes', async () => {
      const res = await app.inject({
        method: 'GET',
        url: '/api/v1/auth/me',
        headers: { Authorization: `Bearer ${staffToken}` },
      });

      expect(res.statusCode).toBe(200);
      const body = JSON.parse(res.body);
      const user = body.data.user;

      expect(user.id).toBe(staffUserId);
      expect(user.role).toBe('STAFF');
      expect(user.staffProfile.employeeIdNumber).toBe('EMP-P3-002');
      expect(user.departmentMemberships).toHaveLength(1);
      expect(user.departmentMemberships[0].departmentId).toBe(deptAId);
      expect(user.departmentMemberships[0].isPrimary).toBe(true);
      expect(user.departmentScopes).toHaveLength(1);
      expect(user.departmentScopes[0].canAssignReports).toBe(true);
      expect(user.departmentScopes[0].canManageDepartmentStaff).toBe(false);
    });

    it('retrieves student profile via GET /api/v1/student/profile', async () => {
      const res = await app.inject({
        method: 'GET',
        url: '/api/v1/student/profile',
        headers: { Authorization: `Bearer ${studentToken}` },
      });

      expect(res.statusCode).toBe(200);
      const body = JSON.parse(res.body);
      expect(body.data.userId).toBe(studentUserId);
      expect(body.data.studentIdNumber).toBe('STU-P3-001');
      expect(body.data.academicDepartment).toBe('Civil Engineering');

      // Also verify retrieval via HttpOnly cookie
      const cookieRes = await app.inject({
        method: 'GET',
        url: '/api/v1/student/profile',
        headers: { cookie: studentCookie },
      });
      expect(cookieRes.statusCode).toBe(200);
      const cookieBody = JSON.parse(cookieRes.body);
      expect(cookieBody.data.userId).toBe(studentUserId);
    });

    it('retrieves staff profile via GET /api/v1/staff/profile', async () => {
      const res = await app.inject({
        method: 'GET',
        url: '/api/v1/staff/profile',
        headers: { Authorization: `Bearer ${staffToken}` },
      });

      expect(res.statusCode).toBe(200);
      const body = JSON.parse(res.body);
      expect(body.data.userId).toBe(staffUserId);
      expect(body.data.employeeIdNumber).toBe('EMP-P3-002');
      expect(body.data.title).toBe('Maintenance Lead');
    });
  });

  describe('2. Role-Based Access Control (RBAC) Invariants', () => {
    it('denies STUDENT access to STAFF-only profile route with 403 Forbidden', async () => {
      const res = await app.inject({
        method: 'GET',
        url: '/api/v1/staff/profile',
        headers: { Authorization: `Bearer ${studentToken}` },
      });

      expect(res.statusCode).toBe(403);
      const body = JSON.parse(res.body);
      expect(body.error.code).toBe('FORBIDDEN');
    });

    it('denies STUDENT access to ADMIN role-management route with 403 Forbidden', async () => {
      const res = await app.inject({
        method: 'PATCH',
        url: `/api/v1/admin/users/${studentUserId}/role`,
        headers: { Authorization: `Bearer ${studentToken}` },
        payload: { role: 'ADMIN' },
      });

      expect(res.statusCode).toBe(403);
      const body = JSON.parse(res.body);
      expect(body.error.code).toBe('FORBIDDEN');
    });

    it('denies STAFF access to ADMIN role-management route with 403 Forbidden', async () => {
      const res = await app.inject({
        method: 'PATCH',
        url: `/api/v1/admin/users/${staffUserId}/role`,
        headers: { Authorization: `Bearer ${staffToken}` },
        payload: { role: 'ADMIN' },
      });

      expect(res.statusCode).toBe(403);
      const body = JSON.parse(res.body);
      expect(body.error.code).toBe('FORBIDDEN');
    });

    it('allows ADMIN to access staff profile view', async () => {
      const res = await app.inject({
        method: 'GET',
        url: '/api/v1/staff/profile',
        headers: { Authorization: `Bearer ${adminToken}` },
      });

      expect(res.statusCode).toBe(200);
    });
  });

  describe('3. Staff Department Scoping & Permission Boundaries', () => {
    it('allows STAFF with valid department scope on Dept A', async () => {
      const resAuthorized = await app.inject({
        method: 'GET',
        url: `/api/v1/test/dept-assign/${deptAId}`,
        headers: { Authorization: `Bearer ${staffToken}` },
      });

      expect(resAuthorized.statusCode).toBe(200);
    });

    it('denies STAFF access to a different department (Dept B) where they hold no scope with 403', async () => {
      const resUnauthorized = await app.inject({
        method: 'GET',
        url: `/api/v1/test/dept-assign/${deptBId}`,
        headers: { Authorization: `Bearer ${staffToken}` },
      });

      expect(resUnauthorized.statusCode).toBe(403);
      const body = JSON.parse(resUnauthorized.body);
      expect(body.error.code).toBe('FORBIDDEN');
    });

    it('denies STAFF for specific scope flag they do not possess in Dept A', async () => {
      // Staff has canAssignReports=true but canManageDepartmentStaff=false
      const resDenied = await app.inject({
        method: 'GET',
        url: `/api/v1/test/dept-manage-staff/${deptAId}`,
        headers: { Authorization: `Bearer ${staffToken}` },
      });

      expect(resDenied.statusCode).toBe(403);
    });

    it('grants ADMIN global bypass across all departments without needing explicit scope', async () => {
      const resAdminA = await app.inject({
        method: 'GET',
        url: `/api/v1/test/dept-manage-staff/${deptAId}`,
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      expect(resAdminA.statusCode).toBe(200);

      const resAdminB = await app.inject({
        method: 'GET',
        url: `/api/v1/test/dept-manage-staff/${deptBId}`,
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      expect(resAdminB.statusCode).toBe(200);
    });
  });

  describe('4. Privilege Escalation Prevention & Profile Updating', () => {
    it('allows student to update allowed contact fields (phoneNumber, academicDepartment)', async () => {
      const updateRes = await app.inject({
        method: 'PATCH',
        url: '/api/v1/student/profile',
        headers: {
          Authorization: `Bearer ${studentToken}`,
          'content-type': 'application/json',
        },
        payload: JSON.stringify({
          phoneNumber: '+1-555-999-8888',
          academicDepartment: 'Environmental Engineering',
        }),
      });

      expect(updateRes.statusCode).toBe(200);
      const body = JSON.parse(updateRes.body);
      expect(body.data.phoneNumber).toBe('+1-555-999-8888');
      expect(body.data.academicDepartment).toBe('Environmental Engineering');
    });

    it('rejects student attempt to supply forbidden fields (role, studentIdNumber) with 400 Validation Error', async () => {
      const maliciousRes = await app.inject({
        method: 'PATCH',
        url: '/api/v1/student/profile',
        headers: {
          Authorization: `Bearer ${studentToken}`,
          'content-type': 'application/json',
        },
        payload: JSON.stringify({
          phoneNumber: '+1-555-000-1111',
          role: 'ADMIN',
          studentIdNumber: 'FORGED-ID',
        }),
      });

      expect(maliciousRes.statusCode).toBe(400);
      const body = JSON.parse(maliciousRes.body);
      expect(body.error.code).toBe('VALIDATION_ERROR');

      // Verify DB role remains STUDENT
      const userInDb = await testDb
        .selectFrom('users')
        .where('id', '=', studentUserId)
        .select(['role'])
        .executeTakeFirstOrThrow();
      expect(userInDb.role).toBe('STUDENT');
    });

    it('allows staff to update allowed work fields (officeLocation, title)', async () => {
      const updateRes = await app.inject({
        method: 'PATCH',
        url: '/api/v1/staff/profile',
        headers: {
          Authorization: `Bearer ${staffToken}`,
          'content-type': 'application/json',
        },
        payload: JSON.stringify({
          officeLocation: 'Facilities Annex B',
          title: 'Senior Maintenance Director',
        }),
      });

      expect(updateRes.statusCode).toBe(200);
      const body = JSON.parse(updateRes.body);
      expect(body.data.officeLocation).toBe('Facilities Annex B');
      expect(body.data.title).toBe('Senior Maintenance Director');
    });

    it('rejects staff attempt to supply forbidden fields (role, departmentScopes) with 400 Validation Error', async () => {
      const maliciousRes = await app.inject({
        method: 'PATCH',
        url: '/api/v1/staff/profile',
        headers: {
          Authorization: `Bearer ${staffToken}`,
          'content-type': 'application/json',
        },
        payload: JSON.stringify({
          title: 'Staff',
          role: 'ADMIN',
          departmentScopes: [{ departmentId: deptBId, canManageDepartmentStaff: true }],
        }),
      });

      expect(maliciousRes.statusCode).toBe(400);
      const body = JSON.parse(maliciousRes.body);
      expect(body.error.code).toBe('VALIDATION_ERROR');
    });

    it('allows ADMIN to update user role and assign departmental scopes atomically', async () => {
      // Promote student to STAFF and assign to Dept B with scopes
      const promoteRes = await app.inject({
        method: 'PATCH',
        url: `/api/v1/admin/users/${studentUserId}/role`,
        headers: {
          Authorization: `Bearer ${adminToken}`,
          'content-type': 'application/json',
        },
        payload: JSON.stringify({
          role: 'STAFF',
          departmentMemberships: [
            {
              departmentId: deptBId,
              isPrimary: true,
            },
          ],
          departmentScopes: [
            {
              departmentId: deptBId,
              canAssignReports: true,
              canViewDepartmentAnalytics: true,
              canManageDepartmentStaff: true,
            },
          ],
        }),
      });

      expect(promoteRes.statusCode).toBe(200);
      const body = JSON.parse(promoteRes.body);
      expect(body.data.role).toBe('STAFF');
      expect(body.data.departmentScopes).toHaveLength(1);
      expect(body.data.departmentScopes[0].departmentId).toBe(deptBId);
      expect(body.data.departmentScopes[0].canManageDepartmentStaff).toBe(true);

      // Verify audit log record was created atomically
      const auditLogs = await testDb
        .selectFrom('audit_logs')
        .where('entity_id', '=', studentUserId)
        .where('action_type', '=', 'USER_ROLE_UPDATED')
        .selectAll()
        .execute();

      expect(auditLogs.length).toBeGreaterThan(0);
      expect(auditLogs[0].actor_id).toBe(adminUserId);
    });

    it('rejects admin assignment of invalid/non-existent department ID', async () => {
      const invalidDeptRes = await app.inject({
        method: 'PATCH',
        url: `/api/v1/admin/users/${staffUserId}/role`,
        headers: {
          Authorization: `Bearer ${adminToken}`,
          'content-type': 'application/json',
        },
        payload: JSON.stringify({
          role: 'STAFF',
          departmentMemberships: [
            {
              departmentId: '00000000-0000-0000-0000-000000000000',
              isPrimary: true,
            },
          ],
        }),
      });

      expect(invalidDeptRes.statusCode).toBe(400);
      const body = JSON.parse(invalidDeptRes.body);
      expect(body.error.code).toBe('ROLE_UPDATE_FAILED');
    });

    it('handles STAFF -> STUDENT demotion cleanly by revoking all scopes and memberships', async () => {
      // Demote Dan (STAFF) to STUDENT
      const demoteRes = await app.inject({
        method: 'PATCH',
        url: `/api/v1/admin/users/${staffUserId}/role`,
        headers: {
          Authorization: `Bearer ${adminToken}`,
          'content-type': 'application/json',
        },
        payload: JSON.stringify({
          role: 'STUDENT',
        }),
      });

      expect(demoteRes.statusCode).toBe(200);
      const demoteBody = JSON.parse(demoteRes.body);
      expect(demoteBody.data.role).toBe('STUDENT');
      expect(demoteBody.data.departmentScopes).toHaveLength(0);
      expect(demoteBody.data.departmentMemberships).toHaveLength(0);

      // Verify database records for scopes and memberships are removed
      const remainingScopes = await testDb
        .selectFrom('staff_department_scopes')
        .where('user_id', '=', staffUserId)
        .selectAll()
        .execute();
      expect(remainingScopes).toHaveLength(0);

      const remainingMemberships = await testDb
        .selectFrom('department_memberships')
        .where('user_id', '=', staffUserId)
        .selectAll()
        .execute();
      expect(remainingMemberships).toHaveLength(0);

      // Verify staff profile status is INACTIVE
      const staffProf = await testDb
        .selectFrom('staff_profiles')
        .where('user_id', '=', staffUserId)
        .selectAll()
        .executeTakeFirstOrThrow();
      expect(staffProf.operational_status).toBe('INACTIVE');

      // Verify demoted user can no longer access staff routes
      const staffAccessRes = await app.inject({
        method: 'GET',
        url: '/api/v1/staff/profile',
        headers: { Authorization: `Bearer ${staffToken}` },
      });
      expect(staffAccessRes.statusCode).toBe(403);

      // Verify demoted user can no longer access departmental scoped actions
      const deptScopeRes = await app.inject({
        method: 'GET',
        url: `/api/v1/test/dept-assign/${deptAId}`,
        headers: { Authorization: `Bearer ${staffToken}` },
      });
      expect(deptScopeRes.statusCode).toBe(403);
    });
  });

  describe('5. Resource Ownership Authorization (requireOwnershipOrRole)', () => {
    it('allows owner access to own resource', async () => {
      const res = await app.inject({
        method: 'GET',
        url: `/api/v1/test/resource/${staffUserId}`,
        headers: { Authorization: `Bearer ${staffToken}` },
      });

      expect(res.statusCode).toBe(200);
    });

    it('denies non-owner non-admin user access to foreign resource with 403', async () => {
      const res = await app.inject({
        method: 'GET',
        url: `/api/v1/test/resource/${adminUserId}`,
        headers: { Authorization: `Bearer ${staffToken}` },
      });

      expect(res.statusCode).toBe(403);
      expect(JSON.parse(res.body).error.code).toBe('FORBIDDEN');
    });

    it('allows ADMIN access to foreign resource regardless of ownerId', async () => {
      const res = await app.inject({
        method: 'GET',
        url: `/api/v1/test/resource/${staffUserId}`,
        headers: { Authorization: `Bearer ${adminToken}` },
      });

      expect(res.statusCode).toBe(200);
    });
  });

  describe('6. IDOR Isolation Between Distinct Users', () => {
    it('isolates profiles between Student A and Student B completely', async () => {
      // Register Student B
      const regResB = await app.inject({
        method: 'POST',
        url: '/api/v1/auth/register',
        payload: {
          email: 'frank.student@student.campus.edu',
          password: 'Password123!',
          fullName: 'Frank Student',
          studentIdNumber: 'STU-P3-002',
          academicDepartment: 'Physics',
          phoneNumber: '+1-555-444-3333',
        },
      });
      expect(regResB.statusCode).toBe(201);
      const studentBToken = JSON.parse(regResB.body).data.session.accessToken;
      const studentBUserId = JSON.parse(regResB.body).data.user.id;

      // Student B fetches their own profile
      const profB = await app.inject({
        method: 'GET',
        url: '/api/v1/student/profile',
        headers: { Authorization: `Bearer ${studentBToken}` },
      });
      expect(profB.statusCode).toBe(200);
      expect(JSON.parse(profB.body).data.userId).toBe(studentBUserId);
      expect(JSON.parse(profB.body).data.academicDepartment).toBe('Physics');

      // Student B updates their phone number
      const updateB = await app.inject({
        method: 'PATCH',
        url: '/api/v1/student/profile',
        headers: {
          Authorization: `Bearer ${studentBToken}`,
          'content-type': 'application/json',
        },
        payload: JSON.stringify({
          phoneNumber: '+1-555-777-8888',
        }),
      });
      expect(updateB.statusCode).toBe(200);
      expect(JSON.parse(updateB.body).data.phoneNumber).toBe('+1-555-777-8888');

      // Verify Student A's profile was not affected in DB (still has Student A's phone number)
      const studentAInDb = await testDb
        .selectFrom('student_profiles')
        .where('user_id', '=', studentUserId)
        .selectAll()
        .executeTakeFirstOrThrow();
      expect(studentAInDb.phone_number).toBe('+1-555-999-8888');
    });
  });
});
