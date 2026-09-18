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

describe('Admin Dashboard & Role Authorization Suite', () => {
  let app: FastifyInstance;
  let testDb: Kysely<Database>;
  let mockIdp: MockIdentityProvider;

  let studentUserId: string;
  let studentToken: string;

  let adminUserId: string;
  let adminToken: string;

  let sampleReportId: string;
  let sampleMediaId: string;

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
      ALLOWED_CAMPUS_EMAIL_DOMAINS: 'campus.edu,student.campus.edu,amrita.edu',
    });

    app = await buildServer(config);
    await app.ready();

    // 5. Seed a Student User
    const regRes = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/register',
      payload: {
        email: 'student@student.campus.edu',
        password: 'Password123!',
        fullName: 'Test Student',
        studentIdNumber: 'STU-1001',
        academicDepartment: 'Computer Science',
      },
    });
    const regData = JSON.parse(regRes.body).data;
    studentUserId = regData.user.id;
    studentToken = regData.session.accessToken;

    // 6. Seed an Admin User
    adminUserId = generateUuidV7();
    await mockIdp.register({
      email: 'admin@campus.edu',
      password: 'AdminPassword123!',
    });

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

    const adminLoginRes = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/login',
      payload: {
        email: 'admin@campus.edu',
        password: 'AdminPassword123!',
      },
    });
    adminToken = JSON.parse(adminLoginRes.body).data.session.accessToken;

    // 7. Seed Sample Complaints / Reports
    const category = await testDb.selectFrom('issue_categories').select(['id', 'name']).executeTakeFirst();
    const priority = await testDb.selectFrom('issue_priorities').select(['id', 'name']).executeTakeFirst();
    const room = await testDb.selectFrom('rooms_areas').select(['id', 'name']).executeTakeFirst();

    sampleReportId = generateUuidV7();
    await testDb
      .insertInto('reports')
      .values({
        id: sampleReportId,
        tracking_number: 'TRK-2026-0001',
        reporter_id: studentUserId,
        category_id: category!.id,
        category_snapshot: category!.name,
        priority_id: priority!.id,
        priority_snapshot: priority!.name,
        room_area_id: room!.id,
        location_snapshot: 'Academic Block A - Room 101',
        title: 'Broken Wi-Fi in Block A',
        description: 'No connection since this morning',
        current_status: 'SUBMITTED',
      })
      .execute();

    // 8. Seed Sample Media Attachment
    sampleMediaId = generateUuidV7();
    await testDb
      .insertInto('report_media')
      .values({
        id: sampleMediaId,
        report_id: sampleReportId,
        uploader_id: studentUserId,
        storage_bucket: 'oncampus-media-mock',
        storage_key: `reports/${sampleReportId}/evidence.jpg`,
        original_file_name: 'broken_switch.jpg',
        mime_type: 'image/jpeg',
        file_size_bytes: 4096,
        upload_status: 'VERIFIED',
        quarantine_status: 'CLEAN',
        retention_status: 'ACTIVE',
      })
      .execute();
  });

  afterAll(async () => {
    await app.close();
    await closeDb();
  });

  // TEST C — STUDENT BLOCKED FROM ADMIN
  describe('Security & Role Protection', () => {
    it('rejects unauthenticated requests to /api/v1/admin/stats/overview with 401', async () => {
      const res = await app.inject({
        method: 'GET',
        url: '/api/v1/admin/stats/overview',
      });
      expect(res.statusCode).toBe(401);
    });

    it('rejects STUDENT requests to /api/v1/admin/stats/overview with 403 Forbidden', async () => {
      const res = await app.inject({
        method: 'GET',
        url: '/api/v1/admin/stats/overview',
        headers: {
          authorization: `Bearer ${studentToken}`,
        },
      });
      expect(res.statusCode).toBe(403);
      const body = res.json();
      expect(body.error.code).toBe('FORBIDDEN');
      expect(body.error.message).toContain('Required role: ADMIN');
    });

    it('rejects STUDENT requests to /api/v1/admin/reports with 403 Forbidden', async () => {
      const res = await app.inject({
        method: 'GET',
        url: '/api/v1/admin/reports',
        headers: {
          authorization: `Bearer ${studentToken}`,
        },
      });
      expect(res.statusCode).toBe(403);
    });

    it('rejects STUDENT requests to /api/v1/admin/users with 403 Forbidden', async () => {
      const res = await app.inject({
        method: 'GET',
        url: '/api/v1/admin/users',
        headers: {
          authorization: `Bearer ${studentToken}`,
        },
      });
      expect(res.statusCode).toBe(403);
    });
  });

  // TEST D — ADMIN ACCESS
  describe('Admin Dashboard Operations', () => {
    it('allows ADMIN to fetch overview statistics with real database metrics', async () => {
      const res = await app.inject({
        method: 'GET',
        url: '/api/v1/admin/stats/overview',
        headers: {
          authorization: `Bearer ${adminToken}`,
        },
      });

      expect(res.statusCode).toBe(200);
      const body = res.json();
      expect(body.data.metrics).toBeDefined();
      expect(body.data.metrics.totalComplaints).toBeGreaterThanOrEqual(1);
      expect(body.data.statusDistribution).toBeDefined();
      expect(body.data.chartData).toBeDefined();
      expect(body.data.recentComplaints.length).toBeGreaterThanOrEqual(1);
    });

    it('allows ADMIN to fetch analytics breakdown', async () => {
      const res = await app.inject({
        method: 'GET',
        url: '/api/v1/admin/stats/analytics',
        headers: {
          authorization: `Bearer ${adminToken}`,
        },
      });

      expect(res.statusCode).toBe(200);
      const body = res.json();
      expect(body.data.byCategory).toBeDefined();
      expect(body.data.byStatus).toBeDefined();
      expect(body.data.byPriority).toBeDefined();
    });

    it('allows ADMIN to query complaints list with search and filters', async () => {
      const res = await app.inject({
        method: 'GET',
        url: '/api/v1/admin/reports?search=Wi-Fi',
        headers: {
          authorization: `Bearer ${adminToken}`,
        },
      });

      expect(res.statusCode).toBe(200);
      const body = res.json();
      expect(body.data.length).toBeGreaterThanOrEqual(1);
      expect(body.data[0].title).toBe('Broken Wi-Fi in Block A');
    });

    it('allows ADMIN to view detailed complaint information', async () => {
      const res = await app.inject({
        method: 'GET',
        url: `/api/v1/admin/reports/${sampleReportId}`,
        headers: {
          authorization: `Bearer ${adminToken}`,
        },
      });

      expect(res.statusCode).toBe(200);
      const body = res.json();
      expect(body.data.id).toBe(sampleReportId);
      expect(body.data.reporterEmail).toBe('student@student.campus.edu');
      expect(body.data.media).toBeDefined();
      expect(body.data.media.length).toBe(1);
      expect(body.data.media[0].id).toBe(sampleMediaId);
      expect(body.data.media[0].originalFileName).toBe('broken_switch.jpg');
      expect(body.data.media[0].url).toBe(`/api/v1/media/${sampleMediaId}/content`);

      // Admin accesses the media content via the provided URL
      const mediaRes = await app.inject({
        method: 'GET',
        url: body.data.media[0].url,
        headers: {
          authorization: `Bearer ${adminToken}`,
        },
      });
      expect(mediaRes.statusCode).toBe(200);
    });

    it('allows ADMIN to update complaint status and add resolution notes', async () => {
      const res = await app.inject({
        method: 'PATCH',
        url: `/api/v1/admin/reports/${sampleReportId}/status`,
        headers: {
          authorization: `Bearer ${adminToken}`,
        },
        payload: {
          status: 'RESOLVED',
          notes: 'Router was restarted and firmware updated.',
        },
      });

      expect(res.statusCode).toBe(200);
      const body = res.json();
      expect(body.data.currentStatus).toBe('RESOLVED');

      // Verify the report was updated in DB
      const updated = await testDb
        .selectFrom('reports')
        .where('id', '=', sampleReportId)
        .selectAll()
        .executeTakeFirst();
      expect(updated?.current_status).toBe('RESOLVED');
      expect(updated?.resolved_at).not.toBeNull();
    });

    it('allows ADMIN to manage campus notices (CRUD)', async () => {
      // 1. Create Notice
      const createRes = await app.inject({
        method: 'POST',
        url: '/api/v1/admin/notices',
        headers: { authorization: `Bearer ${adminToken}` },
        payload: {
          title: 'Campus Maintenance Scheduled',
          content: 'Power maintenance this Sunday from 2 AM to 6 AM.',
          priority: 'NORMAL',
          targetAudience: 'ALL',
          isPinned: true,
        },
      });

      expect(createRes.statusCode).toBe(201);
      const noticeId = createRes.json().data.id;

      // 2. List Notices
      const listRes = await app.inject({
        method: 'GET',
        url: '/api/v1/admin/notices',
        headers: { authorization: `Bearer ${adminToken}` },
      });
      expect(listRes.statusCode).toBe(200);
      const notices = listRes.json().data;
      expect(notices.some((n: any) => n.id === noticeId)).toBe(true);

      // 3. Update Notice
      const updateRes = await app.inject({
        method: 'PATCH',
        url: `/api/v1/admin/notices/${noticeId}`,
        headers: { authorization: `Bearer ${adminToken}` },
        payload: { title: 'Updated: Campus Maintenance Notice' },
      });
      expect(updateRes.statusCode).toBe(200);

      // 4. Delete Notice
      const deleteRes = await app.inject({
        method: 'DELETE',
        url: `/api/v1/admin/notices/${noticeId}`,
        headers: { authorization: `Bearer ${adminToken}` },
      });
      expect(deleteRes.statusCode).toBe(200);
    });

    it('allows ADMIN to view application users and update user roles', async () => {
      const res = await app.inject({
        method: 'GET',
        url: '/api/v1/admin/users',
        headers: { authorization: `Bearer ${adminToken}` },
      });

      expect(res.statusCode).toBe(200);
      const users = res.json().data;
      expect(users.length).toBeGreaterThanOrEqual(2);
      expect(users.some((u: any) => u.email === 'admin@campus.edu' && u.role === 'ADMIN')).toBe(true);
      expect(users.some((u: any) => u.email === 'student@student.campus.edu' && u.role === 'STUDENT')).toBe(true);
    });

    it('prevents demoting the last active administrator', async () => {
      const res = await app.inject({
        method: 'PATCH',
        url: `/api/v1/admin/users/${adminUserId}/role`,
        headers: { authorization: `Bearer ${adminToken}` },
        payload: { role: 'STUDENT' },
      });

      expect(res.statusCode).toBe(400);
      expect(res.json().error.code).toBe('LAST_ADMIN_DEMOTION_FORBIDDEN');
    });
  });

  describe('Non-Amrita Admin Account & Student Signup Restriction Verification', () => {
    it('allows support.oncampus@gmail.com to be pre-provisioned and authenticated as ADMIN', async () => {
      const supportEmail = 'support.oncampus@gmail.com';
      const supportUserId = generateUuidV7();

      // 1. Pre-provision in users table (simulating db:set-admin command)
      await testDb
        .insertInto('users')
        .values({
          id: supportUserId,
          email: supportEmail,
          full_name: 'OnCampus Support Admin',
          role: 'ADMIN',
          is_active: true,
        })
        .execute();

      // 2. Mock registration in IDP (Supabase) without going through student signup
      await mockIdp.register({
        email: supportEmail,
        password: 'SecureAdminPassword123!',
      });

      // 3. Authenticate via /api/v1/auth/login
      const loginRes = await app.inject({
        method: 'POST',
        url: '/api/v1/auth/login',
        payload: {
          email: supportEmail,
          password: 'SecureAdminPassword123!',
        },
      });

      expect(loginRes.statusCode).toBe(200);
      const token = loginRes.json().data.session.accessToken;
      expect(token).toBeDefined();

      // 4. Verify /auth/me returns authentic ADMIN role
      const meRes = await app.inject({
        method: 'GET',
        url: '/api/v1/auth/me',
        headers: { authorization: `Bearer ${token}` },
      });

      expect(meRes.statusCode).toBe(200);
      const user = meRes.json().data.user;
      expect(user.email).toBe(supportEmail);
      expect(user.role).toBe('ADMIN');

      // 5. Verify access to /admin API succeeds
      const adminApiRes = await app.inject({
        method: 'GET',
        url: '/api/v1/admin/stats/overview',
        headers: { authorization: `Bearer ${token}` },
      });
      expect(adminApiRes.statusCode).toBe(200);
    });

    it('strictly enforces @am.students.amrita.edu domain restriction on student signup', async () => {
      // 1. Attempt student registration with arbitrary gmail address -> MUST FAIL
      const failRes = await app.inject({
        method: 'POST',
        url: '/api/v1/auth/register',
        payload: {
          email: 'random.student@gmail.com',
          password: 'Password123!',
          fullName: 'Random Person',
        },
      });

      expect(failRes.statusCode).toBe(409);
      expect(failRes.json().error.message).toContain('not authorized');

      // 2. Student registration with valid Amrita domain -> MUST SUCCEED
      const amritaEmail = 'cb.en.u4cse26001@amrita.edu';
      const successRes = await app.inject({
        method: 'POST',
        url: '/api/v1/auth/register',
        payload: {
          email: amritaEmail,
          password: 'Password123!',
          fullName: 'Amrita Student',
          studentIdNumber: 'CB.EN.U4CSE26001',
          academicDepartment: 'CSE',
        },
      });

      expect(successRes.statusCode).toBe(201);
      const studentData = successRes.json().data;
      expect(studentData.user.role).toBe('STUDENT');

      // 3. Verify Amrita student cannot access admin routes
      const studentToken = studentData.session.accessToken;
      const adminAttempt = await app.inject({
        method: 'GET',
        url: '/api/v1/admin/stats/overview',
        headers: { authorization: `Bearer ${studentToken}` },
      });
      expect(adminAttempt.statusCode).toBe(403);
    });

    it('rejects unprovisioned arbitrary Gmail users from gaining ADMIN or STUDENT status', async () => {
      const hackerEmail = 'arbitrary.hacker@gmail.com';

      // Register directly in mock IDP (simulating user who bypassed signup directly in Supabase)
      await mockIdp.register({
        email: hackerEmail,
        password: 'Password123!',
      });

      // Attempt to resolve token via /api/v1/auth/me using a forged or direct IDP token
      const session = await mockIdp.authenticate({
        email: hackerEmail,
        password: 'Password123!',
      });

      const meRes = await app.inject({
        method: 'GET',
        url: '/api/v1/auth/me',
        headers: { authorization: `Bearer ${session.accessToken}` },
      });

      // Must be rejected because domain is not allowed and user was not pre-provisioned
      expect(meRes.statusCode).toBe(401);
    });
  });
});

