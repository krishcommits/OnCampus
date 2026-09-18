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
import { MockStorageProvider } from '../src/storage/mock-storage-provider.js';
import { setCustomStorageProvider } from '../src/storage/index.js';

describe('Phase 4: Location Hierarchy, Taxonomy, and Media Foundation', () => {
  let app: FastifyInstance;
  let testDb: Kysely<Database>;
  let mockIdp: MockIdentityProvider;
  let mockStorage: MockStorageProvider;

  let studentToken: string;
  let studentUserId: string;

  let otherStudentToken: string;

  let staffToken: string;

  let adminToken: string;

  let testCampusId: string;
  let testBuildingId: string;
  let testFloorId: string;
  let testRoomId: string;

  let testCategoryId: string;
  let testPriorityId: string;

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

    // 5. Provision Student User
    const studentRes = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/register',
      payload: {
        email: 'alice.student@student.campus.edu',
        password: 'Password123!',
        fullName: 'Alice Student',
        studentIdNumber: 'STU-P4-001',
      },
    });
    const studentBody = JSON.parse(studentRes.body);
    studentToken = studentBody.data.session.accessToken;
    studentUserId = studentBody.data.user.id;

    // 6. Provision Other Student User (for IDOR tests)
    const otherStudentRes = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/register',
      payload: {
        email: 'bob.student@student.campus.edu',
        password: 'Password123!',
        fullName: 'Bob Student',
        studentIdNumber: 'STU-P4-002',
      },
    });
    otherStudentToken = JSON.parse(otherStudentRes.body).data.session.accessToken;

    // 7. Provision Staff User
    const staffId = generateUuidV7();
    const staffSub = generateUuidV7();
    await mockIdp.register({
      email: 'charlie.staff@staff.campus.edu',
      password: 'Password123!',
    });
    await testDb
      .insertInto('users')
      .values({
        id: staffId,
        role: 'STAFF',
        email: 'charlie.staff@staff.campus.edu',
        full_name: 'Charlie Staff',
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
        employee_id_number: 'EMP-P4-001',
        operational_status: 'ACTIVE',
      })
      .execute();

    const staffLoginRes = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/login',
      payload: {
        email: 'charlie.staff@staff.campus.edu',
        password: 'Password123!',
      },
    });
    staffToken = JSON.parse(staffLoginRes.body).data.session.accessToken;

    // 8. Provision Admin User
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
        employee_id_number: 'EMP-P4-002',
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
  });

  afterAll(async () => {
    await closeDb();
    await app.close();
  });

  // ==========================================
  // 1. Campus Location Hierarchy
  // ==========================================
  describe('1. Location Hierarchy & Administrative Management', () => {
    it('allows ADMIN to create a campus', async () => {
      const res = await app.inject({
        method: 'POST',
        url: '/api/v1/admin/locations/campuses',
        headers: {
          Authorization: `Bearer ${adminToken}`,
          'content-type': 'application/json',
        },
        payload: JSON.stringify({
          name: 'North Campus',
          code: 'NC',
        }),
      });

      expect(res.statusCode).toBe(201);
      const body = JSON.parse(res.body);
      expect(body.data.name).toBe('North Campus');
      expect(body.data.code).toBe('NC');
      expect(body.data.isActive).toBe(true);
      testCampusId = body.data.id;
    });

    it('rejects non-admin attempt to create a campus with 403 Forbidden', async () => {
      const res = await app.inject({
        method: 'POST',
        url: '/api/v1/admin/locations/campuses',
        headers: {
          Authorization: `Bearer ${studentToken}`,
          'content-type': 'application/json',
        },
        payload: JSON.stringify({
          name: 'Hacked Campus',
        }),
      });

      expect(res.statusCode).toBe(403);
    });

    it('allows ADMIN to create building under valid campus', async () => {
      const res = await app.inject({
        method: 'POST',
        url: '/api/v1/admin/locations/buildings',
        headers: {
          Authorization: `Bearer ${adminToken}`,
          'content-type': 'application/json',
        },
        payload: JSON.stringify({
          campusId: testCampusId,
          name: 'Engineering Block A',
          code: 'ENG-A',
        }),
      });

      expect(res.statusCode).toBe(201);
      const body = JSON.parse(res.body);
      expect(body.data.campusId).toBe(testCampusId);
      expect(body.data.name).toBe('Engineering Block A');
      testBuildingId = body.data.id;
    });

    it('rejects building creation referencing non-existent campus', async () => {
      const res = await app.inject({
        method: 'POST',
        url: '/api/v1/admin/locations/buildings',
        headers: {
          Authorization: `Bearer ${adminToken}`,
          'content-type': 'application/json',
        },
        payload: JSON.stringify({
          campusId: '00000000-0000-0000-0000-000000000000',
          name: 'Ghost Building',
        }),
      });

      expect(res.statusCode).toBe(400);
      const body = JSON.parse(res.body);
      expect(body.error.code).toBe('LOCATION_ERROR');
    });

    it('allows ADMIN to create floor under valid building', async () => {
      const res = await app.inject({
        method: 'POST',
        url: '/api/v1/admin/locations/floors',
        headers: {
          Authorization: `Bearer ${adminToken}`,
          'content-type': 'application/json',
        },
        payload: JSON.stringify({
          buildingId: testBuildingId,
          floorNumber: 3,
          name: 'Third Floor',
        }),
      });

      expect(res.statusCode).toBe(201);
      const body = JSON.parse(res.body);
      expect(body.data.buildingId).toBe(testBuildingId);
      expect(body.data.floorNumber).toBe(3);
      testFloorId = body.data.id;
    });

    it('allows ADMIN to create room/area under valid floor', async () => {
      const res = await app.inject({
        method: 'POST',
        url: '/api/v1/admin/locations/rooms',
        headers: {
          Authorization: `Bearer ${adminToken}`,
          'content-type': 'application/json',
        },
        payload: JSON.stringify({
          floorId: testFloorId,
          name: 'Robotics Laboratory',
          roomNumber: '305',
          areaType: 'LABORATORY',
        }),
      });

      expect(res.statusCode).toBe(201);
      const body = JSON.parse(res.body);
      expect(body.data.floorId).toBe(testFloorId);
      expect(body.data.name).toBe('Robotics Laboratory');
      expect(body.data.roomNumber).toBe('305');
      testRoomId = body.data.id;
    });

    it('allows authenticated users to query location hierarchy cascadingly', async () => {
      // 1. List campuses
      const campusRes = await app.inject({
        method: 'GET',
        url: '/api/v1/locations/campuses',
        headers: { Authorization: `Bearer ${studentToken}` },
      });
      expect(campusRes.statusCode).toBe(200);
      const campuses = JSON.parse(campusRes.body).data;
      expect(campuses.some((c: { id: string }) => c.id === testCampusId)).toBe(true);

      // 2. List buildings in campus
      const buildingRes = await app.inject({
        method: 'GET',
        url: `/api/v1/locations/campuses/${testCampusId}/buildings`,
        headers: { Authorization: `Bearer ${studentToken}` },
      });
      expect(buildingRes.statusCode).toBe(200);
      const buildings = JSON.parse(buildingRes.body).data;
      expect(buildings.some((b: { id: string }) => b.id === testBuildingId)).toBe(true);

      // 3. List floors in building
      const floorRes = await app.inject({
        method: 'GET',
        url: `/api/v1/locations/buildings/${testBuildingId}/floors`,
        headers: { Authorization: `Bearer ${studentToken}` },
      });
      expect(floorRes.statusCode).toBe(200);
      const floors = JSON.parse(floorRes.body).data;
      expect(floors.some((f: { id: string }) => f.id === testFloorId)).toBe(true);

      // 4. List rooms on floor
      const roomRes = await app.inject({
        method: 'GET',
        url: `/api/v1/locations/floors/${testFloorId}/rooms`,
        headers: { Authorization: `Bearer ${studentToken}` },
      });
      expect(roomRes.statusCode).toBe(200);
      const rooms = JSON.parse(roomRes.body).data;
      expect(rooms.some((r: { id: string }) => r.id === testRoomId)).toBe(true);
    });

    it('soft deactivates room without hard deletion to preserve historical integrity', async () => {
      const delRes = await app.inject({
        method: 'DELETE',
        url: `/api/v1/admin/locations/rooms/${testRoomId}`,
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      expect(delRes.statusCode).toBe(200);
      expect(JSON.parse(delRes.body).data.isActive).toBe(false);

      // Verify it no longer shows in active room query
      const activeRoomsRes = await app.inject({
        method: 'GET',
        url: `/api/v1/locations/floors/${testFloorId}/rooms`,
        headers: { Authorization: `Bearer ${studentToken}` },
      });
      const activeRooms = JSON.parse(activeRoomsRes.body).data;
      expect(activeRooms.some((r: { id: string }) => r.id === testRoomId)).toBe(false);

      // Re-activate room for classification testing
      await app.inject({
        method: 'PATCH',
        url: `/api/v1/admin/locations/rooms/${testRoomId}`,
        headers: {
          Authorization: `Bearer ${adminToken}`,
          'content-type': 'application/json',
        },
        payload: JSON.stringify({ isActive: true }),
      });
    });
  });

  // ==========================================
  // 2. Issue Categories
  // ==========================================
  describe('2. Issue Categories Taxonomy', () => {
    it('allows student to list active categories', async () => {
      const res = await app.inject({
        method: 'GET',
        url: '/api/v1/categories',
        headers: { Authorization: `Bearer ${studentToken}` },
      });

      expect(res.statusCode).toBe(200);
      const categories = JSON.parse(res.body).data;
      expect(categories.length).toBeGreaterThan(0);
      expect(categories.some((c: { name: string }) => c.name === 'Electrical')).toBe(true);
      testCategoryId = categories[0].id;
    });

    it('allows ADMIN to create, update, and deactivate an issue category', async () => {
      // 1. Create
      const createRes = await app.inject({
        method: 'POST',
        url: '/api/v1/admin/config/categories',
        headers: {
          Authorization: `Bearer ${adminToken}`,
          'content-type': 'application/json',
        },
        payload: JSON.stringify({
          name: 'HVAC & Temperature Control',
          description: 'Air conditioning, heating, and ventilation issues',
          icon: 'thermometer',
          displayOrder: 15,
        }),
      });

      expect(createRes.statusCode).toBe(201);
      const newCat = JSON.parse(createRes.body).data;
      expect(newCat.name).toBe('HVAC & Temperature Control');
      const catId = newCat.id;

      // 2. Update
      const updateRes = await app.inject({
        method: 'PATCH',
        url: `/api/v1/admin/config/categories/${catId}`,
        headers: {
          Authorization: `Bearer ${adminToken}`,
          'content-type': 'application/json',
        },
        payload: JSON.stringify({
          description: 'Updated HVAC description',
        }),
      });
      expect(updateRes.statusCode).toBe(200);
      expect(JSON.parse(updateRes.body).data.description).toBe('Updated HVAC description');

      // 3. Deactivate
      const deactRes = await app.inject({
        method: 'PATCH',
        url: `/api/v1/admin/config/categories/${catId}`,
        headers: {
          Authorization: `Bearer ${adminToken}`,
          'content-type': 'application/json',
        },
        payload: JSON.stringify({
          isActive: false,
        }),
      });
      expect(deactRes.statusCode).toBe(200);
      expect(JSON.parse(deactRes.body).data.isActive).toBe(false);

      // Verify category is excluded from student active list
      const activeRes = await app.inject({
        method: 'GET',
        url: '/api/v1/categories',
        headers: { Authorization: `Bearer ${studentToken}` },
      });
      const activeList = JSON.parse(activeRes.body).data;
      expect(activeList.some((c: { id: string }) => c.id === catId)).toBe(false);
    });

    it('denies non-admin modifications to issue categories with 403', async () => {
      const res = await app.inject({
        method: 'POST',
        url: '/api/v1/admin/config/categories',
        headers: {
          Authorization: `Bearer ${staffToken}`,
          'content-type': 'application/json',
        },
        payload: JSON.stringify({
          name: 'Staff Created Category',
        }),
      });
      expect(res.statusCode).toBe(403);
    });
  });

  // ==========================================
  // 3. Issue Priorities
  // ==========================================
  describe('3. Issue Priorities Taxonomy', () => {
    it('allows student to list active priorities', async () => {
      const res = await app.inject({
        method: 'GET',
        url: '/api/v1/priorities',
        headers: { Authorization: `Bearer ${studentToken}` },
      });

      expect(res.statusCode).toBe(200);
      const priorities = JSON.parse(res.body).data;
      expect(priorities.length).toBeGreaterThan(0);
      expect(priorities.some((p: { code: string }) => p.code === 'HIGH')).toBe(true);
      testPriorityId = priorities[0].id;
    });

    it('allows ADMIN to update priority details and rank order', async () => {
      const updateRes = await app.inject({
        method: 'PATCH',
        url: `/api/v1/admin/config/priorities/${testPriorityId}`,
        headers: {
          Authorization: `Bearer ${adminToken}`,
          'content-type': 'application/json',
        },
        payload: JSON.stringify({
          description: 'Updated priority resolution expectations',
        }),
      });

      expect(updateRes.statusCode).toBe(200);
      expect(JSON.parse(updateRes.body).data.description).toBe(
        'Updated priority resolution expectations',
      );
    });

    it('denies non-admin priority mutations with 403', async () => {
      const res = await app.inject({
        method: 'PATCH',
        url: `/api/v1/admin/config/priorities/${testPriorityId}`,
        headers: {
          Authorization: `Bearer ${studentToken}`,
          'content-type': 'application/json',
        },
        payload: JSON.stringify({ name: 'Hacked Priority' }),
      });
      expect(res.statusCode).toBe(403);
    });
  });

  // ==========================================
  // 4. Report-Ready Classification Validation
  // ==========================================
  describe('4. Report-Ready Classification & Hierarchy Validation', () => {
    it('validates a complete active location and taxonomy hierarchy successfully', async () => {
      const res = await app.inject({
        method: 'POST',
        url: '/api/v1/taxonomy/validate-classification',
        headers: {
          Authorization: `Bearer ${studentToken}`,
          'content-type': 'application/json',
        },
        payload: JSON.stringify({
          campusId: testCampusId,
          buildingId: testBuildingId,
          floorId: testFloorId,
          roomAreaId: testRoomId,
          categoryId: testCategoryId,
          priorityId: testPriorityId,
        }),
      });

      expect(res.statusCode).toBe(200);
      const body = JSON.parse(res.body);
      expect(body.data.isValid).toBe(true);
      expect(body.data.snapshots.categorySnapshot).toBeDefined();
      expect(body.data.snapshots.prioritySnapshot).toBeDefined();
      expect(body.data.snapshots.locationSnapshot).toContain(
        'North Campus > Engineering Block A > Third Floor > Robotics Laboratory',
      );
    });

    it('rejects validation when room does not belong to the supplied floor', async () => {
      // Create a second floor
      const secondFloorRes = await app.inject({
        method: 'POST',
        url: '/api/v1/admin/locations/floors',
        headers: {
          Authorization: `Bearer ${adminToken}`,
          'content-type': 'application/json',
        },
        payload: JSON.stringify({
          buildingId: testBuildingId,
          floorNumber: 4,
          name: 'Fourth Floor',
        }),
      });
      const secondFloorId = JSON.parse(secondFloorRes.body).data.id;

      // Validate with room on Floor 3 but specifying Floor 4
      const res = await app.inject({
        method: 'POST',
        url: '/api/v1/taxonomy/validate-classification',
        headers: {
          Authorization: `Bearer ${studentToken}`,
          'content-type': 'application/json',
        },
        payload: JSON.stringify({
          campusId: testCampusId,
          buildingId: testBuildingId,
          floorId: secondFloorId, // Mismatched floor
          roomAreaId: testRoomId,
          categoryId: testCategoryId,
          priorityId: testPriorityId,
        }),
      });

      expect(res.statusCode).toBe(400);
      const body = JSON.parse(res.body);
      expect(body.error.code).toBe('CLASSIFICATION_INVALID');
      expect(body.error.message).toContain('Room does not belong to the specified floor');
    });
  });

  // ==========================================
  // 5. Media Foundation & Security Policy
  // ==========================================
  describe('5. Media Foundation & Security Policy', () => {
    let uploadedMediaId: string;

    it('accepts JPEG image upload intent within 10 MB', async () => {
      const res = await app.inject({
        method: 'POST',
        url: '/api/v1/media/upload-url',
        headers: {
          Authorization: `Bearer ${studentToken}`,
          'content-type': 'application/json',
        },
        payload: JSON.stringify({
          fileName: 'evidence.jpg',
          mimeType: 'image/jpeg',
          fileSizeBytes: 4 * 1024 * 1024,
          sha256Checksum: 'a'.repeat(64),
        }),
      });

      expect(res.statusCode).toBe(200);
      const body = JSON.parse(res.body);
      expect(body.data.mediaId).toBeDefined();
      expect(body.data.uploadUrl).toContain('https://storage.oncampus.local');
      expect(body.data.storageKey).toContain(`uploads/${studentUserId}/`);
      uploadedMediaId = body.data.mediaId;

      // Verify database record
      const mediaInDb = await testDb
        .selectFrom('report_media')
        .where('id', '=', uploadedMediaId)
        .selectAll()
        .executeTakeFirstOrThrow();
      expect(mediaInDb.uploader_id).toBe(studentUserId);
      expect(mediaInDb.mime_type).toBe('image/jpeg');
      expect(mediaInDb.upload_status).toBe('PENDING');
    });

    it('accepts MP4 video upload intent within 50 MB', async () => {
      const res = await app.inject({
        method: 'POST',
        url: '/api/v1/media/upload-url',
        headers: {
          Authorization: `Bearer ${studentToken}`,
          'content-type': 'application/json',
        },
        payload: JSON.stringify({
          fileName: 'spill_recording.mp4',
          mimeType: 'video/mp4',
          fileSizeBytes: 35 * 1024 * 1024,
        }),
      });

      expect(res.statusCode).toBe(200);
      expect(JSON.parse(res.body).data.mediaId).toBeDefined();
    });

    it('rejects image exceeding 10 MB limit with 400 Validation Error', async () => {
      const res = await app.inject({
        method: 'POST',
        url: '/api/v1/media/upload-url',
        headers: {
          Authorization: `Bearer ${studentToken}`,
          'content-type': 'application/json',
        },
        payload: JSON.stringify({
          fileName: 'oversized.png',
          mimeType: 'image/png',
          fileSizeBytes: 12 * 1024 * 1024, // 12 MB > 10 MB limit
        }),
      });

      expect(res.statusCode).toBe(400);
      const body = JSON.parse(res.body);
      expect(body.error.code).toBe('VALIDATION_ERROR');
    });

    it('rejects unsupported media MIME type with 400 Validation Error', async () => {
      const res = await app.inject({
        method: 'POST',
        url: '/api/v1/media/upload-url',
        headers: {
          Authorization: `Bearer ${studentToken}`,
          'content-type': 'application/json',
        },
        payload: JSON.stringify({
          fileName: 'script.sh',
          mimeType: 'application/x-sh',
          fileSizeBytes: 1024,
        }),
      });

      expect(res.statusCode).toBe(400);
    });

    it('allows uploader to generate signed download URL for their own media', async () => {
      const res = await app.inject({
        method: 'GET',
        url: `/api/v1/media/${uploadedMediaId}/download-url`,
        headers: { Authorization: `Bearer ${studentToken}` },
      });

      expect(res.statusCode).toBe(200);
      const body = JSON.parse(res.body);
      expect(body.data.mediaId).toBe(uploadedMediaId);
      expect(body.data.downloadUrl).toContain('https://storage.oncampus.local');
    });

    it('allows ADMIN to generate signed download URL for any media', async () => {
      const res = await app.inject({
        method: 'GET',
        url: `/api/v1/media/${uploadedMediaId}/download-url`,
        headers: { Authorization: `Bearer ${adminToken}` },
      });

      expect(res.statusCode).toBe(200);
    });

    it('denies foreign student access to private media download with 403 Forbidden (IDOR Protection)', async () => {
      const res = await app.inject({
        method: 'GET',
        url: `/api/v1/media/${uploadedMediaId}/download-url`,
        headers: { Authorization: `Bearer ${otherStudentToken}` }, // Bob attempting to access Alice's upload
      });

      expect(res.statusCode).toBe(403);
      const body = JSON.parse(res.body);
      expect(body.error.code).toBe('FORBIDDEN');
    });

    it('denies unassigned staff access to unattached private media download with 403 Forbidden', async () => {
      const res = await app.inject({
        method: 'GET',
        url: `/api/v1/media/${uploadedMediaId}/download-url`,
        headers: { Authorization: `Bearer ${staffToken}` }, // Staff attempting to download unattached private upload
      });

      expect(res.statusCode).toBe(403);
      const body = JSON.parse(res.body);
      expect(body.error.code).toBe('FORBIDDEN');
    });

    it('returns 404 MEDIA_NOT_FOUND for non-existent media download request', async () => {
      const res = await app.inject({
        method: 'GET',
        url: '/api/v1/media/00000000-0000-0000-0000-000000000000/download-url',
        headers: { Authorization: `Bearer ${adminToken}` },
      });

      expect(res.statusCode).toBe(404);
      expect(JSON.parse(res.body).error.code).toBe('MEDIA_NOT_FOUND');
    });

    it('allows student to access metadata of their own media', async () => {
      const res = await app.inject({
        method: 'GET',
        url: `/api/v1/media/${uploadedMediaId}`,
        headers: { Authorization: `Bearer ${studentToken}` },
      });

      expect(res.statusCode).toBe(200);
      const body = JSON.parse(res.body);
      expect(body.data.id).toBe(uploadedMediaId);
      expect(body.data.originalFileName).toBe('evidence.jpg');
    });

    it('denies student access to another user media metadata with 403 Forbidden', async () => {
      const res = await app.inject({
        method: 'GET',
        url: `/api/v1/media/${uploadedMediaId}`,
        headers: { Authorization: `Bearer ${otherStudentToken}` },
      });

      expect(res.statusCode).toBe(403);
      const body = JSON.parse(res.body);
      expect(body.error.code).toBe('FORBIDDEN');
    });

    it('allows admin to access metadata of any media', async () => {
      const res = await app.inject({
        method: 'GET',
        url: `/api/v1/media/${uploadedMediaId}`,
        headers: { Authorization: `Bearer ${adminToken}` },
      });

      expect(res.statusCode).toBe(200);
      const body = JSON.parse(res.body);
      expect(body.data.id).toBe(uploadedMediaId);
    });

    it('denies STAFF role access as an application authorization role on foreign media', async () => {
      const res = await app.inject({
        method: 'GET',
        url: `/api/v1/media/${uploadedMediaId}`,
        headers: { Authorization: `Bearer ${staffToken}` },
      });

      expect(res.statusCode).toBe(403);
      const body = JSON.parse(res.body);
      expect(body.error.code).toBe('FORBIDDEN');
    });

    describe('Direct Media Upload and Media Content Access', () => {
      let directMediaId: string;
      const testImageBase64 = Buffer.from('fake-image-bytes-data').toString('base64');

      it('allows authenticated student to directly upload an image', async () => {
        const res = await app.inject({
          method: 'POST',
          url: '/api/v1/media/upload',
          headers: {
            Authorization: `Bearer ${studentToken}`,
            'content-type': 'application/json',
          },
          payload: JSON.stringify({
            fileName: 'broken_projector.png',
            mimeType: 'image/png',
            fileSizeBytes: 2048,
            data: testImageBase64,
          }),
        });

        expect(res.statusCode).toBe(201);
        const body = JSON.parse(res.body);
        expect(body.data.mediaId).toBeDefined();
        expect(body.data.url).toBe(`/api/v1/media/${body.data.mediaId}/content`);
        directMediaId = body.data.mediaId;
      });

      it('allows uploader student to fetch media content', async () => {
        const res = await app.inject({
          method: 'GET',
          url: `/api/v1/media/${directMediaId}/content`,
          headers: { Authorization: `Bearer ${studentToken}` },
        });

        expect(res.statusCode).toBe(200);
        expect(res.headers['content-type']).toBe('image/png');
        expect(res.rawPayload.toString()).toBe('fake-image-bytes-data');
      });

      it('allows ADMIN to fetch student media content', async () => {
        const res = await app.inject({
          method: 'GET',
          url: `/api/v1/media/${directMediaId}/content`,
          headers: { Authorization: `Bearer ${adminToken}` },
        });

        expect(res.statusCode).toBe(200);
        expect(res.headers['content-type']).toBe('image/png');
        expect(res.rawPayload.toString()).toBe('fake-image-bytes-data');
      });

      it('denies foreign student from fetching private media content with 403 Forbidden', async () => {
        const res = await app.inject({
          method: 'GET',
          url: `/api/v1/media/${directMediaId}/content`,
          headers: { Authorization: `Bearer ${otherStudentToken}` },
        });

        expect(res.statusCode).toBe(403);
        const body = JSON.parse(res.body);
        expect(body.error.code).toBe('FORBIDDEN');
      });

      it('denies unauthenticated request to media content with 401 Unauthorized', async () => {
        const res = await app.inject({
          method: 'GET',
          url: `/api/v1/media/${directMediaId}/content`,
        });

        expect(res.statusCode).toBe(401);
      });

      it('returns 404 for non-existent media content', async () => {
        const res = await app.inject({
          method: 'GET',
          url: '/api/v1/media/00000000-0000-0000-0000-000000000000/content',
          headers: { Authorization: `Bearer ${adminToken}` },
        });

        expect(res.statusCode).toBe(404);
      });
    });
  });
});
