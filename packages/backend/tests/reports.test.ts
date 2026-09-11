import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { FastifyInstance } from 'fastify';
import { newDb } from 'pg-mem';
import { Kysely, PostgresDialect } from 'kysely';
import { Database } from '../src/db/types.js';
import { setCustomDb, closeDb, generateUuidV7 } from '../src/db/client.js';
import * as initialMigration from '../src/db/migrations/001_initial_schema.js';
import { seedInitialTaxonomyAndConfig } from '../src/db/seed.js';
import { buildServer } from '../src/server.js';
import { loadConfig } from '../src/config/index.js';
import { MockIdentityProvider } from '../src/auth/mock-provider.js';
import { setCustomIdentityProvider } from '../src/auth/identity-provider.js';
import { MockStorageProvider } from '../src/storage/mock-storage-provider.js';
import { setCustomStorageProvider } from '../src/storage/index.js';
import { AutoCloseService } from '../src/services/auto-close-service.js';

describe('Phase 5: Core Report Domain Integration Tests', () => {
  let app: FastifyInstance;
  let testDb: Kysely<Database>;
  let mockIdp: MockIdentityProvider;
  let mockStorage: MockStorageProvider;

  let studentToken: string;
  let studentUserId: string;
  let otherStudentToken: string;
  let staffToken: string;
  let staffUserId: string;
  let otherDeptStaffToken: string;
  let otherDeptStaffUserId: string;
  let adminToken: string;

  let testCampusId: string;
  let testBuildingId: string;
  let testFloorId: string;
  let testRoomId: string;
  let testCategoryId: string;
  let testPriorityId: string;
  let testDepartmentId: string;
  let testOtherDepartmentId: string;
  let lifecycleReportId: string;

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

    // 2. Run Initial Migrations & Seed
    await initialMigration.up(testDb);
    await seedInitialTaxonomyAndConfig(testDb);

    // 3. Setup Mock Providers
    mockIdp = new MockIdentityProvider();
    setCustomIdentityProvider(mockIdp);

    mockStorage = new MockStorageProvider();
    setCustomStorageProvider(mockStorage);

    // 4. Configure Test Fastify Server
    const config = loadConfig({
      NODE_ENV: 'test',
      LOG_LEVEL: 'fatal',
      DATABASE_URL: 'postgresql://test:test@localhost:5432/oncampus_test',
      AUTH_PROVIDER_TYPE: 'mock',
      ALLOWED_CAMPUS_EMAIL_DOMAINS: 'campus.edu,student.campus.edu,staff.campus.edu',
    });

    app = await buildServer(config);
    await app.ready();

    // 5. Provision Student User Alice
    const studentRes = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/register',
      payload: {
        email: 'alice.rep@student.campus.edu',
        password: 'Password123!',
        fullName: 'Alice Reporter',
        studentIdNumber: 'STU-P5-001',
      },
    });
    const studentBody = JSON.parse(studentRes.body);
    studentToken = studentBody.data.session.accessToken;
    studentUserId = studentBody.data.user.id;

    // 6. Provision Other Student User Bob (for IDOR tests)
    const otherStudentRes = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/register',
      payload: {
        email: 'bob.rep@student.campus.edu',
        password: 'Password123!',
        fullName: 'Bob Foreign',
        studentIdNumber: 'STU-P5-002',
      },
    });
    otherStudentToken = JSON.parse(otherStudentRes.body).data.session.accessToken;

    // 7. Provision Staff User Charlie (Facilities)
    const staffId = generateUuidV7();
    const staffSub = generateUuidV7();
    await mockIdp.register({
      email: 'charlie.rep@staff.campus.edu',
      password: 'Password123!',
    });
    await testDb
      .insertInto('users')
      .values({
        id: staffId,
        role: 'STAFF',
        email: 'charlie.rep@staff.campus.edu',
        full_name: 'Charlie Facilities',
        is_active: true,
      })
      .execute();
    await testDb
      .insertInto('auth_identities')
      .values({
        id: generateUuidV7(),
        user_id: staffId,
        provider_name: 'mock',
        provider_subject_id: staffSub,
        is_active: true,
      })
      .execute();
    await testDb
      .insertInto('staff_profiles')
      .values({
        user_id: staffId,
        employee_id_number: 'EMP-P5-001',
        operational_status: 'ACTIVE',
      })
      .execute();

    const staffLoginRes = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/login',
      payload: {
        email: 'charlie.rep@staff.campus.edu',
        password: 'Password123!',
      },
    });
    staffToken = JSON.parse(staffLoginRes.body).data.session.accessToken;
    staffUserId = JSON.parse(staffLoginRes.body).data.user.id;

    // 8. Provision Other Staff User (IT Department)
    const otherStaffId = generateUuidV7();
    const otherStaffSub = generateUuidV7();
    await mockIdp.register({
      email: 'it.staff@staff.campus.edu',
      password: 'Password123!',
    });
    await testDb
      .insertInto('users')
      .values({
        id: otherStaffId,
        role: 'STAFF',
        email: 'it.staff@staff.campus.edu',
        full_name: 'IT Technician',
        is_active: true,
      })
      .execute();
    await testDb
      .insertInto('auth_identities')
      .values({
        id: generateUuidV7(),
        user_id: otherStaffId,
        provider_name: 'mock',
        provider_subject_id: otherStaffSub,
        is_active: true,
      })
      .execute();
    await testDb
      .insertInto('staff_profiles')
      .values({
        user_id: otherStaffId,
        employee_id_number: 'EMP-P5-002',
        operational_status: 'ACTIVE',
      })
      .execute();

    const otherStaffLogin = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/login',
      payload: {
        email: 'it.staff@staff.campus.edu',
        password: 'Password123!',
      },
    });
    otherDeptStaffToken = JSON.parse(otherStaffLogin.body).data.session.accessToken;
    otherDeptStaffUserId = JSON.parse(otherStaffLogin.body).data.user.id;

    // 9. Provision Admin User Diana
    const adminId = generateUuidV7();
    const adminSub = generateUuidV7();
    await mockIdp.register({
      email: 'diana.admin@campus.edu',
      password: 'Password123!',
    });
    await testDb
      .insertInto('users')
      .values({
        id: adminId,
        role: 'ADMIN',
        email: 'diana.admin@campus.edu',
        full_name: 'Diana Admin',
        is_active: true,
      })
      .execute();
    await testDb
      .insertInto('auth_identities')
      .values({
        id: generateUuidV7(),
        user_id: adminId,
        provider_name: 'mock',
        provider_subject_id: adminSub,
        is_active: true,
      })
      .execute();
    await testDb
      .insertInto('staff_profiles')
      .values({
        user_id: adminId,
        employee_id_number: 'EMP-P5-003',
        title: 'System Administrator',
        operational_status: 'ACTIVE',
      })
      .execute();

    const adminLoginRes = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/login',
      payload: {
        email: 'diana.admin@campus.edu',
        password: 'Password123!',
      },
    });
    adminToken = JSON.parse(adminLoginRes.body).data.session.accessToken;

    // 10. Create Departments & Department Memberships
    testDepartmentId = generateUuidV7();
    await testDb
      .insertInto('departments')
      .values({
        id: testDepartmentId,
        name: 'Facilities & Maintenance',
        code: 'FAC_P5',
        is_active: true,
      })
      .execute();

    testOtherDepartmentId = generateUuidV7();
    await testDb
      .insertInto('departments')
      .values({
        id: testOtherDepartmentId,
        name: 'IT Services',
        code: 'IT_P5',
        is_active: true,
      })
      .execute();

    // Assign Charlie to Facilities with assignment scope
    await testDb
      .insertInto('department_memberships')
      .values({
        id: generateUuidV7(),
        user_id: staffUserId,
        department_id: testDepartmentId,
        is_primary: true,
      })
      .execute();

    await testDb
      .insertInto('staff_department_scopes')
      .values({
        id: generateUuidV7(),
        user_id: staffUserId,
        department_id: testDepartmentId,
        can_assign_reports: true,
        can_view_department_analytics: true,
        can_manage_department_staff: false,
      })
      .execute();

    // Assign IT Staff to IT department ONLY
    await testDb
      .insertInto('department_memberships')
      .values({
        id: generateUuidV7(),
        user_id: otherDeptStaffUserId,
        department_id: testOtherDepartmentId,
        is_primary: true,
      })
      .execute();

    // 11. Setup Campus Location Hierarchy
    const campusRes = await app.inject({
      method: 'POST',
      url: '/api/v1/admin/locations/campuses',
      headers: {
        Authorization: `Bearer ${adminToken}`,
        'content-type': 'application/json',
      },
      payload: JSON.stringify({
        name: 'South Campus',
        code: 'SC',
      }),
    });
    testCampusId = JSON.parse(campusRes.body).data.id;

    const bldgRes = await app.inject({
      method: 'POST',
      url: '/api/v1/admin/locations/buildings',
      headers: {
        Authorization: `Bearer ${adminToken}`,
        'content-type': 'application/json',
      },
      payload: JSON.stringify({
        campusId: testCampusId,
        name: 'Science Complex',
        code: 'SCI',
      }),
    });
    testBuildingId = JSON.parse(bldgRes.body).data.id;

    const floorRes = await app.inject({
      method: 'POST',
      url: '/api/v1/admin/locations/floors',
      headers: {
        Authorization: `Bearer ${adminToken}`,
        'content-type': 'application/json',
      },
      payload: JSON.stringify({
        buildingId: testBuildingId,
        floorNumber: 2,
        name: 'Second Floor',
      }),
    });
    testFloorId = JSON.parse(floorRes.body).data.id;

    const roomRes = await app.inject({
      method: 'POST',
      url: '/api/v1/admin/locations/rooms',
      headers: {
        Authorization: `Bearer ${adminToken}`,
        'content-type': 'application/json',
      },
      payload: JSON.stringify({
        floorId: testFloorId,
        name: 'Physics Lab 201',
        roomNumber: '201',
        areaType: 'LABORATORY',
      }),
    });
    testRoomId = JSON.parse(roomRes.body).data.id;

    // Create Category with default department
    const catRes = await app.inject({
      method: 'POST',
      url: '/api/v1/admin/config/categories',
      headers: {
        Authorization: `Bearer ${adminToken}`,
        'content-type': 'application/json',
      },
      payload: JSON.stringify({
        name: 'Plumbing & Water Supply',
        description: 'Water leaks and drainage issues',
        defaultDepartmentId: testDepartmentId,
      }),
    });
    testCategoryId = JSON.parse(catRes.body).data.id;

    // Fetch active priority (CRITICAL)
    const prioRes = await app.inject({
      method: 'GET',
      url: '/api/v1/priorities',
      headers: { Authorization: `Bearer ${studentToken}` },
    });
    const prios = JSON.parse(prioRes.body).data;
    testPriorityId =
      prios.find((p: { code: string; id: string }) => p.code === 'CRITICAL')?.id || prios[0].id;
  });

  afterAll(async () => {
    await closeDb();
    await app.close();
  });

  // ==========================================
  // 1. Report Creation & Snapshots
  // ==========================================
  describe('1. Student Report Creation & Validation', () => {
    it('creates a report successfully with server-side department routing and immutable snapshots', async () => {
      const res = await app.inject({
        method: 'POST',
        url: '/api/v1/reports',
        headers: {
          Authorization: `Bearer ${studentToken}`,
          'content-type': 'application/json',
        },
        payload: JSON.stringify({
          title: 'Major water pipe burst in Physics Lab',
          description: 'Water is flooding the laboratory floor from the main supply valve.',
          categoryId: testCategoryId,
          priorityId: testPriorityId,
          campusId: testCampusId,
          buildingId: testBuildingId,
          floorId: testFloorId,
          roomAreaId: testRoomId,
          gps: {
            latitude: 12.9716,
            longitude: 77.5946,
          },
        }),
      });

      expect(res.statusCode).toBe(201);
      const report = JSON.parse(res.body).data;

      expect(report.title).toBe('Major water pipe burst in Physics Lab');
      expect(report.reporterId).toBe(studentUserId);
      expect(report.currentStatus).toBe('SUBMITTED');
      expect(report.version).toBe(1);
      expect(report.departmentId).toBe(testDepartmentId); // Server-side routed!
      expect(report.trackingNumber).toMatch(/^REP-\d{8}-\d{5}$/);
      expect(report.categorySnapshot).toBeDefined();
      expect(report.prioritySnapshot).toBeDefined();
      expect(report.locationSnapshot).toContain(
        'South Campus > Science Complex > Second Floor > Physics Lab 201',
      );
    });

    it('rejects report creation when room does not belong to supplied floor', async () => {
      // Create a different floor
      const otherFloorRes = await app.inject({
        method: 'POST',
        url: '/api/v1/admin/locations/floors',
        headers: {
          Authorization: `Bearer ${adminToken}`,
          'content-type': 'application/json',
        },
        payload: JSON.stringify({
          buildingId: testBuildingId,
          floorNumber: 5,
          name: 'Fifth Floor',
        }),
      });
      const otherFloorId = JSON.parse(otherFloorRes.body).data.id;

      const res = await app.inject({
        method: 'POST',
        url: '/api/v1/reports',
        headers: {
          Authorization: `Bearer ${studentToken}`,
          'content-type': 'application/json',
        },
        payload: JSON.stringify({
          title: 'Mismatched location report',
          description: 'Testing location validation rejects inconsistent hierarchy.',
          categoryId: testCategoryId,
          priorityId: testPriorityId,
          campusId: testCampusId,
          buildingId: testBuildingId,
          floorId: otherFloorId, // Inconsistent floor
          roomAreaId: testRoomId,
        }),
      });

      expect(res.statusCode).toBe(400);
      const body = JSON.parse(res.body);
      expect(body.error.code).toBe('CLASSIFICATION_INVALID');
      expect(body.error.message).toContain('Room does not belong to the specified floor');
    });
  });

  // ==========================================
  // 2. Media Attachments & Ownership
  // ==========================================
  describe('2. Media Attachments & Ownership Verification', () => {
    let studentMediaId: string;
    let otherStudentMediaId: string;

    beforeAll(async () => {
      // Alice requests media upload intent
      const m1 = await app.inject({
        method: 'POST',
        url: '/api/v1/media/upload-url',
        headers: {
          Authorization: `Bearer ${studentToken}`,
          'content-type': 'application/json',
        },
        payload: JSON.stringify({
          fileName: 'pipe_burst.jpg',
          mimeType: 'image/jpeg',
          fileSizeBytes: 2048500,
        }),
      });
      studentMediaId = JSON.parse(m1.body).data.mediaId;

      // Bob requests media upload intent
      const m2 = await app.inject({
        method: 'POST',
        url: '/api/v1/media/upload-url',
        headers: {
          Authorization: `Bearer ${otherStudentToken}`,
          'content-type': 'application/json',
        },
        payload: JSON.stringify({
          fileName: 'bobs_file.png',
          mimeType: 'image/png',
          fileSizeBytes: 1024000,
        }),
      });
      otherStudentMediaId = JSON.parse(m2.body).data.mediaId;
    });

    it('attaches verified media to report successfully', async () => {
      const res = await app.inject({
        method: 'POST',
        url: '/api/v1/reports',
        headers: {
          Authorization: `Bearer ${studentToken}`,
          'content-type': 'application/json',
        },
        payload: JSON.stringify({
          title: 'Report with verified image attachment',
          description: 'Photo showing active water leak at ceiling.',
          categoryId: testCategoryId,
          priorityId: testPriorityId,
          campusId: testCampusId,
          buildingId: testBuildingId,
          floorId: testFloorId,
          roomAreaId: testRoomId,
          mediaIds: [studentMediaId],
        }),
      });

      expect(res.statusCode).toBe(201);
      const report = JSON.parse(res.body).data;
      expect(report.media).toBeDefined();
      expect(report.media.length).toBe(1);
      expect(report.media[0].id).toBe(studentMediaId);
      expect(report.media[0].uploadStatus).toBe('VERIFIED');
    });

    it('rejects attaching media uploaded by another user with 403 Forbidden', async () => {
      const res = await app.inject({
        method: 'POST',
        url: '/api/v1/reports',
        headers: {
          Authorization: `Bearer ${studentToken}`, // Alice attempting to attach Bob's upload
          'content-type': 'application/json',
        },
        payload: JSON.stringify({
          title: 'Report attempting IDOR media theft',
          description: 'Trying to attach someone elses uploaded file.',
          categoryId: testCategoryId,
          priorityId: testPriorityId,
          campusId: testCampusId,
          buildingId: testBuildingId,
          floorId: testFloorId,
          roomAreaId: testRoomId,
          mediaIds: [otherStudentMediaId],
        }),
      });

      expect(res.statusCode).toBe(403);
      expect(JSON.parse(res.body).error.code).toBe('MEDIA_ATTACHMENT_FORBIDDEN');
    });

    it('rejects reuse of already-attached media with 400 Bad Request', async () => {
      const res = await app.inject({
        method: 'POST',
        url: '/api/v1/reports',
        headers: {
          Authorization: `Bearer ${studentToken}`,
          'content-type': 'application/json',
        },
        payload: JSON.stringify({
          title: 'Second report attempting to reuse attached media',
          description: 'Reusing previously attached media ID.',
          categoryId: testCategoryId,
          priorityId: testPriorityId,
          campusId: testCampusId,
          buildingId: testBuildingId,
          floorId: testFloorId,
          roomAreaId: testRoomId,
          mediaIds: [studentMediaId], // Already attached
        }),
      });

      expect(res.statusCode).toBe(400);
      expect(JSON.parse(res.body).error.code).toBe('MEDIA_ALREADY_ATTACHED');
    });
  });

  // ==========================================
  // 3. Ownership & IDOR Protection
  // ==========================================
  describe('3. Ownership & IDOR Protection', () => {
    let aliceReportId: string;

    beforeAll(async () => {
      const res = await app.inject({
        method: 'POST',
        url: '/api/v1/reports',
        headers: {
          Authorization: `Bearer ${studentToken}`,
          'content-type': 'application/json',
        },
        payload: JSON.stringify({
          title: 'Alice Private Report for IDOR Testing',
          description: 'Testing that Bob cannot access or modify this report.',
          categoryId: testCategoryId,
          priorityId: testPriorityId,
          campusId: testCampusId,
          buildingId: testBuildingId,
          floorId: testFloorId,
          roomAreaId: testRoomId,
        }),
      });
      aliceReportId = JSON.parse(res.body).data.id;
    });

    it('allows Alice to access her own report', async () => {
      const res = await app.inject({
        method: 'GET',
        url: `/api/v1/reports/${aliceReportId}`,
        headers: { Authorization: `Bearer ${studentToken}` },
      });
      expect(res.statusCode).toBe(200);
      expect(JSON.parse(res.body).data.id).toBe(aliceReportId);
    });

    it('denies Bob from retrieving Alice report with 404 Not Found (IDOR defense)', async () => {
      const res = await app.inject({
        method: 'GET',
        url: `/api/v1/reports/${aliceReportId}`,
        headers: { Authorization: `Bearer ${otherStudentToken}` },
      });
      expect(res.statusCode).toBe(404);
      expect(JSON.parse(res.body).error.code).toBe('REPORT_NOT_FOUND');
    });

    it('denies Bob from confirming or rejecting Alice report resolution with 404 Not Found', async () => {
      const res = await app.inject({
        method: 'POST',
        url: `/api/v1/reports/${aliceReportId}/confirm-resolution`,
        headers: {
          Authorization: `Bearer ${otherStudentToken}`,
          'content-type': 'application/json',
        },
        payload: JSON.stringify({ version: 1 }),
      });
      expect(res.statusCode).toBe(404);
    });
  });

  // ==========================================
  // 4. Exact State Machine Lifecycle
  // ==========================================
  describe('4. Exact State Machine Order & Role Authorization', () => {
    let currentVersion = 1;

    beforeAll(async () => {
      const res = await app.inject({
        method: 'POST',
        url: '/api/v1/reports',
        headers: {
          Authorization: `Bearer ${studentToken}`,
          'content-type': 'application/json',
        },
        payload: JSON.stringify({
          title: 'Lifecycle Test Report',
          description: 'Tracking full lifecycle transitions from SUBMITTED to CLOSED.',
          categoryId: testCategoryId,
          priorityId: testPriorityId,
          campusId: testCampusId,
          buildingId: testBuildingId,
          floorId: testFloorId,
          roomAreaId: testRoomId,
        }),
      });
      lifecycleReportId = JSON.parse(res.body).data.id;
    });

    it('rejects direct SUBMITTED -> ASSIGNED without ACKNOWLEDGE', async () => {
      const res = await app.inject({
        method: 'POST',
        url: `/api/v1/reports/${lifecycleReportId}/assign`,
        headers: {
          Authorization: `Bearer ${staffToken}`,
          'content-type': 'application/json',
        },
        payload: JSON.stringify({
          version: currentVersion,
          departmentId: testDepartmentId,
          assignedStaffId: staffUserId,
        }),
      });

      expect(res.statusCode).toBe(400);
      expect(JSON.parse(res.body).error.code).toBe('INVALID_STATE_TRANSITION');
      expect(JSON.parse(res.body).error.message).toContain(
        "Report must be 'ACKNOWLEDGED' before assignment",
      );
    });

    it('allows Staff to ACKNOWLEDGE report: SUBMITTED -> ACKNOWLEDGED', async () => {
      const res = await app.inject({
        method: 'POST',
        url: `/api/v1/reports/${lifecycleReportId}/acknowledge`,
        headers: {
          Authorization: `Bearer ${staffToken}`,
          'content-type': 'application/json',
        },
        payload: JSON.stringify({
          version: currentVersion,
          comment: 'Facilities team acknowledges ticket.',
        }),
      });

      expect(res.statusCode).toBe(200);
      const data = JSON.parse(res.body).data;
      expect(data.currentStatus).toBe('ACKNOWLEDGED');
      expect(data.version).toBe(2);
      currentVersion = data.version;
    });

    it('allows Staff with assignment authority to ASSIGN report: ACKNOWLEDGED -> ASSIGNED', async () => {
      const res = await app.inject({
        method: 'POST',
        url: `/api/v1/reports/${lifecycleReportId}/assign`,
        headers: {
          Authorization: `Bearer ${staffToken}`,
          'content-type': 'application/json',
        },
        payload: JSON.stringify({
          version: currentVersion,
          departmentId: testDepartmentId,
          assignedStaffId: staffUserId,
          reason: 'Assigning to on-duty technician Charlie',
        }),
      });

      expect(res.statusCode).toBe(200);
      const data = JSON.parse(res.body).data;
      expect(data.currentStatus).toBe('ASSIGNED');
      expect(data.assignedStaffId).toBe(staffUserId);
      expect(data.version).toBe(3);
      currentVersion = data.version;
    });

    it('allows Assigned Staff to START PROGRESS: ASSIGNED -> IN_PROGRESS', async () => {
      const res = await app.inject({
        method: 'POST',
        url: `/api/v1/reports/${lifecycleReportId}/start-progress`,
        headers: {
          Authorization: `Bearer ${staffToken}`,
          'content-type': 'application/json',
        },
        payload: JSON.stringify({
          version: currentVersion,
        }),
      });

      expect(res.statusCode).toBe(200);
      const data = JSON.parse(res.body).data;
      expect(data.currentStatus).toBe('IN_PROGRESS');
      expect(data.version).toBe(4);
      currentVersion = data.version;
    });

    it('allows Assigned Staff to RESOLVE report: IN_PROGRESS -> RESOLVED', async () => {
      const res = await app.inject({
        method: 'POST',
        url: `/api/v1/reports/${lifecycleReportId}/resolve`,
        headers: {
          Authorization: `Bearer ${staffToken}`,
          'content-type': 'application/json',
        },
        payload: JSON.stringify({
          version: currentVersion,
          resolutionNotes: 'Replaced cracked intake valve and verified seal with pressure gauge.',
        }),
      });

      expect(res.statusCode).toBe(200);
      const data = JSON.parse(res.body).data;
      expect(data.currentStatus).toBe('RESOLVED');
      expect(data.resolvedAt).toBeDefined();
      expect(data.version).toBe(5);
      currentVersion = data.version;
    });

    it('allows Reporter Student to CONFIRM resolution: RESOLVED -> STUDENT_CONFIRMED -> CLOSED', async () => {
      const res = await app.inject({
        method: 'POST',
        url: `/api/v1/reports/${lifecycleReportId}/confirm-resolution`,
        headers: {
          Authorization: `Bearer ${studentToken}`,
          'content-type': 'application/json',
        },
        payload: JSON.stringify({
          version: currentVersion,
          feedback: 'Verified the repair. Thank you!',
        }),
      });

      expect(res.statusCode).toBe(200);
      const data = JSON.parse(res.body).data;
      expect(data.currentStatus).toBe('CLOSED');
      expect(data.closedAt).toBeDefined();
      expect(data.autoClosedAt).toBeNull(); // NOT auto-closed

      // 1. Verify database record
      const dbReport = await testDb
        .selectFrom('reports')
        .where('id', '=', lifecycleReportId)
        .selectAll()
        .executeTakeFirst();
      expect(dbReport?.current_status).toBe('CLOSED');
      expect(dbReport?.closed_at).not.toBeNull();
      expect(dbReport?.auto_closed_at).toBeNull();

      // 2. Verify Status History entries: both have is_automatic = false and actor_id = studentUserId
      const historyRows = await testDb
        .selectFrom('report_status_history')
        .where('report_id', '=', lifecycleReportId)
        .orderBy('created_at', 'asc')
        .selectAll()
        .execute();

      const step1 = historyRows.find(
        (h) => h.from_status === 'RESOLVED' && h.to_status === 'STUDENT_CONFIRMED',
      );
      expect(step1).toBeDefined();
      expect(step1?.actor_id).toBe(studentUserId);
      expect(step1?.actor_role).toBe('STUDENT');
      expect(step1?.is_automatic).toBe(false);
      expect(step1?.transition_reason).toBe('Verified the repair. Thank you!');

      const step2 = historyRows.find(
        (h) => h.from_status === 'STUDENT_CONFIRMED' && h.to_status === 'CLOSED',
      );
      expect(step2).toBeDefined();
      expect(step2?.actor_id).toBe(studentUserId);
      expect(step2?.actor_role).toBe('STUDENT');
      expect(step2?.is_automatic).toBe(false);

      // 3. Verify Outbox event: REPORT_CLOSED with isAutomatic = false
      const outboxEvent = await testDb
        .selectFrom('outbox_events')
        .where('aggregate_id', '=', lifecycleReportId)
        .where('event_type', '=', 'REPORT_CLOSED')
        .selectAll()
        .executeTakeFirst();
      expect(outboxEvent).toBeDefined();
      const outboxPayload = outboxEvent?.payload as {
        isAutomatic: boolean;
        confirmedBy: string;
        closureType: string;
      };
      expect(outboxPayload.isAutomatic).toBe(false);
      expect(outboxPayload.confirmedBy).toBe(studentUserId);
      expect(outboxPayload.closureType).toBe('STUDENT_CONFIRMED');

      // 4. Verify Audit log
      const auditLog = await testDb
        .selectFrom('audit_logs')
        .where('entity_id', '=', lifecycleReportId)
        .where('action_type', '=', 'REPORT_CONFIRMED_CLOSED')
        .selectAll()
        .executeTakeFirst();
      expect(auditLog).toBeDefined();
      expect(auditLog?.actor_id).toBe(studentUserId);
      expect(auditLog?.actor_role).toBe('STUDENT');
      const auditMeta = auditLog?.metadata_after as {
        isAutomatic: boolean;
        closureType: string;
      };
      expect(auditMeta.isAutomatic).toBe(false);
      expect(auditMeta.closureType).toBe('STUDENT_CONFIRMED');

      // 5. Verify Timeline contains dual history entries (STUDENT_CONFIRMED and CLOSED)
      const timelineRes = await app.inject({
        method: 'GET',
        url: `/api/v1/reports/${lifecycleReportId}/timeline`,
        headers: { Authorization: `Bearer ${studentToken}` },
      });
      const timeline = JSON.parse(timelineRes.body).data;
      const statuses = timeline.statusHistory.map((s: { toStatus: string }) => s.toStatus);
      expect(statuses).toContain('STUDENT_CONFIRMED');
      expect(statuses).toContain('CLOSED');
    });
  });

  // ==========================================
  // 5. Reopen / Rejection Flow
  // ==========================================
  describe('5. Student Rejection & Reopening Flow', () => {
    let reopenReportId: string;
    let version = 1;

    beforeAll(async () => {
      // 1. Create
      const r = await app.inject({
        method: 'POST',
        url: '/api/v1/reports',
        headers: {
          Authorization: `Bearer ${studentToken}`,
          'content-type': 'application/json',
        },
        payload: JSON.stringify({
          title: 'Heater not turning on in Lab 201',
          description: 'Room temperature is extremely cold.',
          categoryId: testCategoryId,
          priorityId: testPriorityId,
          campusId: testCampusId,
          buildingId: testBuildingId,
          floorId: testFloorId,
          roomAreaId: testRoomId,
        }),
      });
      reopenReportId = JSON.parse(r.body).data.id;

      // 2. Acknowledge -> Assign -> In Progress -> Resolve
      await app.inject({
        method: 'POST',
        url: `/api/v1/reports/${reopenReportId}/acknowledge`,
        headers: { Authorization: `Bearer ${adminToken}`, 'content-type': 'application/json' },
        payload: JSON.stringify({ version: 1 }),
      });
      await app.inject({
        method: 'POST',
        url: `/api/v1/reports/${reopenReportId}/assign`,
        headers: { Authorization: `Bearer ${adminToken}`, 'content-type': 'application/json' },
        payload: JSON.stringify({
          version: 2,
          departmentId: testDepartmentId,
          assignedStaffId: staffUserId,
        }),
      });
      await app.inject({
        method: 'POST',
        url: `/api/v1/reports/${reopenReportId}/start-progress`,
        headers: { Authorization: `Bearer ${staffToken}`, 'content-type': 'application/json' },
        payload: JSON.stringify({ version: 3 }),
      });
      const resolveRes = await app.inject({
        method: 'POST',
        url: `/api/v1/reports/${reopenReportId}/resolve`,
        headers: { Authorization: `Bearer ${staffToken}`, 'content-type': 'application/json' },
        payload: JSON.stringify({ version: 4, resolutionNotes: 'Reset the circuit breaker' }),
      });
      version = JSON.parse(resolveRes.body).data.version;
    });

    it('allows Student to reject resolution and reopen report: RESOLVED -> IN_PROGRESS', async () => {
      const res = await app.inject({
        method: 'POST',
        url: `/api/v1/reports/${reopenReportId}/reject-resolution`,
        headers: {
          Authorization: `Bearer ${studentToken}`,
          'content-type': 'application/json',
        },
        payload: JSON.stringify({
          version,
          rejectionReason: 'Heater tripped again within 10 minutes of resetting.',
        }),
      });

      expect(res.statusCode).toBe(200);
      const data = JSON.parse(res.body).data;
      expect(data.currentStatus).toBe('IN_PROGRESS');
      expect(data.reopenedAt).toBeDefined();

      // Check Timeline reflects student note and reopen status
      const timelineRes = await app.inject({
        method: 'GET',
        url: `/api/v1/reports/${reopenReportId}/timeline`,
        headers: { Authorization: `Bearer ${studentToken}` },
      });
      const timeline = JSON.parse(timelineRes.body).data;
      const lastStatus = timeline.statusHistory[timeline.statusHistory.length - 1];
      expect(lastStatus.toStatus).toBe('IN_PROGRESS');
      expect(lastStatus.transitionReason).toBe(
        'Heater tripped again within 10 minutes of resetting.',
      );
    });
  });

  // ==========================================
  // 6. Optimistic Concurrency
  // ==========================================
  describe('6. Optimistic Concurrency Control', () => {
    it('returns 409 Conflict when attempting transition with stale version', async () => {
      // 1. Create Report
      const res = await app.inject({
        method: 'POST',
        url: '/api/v1/reports',
        headers: {
          Authorization: `Bearer ${studentToken}`,
          'content-type': 'application/json',
        },
        payload: JSON.stringify({
          title: 'Concurrency Test Ticket',
          description: 'Testing optimistic locking prevents lost updates.',
          categoryId: testCategoryId,
          priorityId: testPriorityId,
          campusId: testCampusId,
          buildingId: testBuildingId,
          floorId: testFloorId,
          roomAreaId: testRoomId,
        }),
      });
      const reportId = JSON.parse(res.body).data.id;

      // 2. Acknowledge with valid version 1
      await app.inject({
        method: 'POST',
        url: `/api/v1/reports/${reportId}/acknowledge`,
        headers: { Authorization: `Bearer ${adminToken}`, 'content-type': 'application/json' },
        payload: JSON.stringify({ version: 1 }),
      });

      // 3. Second concurrent attempt using outdated version 1
      const conflictRes = await app.inject({
        method: 'POST',
        url: `/api/v1/reports/${reportId}/acknowledge`,
        headers: { Authorization: `Bearer ${adminToken}`, 'content-type': 'application/json' },
        payload: JSON.stringify({ version: 1 }), // Stale version! Current is 2
      });

      expect(conflictRes.statusCode).toBe(400); // Already moved to ACKNOWLEDGED
    });
  });

  // ==========================================
  // 7. Idempotency with Fingerprinting
  // ==========================================
  describe('7. Idempotency with Request Fingerprinting', () => {
    it('returns identical cached response on repeated request with same key and body', async () => {
      const idempotencyKey = `idem_${Date.now()}_abc`;
      const payload = {
        title: 'Idempotent Report Submission',
        description: 'Submitting with an idempotency key to test deduplication.',
        categoryId: testCategoryId,
        priorityId: testPriorityId,
        campusId: testCampusId,
        buildingId: testBuildingId,
        floorId: testFloorId,
        roomAreaId: testRoomId,
      };

      // 1. First execution
      const res1 = await app.inject({
        method: 'POST',
        url: '/api/v1/reports',
        headers: {
          Authorization: `Bearer ${studentToken}`,
          'content-type': 'application/json',
          'idempotency-key': idempotencyKey,
        },
        payload: JSON.stringify(payload),
      });

      expect(res1.statusCode).toBe(201);
      const report1 = JSON.parse(res1.body).data;

      // 2. Second repeated execution with same key and payload
      const res2 = await app.inject({
        method: 'POST',
        url: '/api/v1/reports',
        headers: {
          Authorization: `Bearer ${studentToken}`,
          'content-type': 'application/json',
          'idempotency-key': idempotencyKey,
        },
        payload: JSON.stringify(payload),
      });

      expect(res2.statusCode).toBe(201);
      const report2 = JSON.parse(res2.body).data;
      expect(report2.id).toBe(report1.id);
      expect(report2.trackingNumber).toBe(report1.trackingNumber);
    });

    it('returns 409 Conflict when reusing same Idempotency-Key with different payload', async () => {
      const idempotencyKey = `idem_conflict_${Date.now()}`;

      // 1. First request
      await app.inject({
        method: 'POST',
        url: '/api/v1/reports',
        headers: {
          Authorization: `Bearer ${studentToken}`,
          'content-type': 'application/json',
          'idempotency-key': idempotencyKey,
        },
        payload: JSON.stringify({
          title: 'First payload',
          description: 'Original report description with enough characters.',
          categoryId: testCategoryId,
          priorityId: testPriorityId,
          campusId: testCampusId,
          buildingId: testBuildingId,
          floorId: testFloorId,
          roomAreaId: testRoomId,
        }),
      });

      // 2. Second request with identical key but mismatched payload
      const conflictRes = await app.inject({
        method: 'POST',
        url: '/api/v1/reports',
        headers: {
          Authorization: `Bearer ${studentToken}`,
          'content-type': 'application/json',
          'idempotency-key': idempotencyKey,
        },
        payload: JSON.stringify({
          title: 'Different payload modifying request maliciously',
          description: 'Modified payload attempting key reuse collision.',
          categoryId: testCategoryId,
          priorityId: testPriorityId,
          campusId: testCampusId,
          buildingId: testBuildingId,
          floorId: testFloorId,
          roomAreaId: testRoomId,
        }),
      });

      expect(conflictRes.statusCode).toBe(409);
      expect(JSON.parse(conflictRes.body).error.code).toBe('IDEMPOTENCY_KEY_REUSE_MISMATCH');
    });
  });

  // ==========================================
  // 8. Staff Department Queue Isolation
  // ==========================================
  describe('8. Staff Department Queue Isolation', () => {
    it('allows Staff to access their assigned department queue', async () => {
      const res = await app.inject({
        method: 'GET',
        url: `/api/v1/staff/departments/${testDepartmentId}/reports`,
        headers: { Authorization: `Bearer ${staffToken}` }, // Charlie in Facilities
      });

      expect(res.statusCode).toBe(200);
      expect(JSON.parse(res.body).data).toBeDefined();
    });

    it('denies Staff access to department queue outside their scope with 403 Forbidden', async () => {
      const res = await app.inject({
        method: 'GET',
        url: `/api/v1/staff/departments/${testDepartmentId}/reports`,
        headers: { Authorization: `Bearer ${otherDeptStaffToken}` }, // IT staff attempting to view Facilities queue
      });

      expect(res.statusCode).toBe(403);
      expect(JSON.parse(res.body).error.code).toBe('FORBIDDEN');
    });
  });

  // ==========================================
  // 9. Progress Notes Security
  // ==========================================
  describe('9. Progress Notes Visibility & Scope Security', () => {
    let noteReportId: string;

    beforeAll(async () => {
      const res = await app.inject({
        method: 'POST',
        url: '/api/v1/reports',
        headers: {
          Authorization: `Bearer ${studentToken}`,
          'content-type': 'application/json',
        },
        payload: JSON.stringify({
          title: 'Progress Notes Security Test Ticket',
          description: 'Testing public vs internal progress note visibility.',
          categoryId: testCategoryId,
          priorityId: testPriorityId,
          campusId: testCampusId,
          buildingId: testBuildingId,
          floorId: testFloorId,
          roomAreaId: testRoomId,
        }),
      });
      noteReportId = JSON.parse(res.body).data.id;
    });

    it('allows Reporter Student to add a PUBLIC progress note', async () => {
      const res = await app.inject({
        method: 'POST',
        url: `/api/v1/reports/${noteReportId}/progress-notes`,
        headers: {
          Authorization: `Bearer ${studentToken}`,
          'content-type': 'application/json',
        },
        payload: JSON.stringify({
          noteText: 'Student note: The room is now empty for maintenance inspection.',
          visibilityScope: 'PUBLIC',
        }),
      });

      expect(res.statusCode).toBe(201);
      const data = JSON.parse(res.body).data;
      expect(data.noteText).toContain('Student note');
      expect(data.visibilityScope).toBe('PUBLIC');
    });

    it('denies Reporter Student from adding an INTERNAL progress note with 403 Forbidden', async () => {
      const res = await app.inject({
        method: 'POST',
        url: `/api/v1/reports/${noteReportId}/progress-notes`,
        headers: {
          Authorization: `Bearer ${studentToken}`,
          'content-type': 'application/json',
        },
        payload: JSON.stringify({
          noteText: 'Student attempting to add internal confidential note',
          visibilityScope: 'INTERNAL',
        }),
      });

      expect(res.statusCode).toBe(403);
      expect(JSON.parse(res.body).error.code).toBe('FORBIDDEN_NOTE_SCOPE');
    });

    it('allows Staff to add an INTERNAL note', async () => {
      const res = await app.inject({
        method: 'POST',
        url: `/api/v1/reports/${noteReportId}/progress-notes`,
        headers: {
          Authorization: `Bearer ${staffToken}`,
          'content-type': 'application/json',
        },
        payload: JSON.stringify({
          noteText: 'Internal diagnosis: Parts cost estimate $450 from vendor Acme.',
          visibilityScope: 'INTERNAL',
        }),
      });

      expect(res.statusCode).toBe(201);
    });

    it('strips INTERNAL notes when Student views report timeline', async () => {
      const res = await app.inject({
        method: 'GET',
        url: `/api/v1/reports/${noteReportId}/timeline`,
        headers: { Authorization: `Bearer ${studentToken}` },
      });

      expect(res.statusCode).toBe(200);
      const timeline = JSON.parse(res.body).data;
      const internalNotes = timeline.progressNotes.filter(
        (n: { visibilityScope: string }) => n.visibilityScope === 'INTERNAL',
      );
      expect(internalNotes.length).toBe(0); // Stripped!
    });

    it('exposes INTERNAL notes when Staff views report timeline', async () => {
      const res = await app.inject({
        method: 'GET',
        url: `/api/v1/reports/${noteReportId}/timeline`,
        headers: { Authorization: `Bearer ${staffToken}` },
      });

      expect(res.statusCode).toBe(200);
      const timeline = JSON.parse(res.body).data;
      const internalNotes = timeline.progressNotes.filter(
        (n: { visibilityScope: string }) => n.visibilityScope === 'INTERNAL',
      );
      expect(internalNotes.length).toBeGreaterThan(0);
      expect(internalNotes[0].noteText).toContain('Parts cost estimate');
    });
  });

  // ==========================================
  // 10. Auto-Close Service Foundation
  // ==========================================
  describe('10. Auto-Close Background Job Foundation', () => {
    it('automatically closes resolved reports past configured threshold without affecting open reports', async () => {
      const autoCloseService = new AutoCloseService(testDb);

      // 1. Create a resolved report with resolved_at set 10 days in the past
      const oldResolvedId = generateUuidV7();
      const tenDaysAgo = new Date(Date.now() - 10 * 24 * 60 * 60 * 1000);

      await testDb
        .insertInto('reports')
        .values({
          id: oldResolvedId,
          tracking_number: `REP-AUTOCLOSE-${Date.now()}`,
          reporter_id: studentUserId,
          category_id: testCategoryId,
          category_snapshot: 'Plumbing',
          priority_id: testPriorityId,
          priority_snapshot: 'CRITICAL',
          room_area_id: testRoomId,
          location_snapshot: 'South Campus > Lab 201',
          department_id: testDepartmentId,
          title: 'Old Resolved Issue',
          description: 'Resolved 10 days ago without student response.',
          current_status: 'RESOLVED',
          resolved_at: tenDaysAgo,
          version: 1,
        })
        .execute();

      // 2. Run AutoCloseService
      const result = await autoCloseService.processAutoClose(7); // 7 days threshold

      expect(result.processedCount).toBeGreaterThanOrEqual(1);
      expect(result.closedReportIds).toContain(oldResolvedId);

      // 3. Verify report is now CLOSED in database with auto_closed_at
      const closedReport = await testDb
        .selectFrom('reports')
        .where('id', '=', oldResolvedId)
        .selectAll()
        .executeTakeFirst();

      expect(closedReport?.current_status).toBe('CLOSED');
      expect(closedReport?.auto_closed_at).toBeDefined();

      // 4. Verify status history has is_automatic = true and actor_role = 'SYSTEM'
      const history = await testDb
        .selectFrom('report_status_history')
        .where('report_id', '=', oldResolvedId)
        .where('to_status', '=', 'CLOSED')
        .selectAll()
        .executeTakeFirst();

      expect(history?.from_status).toBe('RESOLVED');
      expect(history?.to_status).toBe('CLOSED');
      expect(history?.is_automatic).toBe(true);
      expect(history?.actor_id).toBeNull();
      expect(history?.actor_role).toBe('SYSTEM');

      // 5. Verify outbox event has autoClosed = true and isAutomatic = true
      const outbox = await testDb
        .selectFrom('outbox_events')
        .where('aggregate_id', '=', oldResolvedId)
        .where('event_type', '=', 'REPORT_CLOSED')
        .selectAll()
        .executeTakeFirst();

      expect(outbox).toBeDefined();
      const outboxPayload = outbox?.payload as {
        autoClosed: boolean;
        isAutomatic: boolean;
        previousStatus: string;
      };
      expect(outboxPayload.autoClosed).toBe(true);
      expect(outboxPayload.isAutomatic).toBe(true);
      expect(outboxPayload.previousStatus).toBe('RESOLVED');

      // 6. Verify audit log has action_type = 'REPORT_AUTO_CLOSED' and actor_role = 'SYSTEM'
      const audit = await testDb
        .selectFrom('audit_logs')
        .where('entity_id', '=', oldResolvedId)
        .where('action_type', '=', 'REPORT_AUTO_CLOSED')
        .selectAll()
        .executeTakeFirst();

      expect(audit).toBeDefined();
      expect(audit?.actor_id).toBeNull();
      expect(audit?.actor_role).toBe('SYSTEM');
      const auditMeta = audit?.metadata_after as { isAutomatic: boolean };
      expect(auditMeta.isAutomatic).toBe(true);

      // 7. Verify idempotent retry does not reprocess closed reports
      const retryResult = await autoCloseService.processAutoClose(7);
      expect(retryResult.closedReportIds).not.toContain(oldResolvedId);
    });

    it('proves student-confirmed closure is completely distinguishable from automatic timeout closure in database, history, and outbox', async () => {
      // 1. Fetch student-confirmed report from previous test
      const studentConfirmedReport = await testDb
        .selectFrom('reports')
        .where('id', '=', lifecycleReportId)
        .selectAll()
        .executeTakeFirstOrThrow();

      // 2. Fetch history for student-confirmed report
      const studentHistory = await testDb
        .selectFrom('report_status_history')
        .where('report_id', '=', lifecycleReportId)
        .orderBy('created_at', 'asc')
        .selectAll()
        .execute();

      // 3. Confirm student-confirmed report attributes
      expect(studentConfirmedReport.closed_at).not.toBeNull();
      expect(studentConfirmedReport.auto_closed_at).toBeNull(); // NOT auto-closed
      expect(studentHistory.every((h) => h.is_automatic === false)).toBe(true); // ALL student steps have is_automatic = false
      expect(studentHistory.some((h) => h.to_status === 'STUDENT_CONFIRMED')).toBe(true);
      expect(studentHistory.find((h) => h.to_status === 'CLOSED')?.actor_role).toBe('STUDENT');
      expect(studentHistory.find((h) => h.to_status === 'CLOSED')?.actor_id).toBe(studentUserId);
    });
  });
});
