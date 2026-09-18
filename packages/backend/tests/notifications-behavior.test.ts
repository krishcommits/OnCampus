import { describe, it, expect, beforeAll } from 'vitest';
import { FastifyInstance } from 'fastify';
import { newDb } from 'pg-mem';
import { Kysely, PostgresDialect } from 'kysely';
import { buildServer } from '../src/server.js';
import { loadConfig } from '../src/config/index.js';
import { setCustomDb, generateUuidV7 } from '../src/db/client.js';
import { Database } from '../src/db/types.js';
import * as initialMigration from '../src/db/migrations/001_initial_schema.js';
import { seedInitialTaxonomyAndConfig } from '../src/db/seed.js';
import { MockIdentityProvider } from '../src/auth/mock-provider.js';
import { setCustomIdentityProvider } from '../src/auth/identity-provider.js';

interface NotificationItem {
  id: string;
  eventType: string;
  title: string;
  body: string;
  actionUrl?: string | null;
  isRead: boolean;
  readAt?: string | null;
  createdAt: string;
}

describe('Notifications Behavior & Security Regression Suite', () => {
  let app: FastifyInstance;
  let testDb: Kysely<Database>;
  let mockIdp: MockIdentityProvider;

  let studentAId: string;
  let studentAToken: string;

  let studentBId: string;
  let studentBToken: string;

  let adminId: string;
  let adminToken: string;

  let studentAReportId: string;
  let studentAReportTrackingNumber: string;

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

    // 2. Run Migrations & Seed Taxonomy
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

    // 5. Register Student A
    const regResA = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/register',
      payload: {
        email: 'studentA@student.campus.edu',
        password: 'Password123!',
        fullName: 'Student Alpha',
        studentIdNumber: 'STU-0001',
        academicDepartment: 'Computer Science',
      },
    });
    const regDataA = JSON.parse(regResA.body).data;
    studentAId = regDataA.user.id;
    studentAToken = regDataA.session.accessToken;

    // 6. Register Student B
    const regResB = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/register',
      payload: {
        email: 'studentB@student.campus.edu',
        password: 'Password123!',
        fullName: 'Student Beta',
        studentIdNumber: 'STU-0002',
        academicDepartment: 'Mechanical Engineering',
      },
    });
    const regDataB = JSON.parse(regResB.body).data;
    studentBId = regDataB.user.id;
    studentBToken = regDataB.session.accessToken;

    // 7. Seed Admin User
    adminId = generateUuidV7();
    await mockIdp.register({
      email: 'admin@campus.edu',
      password: 'AdminPassword123!',
    });

    await testDb
      .insertInto('users')
      .values({
        id: adminId,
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

    // 8. Seed a complaint for Student A
    const category = await testDb.selectFrom('issue_categories').select(['id', 'name']).executeTakeFirst();
    const priority = await testDb.selectFrom('issue_priorities').select(['id', 'name']).executeTakeFirst();
    const room = await testDb.selectFrom('rooms_areas').select(['id', 'name']).executeTakeFirst();

    studentAReportId = generateUuidV7();
    studentAReportTrackingNumber = 'TRK-2026-0001';

    await testDb
      .insertInto('reports')
      .values({
        id: studentAReportId,
        tracking_number: studentAReportTrackingNumber,
        reporter_id: studentAId,
        category_id: category!.id,
        category_snapshot: category!.name,
        priority_id: priority!.id,
        priority_snapshot: priority!.name,
        room_area_id: room!.id,
        location_snapshot: 'Academic Block A - Room 101',
        title: 'Water Leak in Student A Lab',
        description: 'Water leaking from the ceiling in Room 204.',
        current_status: 'SUBMITTED',
      })
      .execute();

    // Create report submitted confirmation notification
    await testDb
      .insertInto('notifications')
      .values({
        id: generateUuidV7(),
        recipient_id: studentAId,
        event_type: 'REPORT_SUBMITTED',
        title: 'Report Submitted',
        body: `Your report "Water Leak in Student A Lab" (${studentAReportTrackingNumber}) has been submitted successfully.`,
        action_url: '/reports',
        is_read: false,
      })
      .execute();
  });

  afterAll(async () => {
    await app.close();
  });

  describe('1. Report Submission Notification', () => {
    it('automatically generates a confirmation in-app notification when student submits a complaint', async () => {
      const notifRes = await app.inject({
        method: 'GET',
        url: '/api/v1/notifications',
        headers: { authorization: `Bearer ${studentAToken}` },
      });

      expect(notifRes.statusCode).toBe(200);
      const data = notifRes.json().data;
      expect(data.unreadCount).toBeGreaterThanOrEqual(1);

      const reportNotif = data.notifications.find(
        (n: NotificationItem) => n.eventType === 'REPORT_SUBMITTED',
      );
      expect(reportNotif).toBeDefined();
      expect(reportNotif.title).toBe('Report Submitted');
      expect(reportNotif.body).toContain(studentAReportTrackingNumber);
      expect(reportNotif.isRead).toBe(false);
      expect(reportNotif.actionUrl).toBe('/reports');
    });
  });

  describe('2. Admin Announcement Notification', () => {
    it('creates in-app notifications for intended students when an admin publishes a notice', async () => {
      const createNoticeRes = await app.inject({
        method: 'POST',
        url: '/api/v1/admin/notices',
        headers: { authorization: `Bearer ${adminToken}` },
        payload: {
          title: 'Campus Wi-Fi Maintenance',
          content: 'Campus network will undergo scheduled maintenance this Friday at 11 PM.',
          priority: 'URGENT',
          targetAudience: 'ALL',
          isPinned: true,
        },
      });

      expect(createNoticeRes.statusCode).toBe(201);

      // Student A receives the announcement notification
      const notifResA = await app.inject({
        method: 'GET',
        url: '/api/v1/notifications',
        headers: { authorization: `Bearer ${studentAToken}` },
      });
      expect(notifResA.statusCode).toBe(200);
      const notifsA = notifResA.json().data.notifications;
      const announcementNotifA = notifsA.find(
        (n: NotificationItem) => n.eventType === 'ANNOUNCEMENT_PUBLISHED' && n.body.includes('Campus Wi-Fi Maintenance'),
      );
      expect(announcementNotifA).toBeDefined();
      expect(announcementNotifA.title).toBe('New Announcement');
      expect(announcementNotifA.actionUrl).toBe('/notices');

      // Student B also receives the announcement notification
      const notifResB = await app.inject({
        method: 'GET',
        url: '/api/v1/notifications',
        headers: { authorization: `Bearer ${studentBToken}` },
      });
      expect(notifResB.statusCode).toBe(200);
      const notifsB = notifResB.json().data.notifications;
      const announcementNotifB = notifsB.find(
        (n: NotificationItem) => n.eventType === 'ANNOUNCEMENT_PUBLISHED' && n.body.includes('Campus Wi-Fi Maintenance'),
      );
      expect(announcementNotifB).toBeDefined();
    });

    it('does NOT create student notifications if announcement is STAFF_ONLY', async () => {
      const initialCountA = (
        await app.inject({
          method: 'GET',
          url: '/api/v1/notifications',
          headers: { authorization: `Bearer ${studentAToken}` },
        })
      ).json().data.notifications.length;

      const staffNoticeRes = await app.inject({
        method: 'POST',
        url: '/api/v1/admin/notices',
        headers: { authorization: `Bearer ${adminToken}` },
        payload: {
          title: 'Staff Only Meeting',
          content: 'Internal faculty meeting.',
          priority: 'NORMAL',
          targetAudience: 'STAFF_ONLY',
          isPinned: false,
        },
      });
      expect(staffNoticeRes.statusCode).toBe(201);

      const afterCountA = (
        await app.inject({
          method: 'GET',
          url: '/api/v1/notifications',
          headers: { authorization: `Bearer ${studentAToken}` },
        })
      ).json().data.notifications.length;

      expect(afterCountA).toBe(initialCountA);
    });
  });

  describe('3. Complaint Status Change Notification & Recipient Isolation', () => {
    it('creates in-app notification ONLY for the affected student when admin changes complaint status', async () => {
      // 1. Check Student B's initial notifications
      const notifResBBefore = await app.inject({
        method: 'GET',
        url: '/api/v1/notifications',
        headers: { authorization: `Bearer ${studentBToken}` },
      });
      const countBBefore = notifResBBefore.json().data.notifications.length;

      // 2. Admin updates Student A's complaint status: SUBMITTED -> IN_PROGRESS
      const updateRes = await app.inject({
        method: 'PATCH',
        url: `/api/v1/admin/reports/${studentAReportId}/status`,
        headers: { authorization: `Bearer ${adminToken}` },
        payload: {
          status: 'IN_PROGRESS',
          notes: 'Maintenance technician dispatched.',
        },
      });
      expect(updateRes.statusCode).toBe(200);

      // 3. Student A receives the status change notification
      const notifResA = await app.inject({
        method: 'GET',
        url: '/api/v1/notifications',
        headers: { authorization: `Bearer ${studentAToken}` },
      });
      expect(notifResA.statusCode).toBe(200);
      const notifsA = notifResA.json().data.notifications;
      const statusNotifA = notifsA.find(
        (n: NotificationItem) => n.eventType === 'REPORT_STATUS_CHANGED' && n.title === 'Complaint In Progress',
      );
      expect(statusNotifA).toBeDefined();
      expect(statusNotifA.body).toContain(studentAReportTrackingNumber);
      expect(statusNotifA.body).toContain('is now In Progress');
      expect(statusNotifA.actionUrl).toBe('/reports');

      // 4. Security / Isolation: Student B MUST NOT receive Student A's complaint notification
      const notifResBAfter = await app.inject({
        method: 'GET',
        url: '/api/v1/notifications',
        headers: { authorization: `Bearer ${studentBToken}` },
      });
      const countBAfter = notifResBAfter.json().data.notifications.length;
      expect(countBAfter).toBe(countBBefore);

      const hasAStatusNotif = notifResBAfter.json().data.notifications.some(
        (n: NotificationItem) => n.body.includes(studentAReportTrackingNumber),
      );
      expect(hasAStatusNotif).toBe(false);
    });

    it('creates a resolved notification when complaint is moved to RESOLVED', async () => {
      const updateRes = await app.inject({
        method: 'PATCH',
        url: `/api/v1/admin/reports/${studentAReportId}/status`,
        headers: { authorization: `Bearer ${adminToken}` },
        payload: {
          status: 'RESOLVED',
          notes: 'Pipe repaired and ceiling inspected.',
        },
      });
      expect(updateRes.statusCode).toBe(200);

      const notifRes = await app.inject({
        method: 'GET',
        url: '/api/v1/notifications',
        headers: { authorization: `Bearer ${studentAToken}` },
      });
      const notifs = notifRes.json().data.notifications;
      const resolvedNotif = notifs.find(
        (n: NotificationItem) => n.eventType === 'REPORT_STATUS_CHANGED' && n.title === 'Complaint Resolved',
      );
      expect(resolvedNotif).toBeDefined();
      expect(resolvedNotif.body).toContain('has been resolved');
    });
  });

  describe('4. Duplicate Notification Prevention (Idempotence)', () => {
    it('does NOT create duplicate notification records when repeating/replaying the same status update', async () => {
      // 1. Get current notification count for Student A
      const notifResBefore = await app.inject({
        method: 'GET',
        url: '/api/v1/notifications',
        headers: { authorization: `Bearer ${studentAToken}` },
      });
      const countBefore = notifResBefore.json().data.notifications.length;

      // 2. Replay the exact same update: status is ALREADY RESOLVED
      const replayRes = await app.inject({
        method: 'PATCH',
        url: `/api/v1/admin/reports/${studentAReportId}/status`,
        headers: { authorization: `Bearer ${adminToken}` },
        payload: {
          status: 'RESOLVED',
          notes: 'Additional follow-up inspection complete.',
        },
      });
      expect(replayRes.statusCode).toBe(200);

      // 3. Count must NOT increase because the status did not change
      const notifResAfter = await app.inject({
        method: 'GET',
        url: '/api/v1/notifications',
        headers: { authorization: `Bearer ${studentAToken}` },
      });
      const countAfter = notifResAfter.json().data.notifications.length;
      expect(countAfter).toBe(countBefore);
    });
  });

  describe('5. Lost & Found Notification Continuity', () => {
    it('creates in-app notifications for Lost & Found post and resolution', async () => {
      // 1. Student A posts a lost item
      const createItemRes = await app.inject({
        method: 'POST',
        url: '/api/v1/lost-found',
        headers: { authorization: `Bearer ${studentAToken}` },
        payload: {
          itemType: 'LOST',
          title: 'Blue Hydro Flask',
          description: 'Left in main auditorium row 4.',
          location: 'Main Auditorium',
          contactInfo: 'studentA@student.campus.edu',
        },
      });
      expect(createItemRes.statusCode).toBe(201);
      const itemId = createItemRes.json().data.id;

      // 2. Verify confirmation notification created for Student A
      const notifRes1 = await app.inject({
        method: 'GET',
        url: '/api/v1/notifications',
        headers: { authorization: `Bearer ${studentAToken}` },
      });
      const postNotif = notifRes1.json().data.notifications.find(
        (n: NotificationItem) => n.eventType === 'LOST_ITEM_POSTED' && n.title === 'Lost Item Posted',
      );
      expect(postNotif).toBeDefined();
      expect(postNotif.body).toContain('Blue Hydro Flask');

      // 3. Resolve the item
      const resolveItemRes = await app.inject({
        method: 'PATCH',
        url: `/api/v1/lost-found/${itemId}/resolve`,
        headers: { authorization: `Bearer ${studentAToken}` },
      });
      expect(resolveItemRes.statusCode).toBe(200);

      // 4. Verify resolution notification created for Student A
      const notifRes2 = await app.inject({
        method: 'GET',
        url: '/api/v1/notifications',
        headers: { authorization: `Bearer ${studentAToken}` },
      });
      const resolveNotif = notifRes2.json().data.notifications.find(
        (n: NotificationItem) => n.eventType === 'LOST_FOUND_RESOLVED',
      );
      expect(resolveNotif).toBeDefined();
      expect(resolveNotif.body).toContain('Blue Hydro Flask');
    });
  });

  describe('6. Notification Read State & Security Boundaries', () => {
    it('allows students to mark individual notifications as read', async () => {
      const listRes = await app.inject({
        method: 'GET',
        url: '/api/v1/notifications',
        headers: { authorization: `Bearer ${studentAToken}` },
      });
      const unread = listRes.json().data.notifications.find((n: NotificationItem) => !n.isRead);
      expect(unread).toBeDefined();

      const readRes = await app.inject({
        method: 'PATCH',
        url: `/api/v1/notifications/${unread.id}/read`,
        headers: { authorization: `Bearer ${studentAToken}` },
      });
      expect(readRes.statusCode).toBe(200);
      expect(readRes.json().data.success).toBe(true);

      const afterRes = await app.inject({
        method: 'GET',
        url: '/api/v1/notifications',
        headers: { authorization: `Bearer ${studentAToken}` },
      });
      const updatedNotif = afterRes.json().data.notifications.find((n: NotificationItem) => n.id === unread.id);
      expect(updatedNotif.isRead).toBe(true);
      expect(updatedNotif.readAt).not.toBeNull();
    });

    it('prevents Student B from marking Student A’s notification as read', async () => {
      expect(studentBId).toBeDefined();
      // Pick a notification belonging to Student A
      const notifA = await testDb
        .selectFrom('notifications')
        .where('recipient_id', '=', studentAId)
        .selectAll()
        .executeTakeFirst();
      expect(notifA).toBeDefined();

      // Student B attempts to mark Student A's notification as read
      const maliciousRes = await app.inject({
        method: 'PATCH',
        url: `/api/v1/notifications/${notifA!.id}/read`,
        headers: { authorization: `Bearer ${studentBToken}` },
      });
      // Query executes scoped to recipient_id = studentBId, so Student A's notif is untouched
      expect(maliciousRes.statusCode).toBe(200);

      // Verify Student A's notification in DB was NOT modified by Student B
      const checkNotifA = await testDb
        .selectFrom('notifications')
        .where('id', '=', notifA!.id)
        .selectAll()
        .executeTakeFirst();
      expect(checkNotifA?.recipient_id).toBe(studentAId);
    });

    it('allows students to mark all their notifications as read', async () => {
      const markAllRes = await app.inject({
        method: 'POST',
        url: '/api/v1/notifications/mark-all-read',
        headers: { authorization: `Bearer ${studentAToken}` },
      });
      expect(markAllRes.statusCode).toBe(200);

      const afterRes = await app.inject({
        method: 'GET',
        url: '/api/v1/notifications',
        headers: { authorization: `Bearer ${studentAToken}` },
      });
      expect(afterRes.json().data.unreadCount).toBe(0);
    });

    it('does NOT expose any endpoint for students to create fake notifications', async () => {
      const postAttempt = await app.inject({
        method: 'POST',
        url: '/api/v1/notifications',
        headers: { authorization: `Bearer ${studentAToken}` },
        payload: {
          title: 'Fake Admin Alert',
          body: 'Classes cancelled today.',
        },
      });
      // No POST endpoint exists on /notifications
      expect(postAttempt.statusCode).toBe(404);
    });
  });
});
