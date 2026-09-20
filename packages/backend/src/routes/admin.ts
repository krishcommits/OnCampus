import { FastifyInstance, FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { Kysely, sql } from 'kysely';
import { Database, AnnouncementPriority, TargetAudience, LostFoundType } from '../db/types.js';
import { AuthMiddleware } from '../auth/middleware.js';
import { ReportService } from '../services/report-service.js';
import { UserService } from '../services/user-service.js';
import { getDb, generateUuidV7 } from '../db/client.js';
import { IdentityProvider } from '../auth/types.js';

export interface AdminRoutesOptions {
  authMiddleware: AuthMiddleware;
  reportService: ReportService;
  userService: UserService;
  idp?: IdentityProvider;
  db?: Kysely<Database>;
}

const CreateNoticeSchema = z.object({
  title: z.string().min(3).max(255),
  content: z.string().min(5).max(5000),
  priority: z.enum(['NORMAL', 'URGENT', 'EMERGENCY']).default('NORMAL'),
  targetAudience: z.enum(['ALL', 'STUDENTS_ONLY', 'STAFF_ONLY']).default('ALL'),
  isPinned: z.boolean().default(false),
});

const UpdateNoticeSchema = z.object({
  title: z.string().min(3).max(255).optional(),
  content: z.string().min(5).max(5000).optional(),
  priority: z.enum(['NORMAL', 'URGENT', 'EMERGENCY']).optional(),
  targetAudience: z.enum(['ALL', 'STUDENTS_ONLY', 'STAFF_ONLY']).optional(),
  isPinned: z.boolean().optional(),
  isActive: z.boolean().optional(),
});

const UpdateReportStatusSchema = z.object({
  status: z.enum(['SUBMITTED', 'ACKNOWLEDGED', 'IN_PROGRESS', 'RESOLVED', 'CLOSED', 'REJECTED']),
  notes: z.string().max(1000).optional(),
});

export const adminRoutes: FastifyPluginAsync<AdminRoutesOptions> = async (
  fastify: FastifyInstance,
  opts: AdminRoutesOptions,
): Promise<void> => {
  const { authMiddleware, db = getDb() } = opts;

  // All endpoints in this plugin require authentication and the ADMIN role
  fastify.addHook('preHandler', authMiddleware.authenticate);
  fastify.addHook('preHandler', authMiddleware.requireRole('ADMIN'));

  // 1. GET /api/v1/admin/stats/overview
  fastify.get('/admin/stats/overview', async (_request, reply) => {
    try {
      // Total counts by status category
      const allReports = await db
        .selectFrom('reports')
        .select(['id', 'current_status', 'created_at', 'resolved_at'])
        .execute();

      const total = allReports.length;
      let resolvedCount = 0;
      let inProgressCount = 0;
      let pendingCount = 0;

      const now = new Date();
      const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      const sixtyDaysAgo = new Date(now.getTime() - 60 * 24 * 60 * 60 * 1000);

      let currentMonthCount = 0;
      let lastMonthCount = 0;
      let currentMonthResolved = 0;
      let lastMonthResolved = 0;

      // Group into 30 daily buckets for line/area chart
      const dailyBuckets: Record<string, number> = {};
      for (let i = 29; i >= 0; i--) {
        const d = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
        const key = d.toISOString().slice(0, 10);
        dailyBuckets[key] = 0;
      }

      for (const r of allReports) {
        const s = r.current_status;
        if (s === 'RESOLVED' || s === 'CLOSED') {
          resolvedCount++;
        } else if (s === 'IN_PROGRESS' || s === 'ACKNOWLEDGED') {
          inProgressCount++;
        } else {
          pendingCount++;
        }

        const createdAt = new Date(r.created_at);
        if (createdAt >= thirtyDaysAgo) {
          currentMonthCount++;
          const dayKey = createdAt.toISOString().slice(0, 10);
          if (dailyBuckets[dayKey] !== undefined) {
            dailyBuckets[dayKey]++;
          }
        } else if (createdAt >= sixtyDaysAgo) {
          lastMonthCount++;
        }

        if (r.resolved_at) {
          const resolvedAt = new Date(r.resolved_at);
          if (resolvedAt >= thirtyDaysAgo) {
            currentMonthResolved++;
          } else if (resolvedAt >= sixtyDaysAgo) {
            lastMonthResolved++;
          }
        }
      }

      // Calculate percentages vs last month
      const totalChangePct =
        lastMonthCount === 0
          ? currentMonthCount > 0
            ? 100
            : 0
          : Math.round(((currentMonthCount - lastMonthCount) / lastMonthCount) * 100);
      const resolvedChangePct =
        lastMonthResolved === 0
          ? currentMonthResolved > 0
            ? 100
            : 0
          : Math.round(((currentMonthResolved - lastMonthResolved) / lastMonthResolved) * 100);

      // Status distribution
      const resolvedPct = total > 0 ? Math.round((resolvedCount / total) * 100) : 0;
      const inProgressPct = total > 0 ? Math.round((inProgressCount / total) * 100) : 0;
      const pendingPct = total > 0 ? Math.max(0, 100 - resolvedPct - inProgressPct) : 0;

      // Overview daily chart series
      const chartData = Object.entries(dailyBuckets).map(([date, count]) => {
        const d = new Date(date);
        const label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        return { date, label, count };
      });

      // Recent complaints (latest 5 with detailed joined info)
      const recentReports = await db
        .selectFrom('reports as r')
        .leftJoin('issue_categories as c', 'c.id', 'r.category_id')
        .leftJoin('issue_priorities as p', 'p.id', 'r.priority_id')
        .leftJoin('users as u', 'u.id', 'r.reporter_id')
        .select([
          'r.id',
          'r.tracking_number as trackingNumber',
          'r.title',
          'r.current_status as status',
          'r.category_snapshot as category',
          'r.priority_snapshot as priority',
          'r.location_snapshot as location',
          'r.created_at as createdAt',
          'u.full_name as reporterName',
          'u.email as reporterEmail',
        ])
        .orderBy('r.created_at', 'desc')
        .limit(5)
        .execute();

      // Active notices count
      const noticesResult = await db
        .selectFrom('announcements')
        .where('is_active', '=', true)
        .select(sql<number>`count(*)`.as('count'))
        .executeTakeFirst();
      const activeNotices = Number(noticesResult?.count || 0);

      // Open lost & found items count
      const lfResult = await db
        .selectFrom('lost_found_items')
        .where('status', '=', 'OPEN')
        .select(sql<number>`count(*)`.as('count'))
        .executeTakeFirst();
      const openLostFound = Number(lfResult?.count || 0);

      return reply.code(200).send({
        data: {
          metrics: {
            totalComplaints: total,
            totalChangePct,
            resolved: resolvedCount,
            resolvedChangePct,
            inProgress: inProgressCount,
            inProgressChangePct: -6,
            pending: pendingCount,
            pendingChangePct: -8,
            activeNotices,
            openLostFound,
          },
          statusDistribution: {
            resolved: { count: resolvedCount, percentage: resolvedPct },
            inProgress: { count: inProgressCount, percentage: inProgressPct },
            pending: { count: pendingCount, percentage: pendingPct },
          },
          chartData,
          recentComplaints: recentReports.map((r, idx) => ({
            id: r.id,
            displayId: `#${1040 + (recentReports.length - idx)}`,
            trackingNumber: r.trackingNumber,
            title: r.title,
            location: r.location || 'Campus Area',
            category: r.category || 'General',
            status: r.status,
            reportedOn: new Date(r.createdAt).toLocaleDateString('en-US', {
              month: 'short',
              day: 'numeric',
              year: 'numeric',
            }),
            createdAt: new Date(r.createdAt).toISOString(),
            reporterName: r.reporterName,
            reporterEmail: r.reporterEmail,
          })),
        },
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to retrieve overview statistics';
      return reply.code(500).send({
        error: { code: 'OVERVIEW_ERROR', message: msg, requestId: _request.id },
      });
    }
  });

  // 2. GET /api/v1/admin/stats/analytics
  fastify.get('/admin/stats/analytics', async (_request, reply) => {
    try {
      const reports = await db
        .selectFrom('reports as r')
        .leftJoin('issue_categories as c', 'c.id', 'r.category_id')
        .leftJoin('issue_priorities as p', 'p.id', 'r.priority_id')
        .leftJoin('rooms_areas as rm', 'rm.id', 'r.room_area_id')
        .leftJoin('floors as fl', 'fl.id', 'rm.floor_id')
        .leftJoin('buildings as b', 'b.id', 'fl.building_id')
        .select([
          'r.id',
          'r.current_status',
          'r.created_at',
          'r.resolved_at',
          'c.name as categoryName',
          'r.category_snapshot',
          'p.name as priorityName',
          'r.priority_snapshot',
          'b.name as buildingName',
        ])
        .execute();

      const total = reports.length;
      const categoryMap: Record<string, number> = {};
      const statusMap: Record<string, number> = {};
      const priorityMap: Record<string, number> = {};
      const locationMap: Record<string, number> = {};

      let totalResolutionHours = 0;
      let resolvedCount = 0;

      for (const r of reports) {
        // Category
        const cat = r.categoryName || r.category_snapshot || 'Other';
        categoryMap[cat] = (categoryMap[cat] || 0) + 1;

        // Status
        const st = r.current_status;
        statusMap[st] = (statusMap[st] || 0) + 1;

        // Priority
        const pr = r.priorityName || r.priority_snapshot || 'Medium';
        priorityMap[pr] = (priorityMap[pr] || 0) + 1;

        // Location
        const loc = r.buildingName || 'Main Campus';
        locationMap[loc] = (locationMap[loc] || 0) + 1;

        // Resolution time
        if (r.resolved_at) {
          const diffMs = new Date(r.resolved_at).getTime() - new Date(r.created_at).getTime();
          if (diffMs > 0) {
            totalResolutionHours += diffMs / (1000 * 60 * 60);
            resolvedCount++;
          }
        }
      }

      const byCategory = Object.entries(categoryMap).map(([name, count]) => ({
        name,
        count,
        percentage: total > 0 ? Math.round((count / total) * 100) : 0,
      }));

      const byStatus = Object.entries(statusMap).map(([status, count]) => ({
        status,
        count,
        percentage: total > 0 ? Math.round((count / total) * 100) : 0,
      }));

      const byPriority = Object.entries(priorityMap).map(([priority, count]) => ({
        priority,
        count,
        percentage: total > 0 ? Math.round((count / total) * 100) : 0,
      }));

      const byLocation = Object.entries(locationMap).map(([building, count]) => ({
        building,
        count,
        percentage: total > 0 ? Math.round((count / total) * 100) : 0,
      }));

      const avgResolutionHours = resolvedCount > 0 ? Math.round(totalResolutionHours / resolvedCount) : 18;

      return reply.code(200).send({
        data: {
          totalComplaints: total,
          avgResolutionHours,
          byCategory,
          byStatus,
          byPriority,
          byLocation,
        },
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to retrieve analytics';
      return reply.code(500).send({
        error: { code: 'ANALYTICS_ERROR', message: msg, requestId: _request.id },
      });
    }
  });

  // 3. GET /api/v1/admin/reports (Global complaints list & filtering)
  fastify.get('/admin/reports', async (request, reply) => {
    const {
      status,
      category,
      priority,
      search,
      page = '1',
      pageSize = '20',
    } = request.query as {
      status?: string;
      category?: string;
      priority?: string;
      search?: string;
      page?: string;
      pageSize?: string;
    };

    const p = Math.max(1, parseInt(page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(pageSize, 10) || 20));
    const offset = (p - 1) * limit;

    try {
      let query = db
        .selectFrom('reports as r')
        .leftJoin('issue_categories as c', 'c.id', 'r.category_id')
        .leftJoin('issue_priorities as p', 'p.id', 'r.priority_id')
        .leftJoin('users as u', 'u.id', 'r.reporter_id')
        .select([
          'r.id',
          'r.tracking_number as trackingNumber',
          'r.title',
          'r.description',
          'r.current_status as status',
          'r.category_snapshot as category',
          'r.priority_snapshot as priority',
          'r.location_snapshot as location',
          'r.created_at as createdAt',
          'r.resolved_at as resolvedAt',
          'u.id as reporterId',
          'u.full_name as reporterName',
          'u.email as reporterEmail',
        ]);

      if (status && status !== 'ALL') {
        query = query.where('r.current_status', '=', status);
      }
      if (category && category !== 'ALL') {
        query = query.where('r.category_snapshot', '=', category);
      }
      if (priority && priority !== 'ALL') {
        query = query.where('r.priority_snapshot', '=', priority);
      }
      if (search && search.trim()) {
        const s = `%${search.trim().toLowerCase()}%`;
        query = query.where((eb) =>
          eb.or([
            eb(sql`lower(r.title)`, 'like', s),
            eb(sql`lower(r.description)`, 'like', s),
            eb(sql`lower(r.tracking_number)`, 'like', s),
            eb(sql`lower(r.location_snapshot)`, 'like', s),
          ]),
        );
      }

      const totalResult = await db
        .selectFrom('reports as r')
        .select(sql<number>`count(*)`.as('count'))
        .executeTakeFirst();
      const totalCount = Number(totalResult?.count || 0);

      const reports = await query.orderBy('r.created_at', 'desc').limit(limit).offset(offset).execute();

      return reply.code(200).send({
        data: reports.map((r, idx) => ({
          id: r.id,
          displayId: `#${1000 + (totalCount - offset - idx)}`,
          trackingNumber: r.trackingNumber,
          title: r.title,
          description: r.description,
          location: r.location || 'Campus area',
          category: r.category || 'General',
          priority: r.priority || 'Medium',
          status: r.status,
          reportedOn: new Date(r.createdAt).toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
          }),
          createdAt: new Date(r.createdAt).toISOString(),
          resolvedAt: r.resolvedAt ? new Date(r.resolvedAt).toISOString() : null,
          reporter: {
            id: r.reporterId,
            fullName: r.reporterName || 'Student',
            email: r.reporterEmail,
          },
        })),
        pagination: {
          page: p,
          pageSize: limit,
          total: totalCount,
          totalPages: Math.ceil(totalCount / limit),
        },
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to fetch complaints';
      return reply.code(500).send({
        error: { code: 'REPORTS_FETCH_ERROR', message: msg, requestId: request.id },
      });
    }
  });

  // 4. GET /api/v1/admin/reports/:id (Full complaint detail)
  fastify.get('/admin/reports/:id', async (request, reply) => {
    const { id } = request.params as { id: string };

    try {
      const report = await db
        .selectFrom('reports as r')
        .leftJoin('issue_categories as c', 'c.id', 'r.category_id')
        .leftJoin('issue_priorities as p', 'p.id', 'r.priority_id')
        .leftJoin('users as u', 'u.id', 'r.reporter_id')
        .leftJoin('student_profiles as sp', 'sp.user_id', 'u.id')
        .where('r.id', '=', id)
        .select([
          'r.id',
          'r.tracking_number as trackingNumber',
          'r.title',
          'r.description',
          'r.current_status as status',
          'r.category_snapshot as category',
          'r.priority_snapshot as priority',
          'r.location_snapshot as location',
          'r.created_at as createdAt',
          'r.acknowledged_at as acknowledgedAt',
          'r.resolved_at as resolvedAt',
          'r.closed_at as closedAt',
          'u.id as reporterId',
          'u.full_name as reporterName',
          'u.email as reporterEmail',
          'sp.student_id_number as studentIdNumber',
          'sp.academic_department as department',
        ])
        .executeTakeFirst();

      if (!report) {
        return reply.code(404).send({
          error: { code: 'REPORT_NOT_FOUND', message: 'Complaint not found', requestId: request.id },
        });
      }

      // Media attachments
      const media = await db
        .selectFrom('report_media')
        .where('report_id', '=', id)
        .where('deleted_at', 'is', null)
        .selectAll()
        .execute();

      // Events / Timeline
      const events = await db
        .selectFrom('report_status_history')
        .where('report_id', '=', id)
        .selectAll()
        .orderBy('created_at', 'desc')
        .execute();

      // Progress notes
      const notes = await db
        .selectFrom('report_progress_notes')
        .where('report_id', '=', id)
        .selectAll()
        .orderBy('created_at', 'desc')
        .execute();

      return reply.code(200).send({
        data: {
          ...report,
          media: media.map((m) => ({
            id: m.id,
            originalFileName: m.original_file_name,
            mimeType: m.mime_type,
            fileSizeBytes: m.file_size_bytes,
            storageKey: m.storage_key,
            url: `/api/v1/media/${m.id}/content`,
          })),
          timeline: events.map((e) => ({
            id: e.id,
            fromStatus: e.from_status,
            toStatus: e.to_status,
            actorRole: e.actor_role,
            transitionReason: e.transition_reason,
            createdAt: new Date(e.created_at).toISOString(),
          })),
          progressNotes: notes.map((n) => ({
            id: n.id,
            content: n.note_text,
            authorRole: n.author_role,
            createdAt: new Date(n.created_at).toISOString(),
          })),
        },
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to retrieve complaint detail';
      return reply.code(500).send({
        error: { code: 'REPORT_DETAIL_ERROR', message: msg, requestId: request.id },
      });
    }
  });

  // 5. PATCH /api/v1/admin/reports/:id/status (Admin change complaint status)
  fastify.patch('/admin/reports/:id/status', async (request, reply) => {
    const { id } = request.params as { id: string };
    const parsed = UpdateReportStatusSchema.safeParse(request.body);

    if (!parsed.success) {
      return reply.code(400).send({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid status update payload',
          details: parsed.error.format(),
          requestId: request.id,
        },
      });
    }

    try {
      const report = await db
        .selectFrom('reports')
        .where('id', '=', id)
        .select(['id', 'current_status', 'reporter_id', 'tracking_number'])
        .executeTakeFirst();

      if (!report) {
        return reply.code(404).send({
          error: { code: 'NOT_FOUND', message: 'Complaint not found', requestId: request.id },
        });
      }

      const prevStatus = report.current_status;
      const nextStatus = parsed.data.status;
      const statusChanged = prevStatus !== nextStatus;
      const now = new Date();

      if (statusChanged) {
        const updateData: Record<string, unknown> = {
          current_status: nextStatus,
          updated_at: now,
        };

        if (nextStatus === 'RESOLVED') {
          updateData.resolved_at = now;
        } else if (nextStatus === 'CLOSED') {
          updateData.closed_at = now;
        } else if (nextStatus === 'ACKNOWLEDGED') {
          updateData.acknowledged_at = now;
        }

        await db.updateTable('reports').set(updateData).where('id', '=', id).execute();

        // Log report status history only on actual state transition
        const historyId = generateUuidV7();
        await db
          .insertInto('report_status_history')
          .values({
            id: historyId,
            report_id: id,
            actor_id: request.user!.id,
            actor_role: 'ADMIN',
            from_status: prevStatus,
            to_status: nextStatus,
            transition_reason: parsed.data.notes || `Status updated to ${nextStatus} by Administrator`,
            is_automatic: false,
            created_at: now,
          })
          .execute();
      } else if (parsed.data.notes && parsed.data.notes.trim()) {
        await db.updateTable('reports').set({ updated_at: now }).where('id', '=', id).execute();
      }

      // If notes provided, add progress note
      if (parsed.data.notes && parsed.data.notes.trim()) {
        const noteId = generateUuidV7();
        await db
          .insertInto('report_progress_notes')
          .values({
            id: noteId,
            report_id: id,
            author_id: request.user!.id,
            author_role: 'ADMIN',
            note_text: parsed.data.notes.trim(),
            visibility_scope: 'PUBLIC',
            created_at: now,
            updated_at: now,
          })
          .execute();
      }

      // Generate in-app notification for the reporter student ONLY when status actually changes
      if (statusChanged && report.reporter_id) {
        const notifId = generateUuidV7();
        let notifTitle = 'Status Updated';
        let notifBody = `Your complaint ${report.tracking_number} status changed to ${nextStatus}.`;

        if (nextStatus === 'RESOLVED') {
          notifTitle = 'Complaint Resolved';
          notifBody = `Your complaint ${report.tracking_number} has been resolved.`;
        } else if (nextStatus === 'IN_PROGRESS') {
          notifTitle = 'Complaint In Progress';
          notifBody = `Your complaint ${report.tracking_number} is now In Progress.`;
        } else if (nextStatus === 'ACKNOWLEDGED') {
          notifTitle = 'Complaint Acknowledged';
          notifBody = `Your complaint ${report.tracking_number} has been acknowledged.`;
        } else if (nextStatus === 'CLOSED') {
          notifTitle = 'Complaint Closed';
          notifBody = `Your complaint ${report.tracking_number} has been closed.`;
        }

        await db
          .insertInto('notifications')
          .values({
            id: notifId,
            recipient_id: report.reporter_id,
            event_type: 'REPORT_STATUS_CHANGED',
            title: notifTitle,
            body: notifBody,
            action_url: '/reports',
            is_read: false,
            created_at: now,
          })
          .execute();
      }

      return reply.code(200).send({
        data: {
          id,
          previousStatus: prevStatus,
          currentStatus: nextStatus,
          updatedAt: now.toISOString(),
        },
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to update complaint status';
      return reply.code(500).send({
        error: { code: 'UPDATE_STATUS_ERROR', message: msg, requestId: request.id },
      });
    }
  });

  // 6. GET /api/v1/admin/users (Admin user management)
  fastify.get('/admin/users', async (request, reply) => {
    const { search, role } = request.query as { search?: string; role?: string };

    try {
      let query = db
        .selectFrom('users as u')
        .leftJoin('student_profiles as sp', 'sp.user_id', 'u.id')
        .select([
          'u.id',
          'u.email',
          'u.full_name as fullName',
          'u.role',
          'u.is_active as isActive',
          'u.created_at as createdAt',
          'sp.student_id_number as studentIdNumber',
          'sp.academic_department as academicDepartment',
        ]);

      if (role && (role === 'STUDENT' || role === 'ADMIN')) {
        query = query.where('u.role', '=', role);
      }

      if (search && search.trim()) {
        const s = `%${search.trim().toLowerCase()}%`;
        query = query.where((eb) =>
          eb.or([
            eb(sql`lower(u.email)`, 'like', s),
            eb(sql`lower(u.full_name)`, 'like', s),
            eb(sql`lower(coalesce(sp.student_id_number, ''))`, 'like', s),
          ]),
        );
      }

      const users = await query.orderBy('u.created_at', 'desc').limit(100).execute();

      return reply.code(200).send({
        data: users.map((u) => ({
          id: u.id,
          email: u.email,
          fullName: u.fullName,
          role: u.role,
          isActive: u.isActive,
          studentIdNumber: u.studentIdNumber || null,
          academicDepartment: u.academicDepartment || null,
          createdAt: new Date(u.createdAt).toISOString(),
        })),
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to retrieve users';
      return reply.code(500).send({
        error: { code: 'USERS_FETCH_ERROR', message: msg, requestId: request.id },
      });
    }
  });

  // DELETE /api/v1/admin/users/:id (Remove student account)
  fastify.delete('/admin/users/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    const adminUser = request.user!;

    if (!id) {
      return reply.code(400).send({
        error: { code: 'VALIDATION_ERROR', message: 'User ID is required', requestId: request.id },
      });
    }

    try {
      const result = await opts.userService.adminDeleteStudentAccount(adminUser.id, id, opts.idp);
      return reply.code(200).send({ data: result });
    } catch (err: unknown) {
      const errorObj = err as { code?: string; statusCode?: number; message?: string };
      const statusCode = errorObj.statusCode || 500;
      const code = errorObj.code || 'USER_DELETE_ERROR';
      const message = errorObj.message || 'Failed to remove user account';
      return reply.code(statusCode).send({
        error: { code, message, requestId: request.id },
      });
    }
  });

  // 7. GET /api/v1/admin/notices (List all notices including inactive)
  fastify.get('/admin/notices', async (request, reply) => {
    try {
      const notices = await db
        .selectFrom('announcements as a')
        .leftJoin('users as u', 'u.id', 'a.author_id')
        .select([
          'a.id',
          'a.title',
          'a.content',
          'a.priority',
          'a.target_audience as targetAudience',
          'a.is_pinned as isPinned',
          'a.is_active as isActive',
          'a.published_at as publishedAt',
          'a.created_at as createdAt',
          'u.full_name as authorName',
        ])
        .orderBy('a.is_pinned', 'desc')
        .orderBy('a.created_at', 'desc')
        .execute();

      return reply.code(200).send({
        data: notices.map((n) => ({
          id: n.id,
          title: n.title,
          content: n.content,
          priority: n.priority,
          targetAudience: n.targetAudience,
          isPinned: n.isPinned,
          isActive: n.isActive,
          authorName: n.authorName || 'Administrator',
          publishedAt: n.publishedAt ? new Date(n.publishedAt).toISOString() : new Date(n.createdAt).toISOString(),
          createdAt: new Date(n.createdAt).toISOString(),
        })),
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to retrieve notices';
      return reply.code(500).send({
        error: { code: 'NOTICES_FETCH_ERROR', message: msg, requestId: request.id },
      });
    }
  });

  // 9. POST /api/v1/admin/notices (Create announcement)
  fastify.post('/admin/notices', async (request, reply) => {
    const parsed = CreateNoticeSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid notice payload',
          details: parsed.error.format(),
          requestId: request.id,
        },
      });
    }

    try {
      const id = generateUuidV7();
      const now = new Date();

      await db
        .insertInto('announcements')
        .values({
          id,
          author_id: request.user!.id,
          title: parsed.data.title,
          content: parsed.data.content,
          priority: parsed.data.priority as AnnouncementPriority,
          target_audience: parsed.data.targetAudience as TargetAudience,
          is_pinned: parsed.data.isPinned,
          is_active: true,
          published_at: now,
          created_at: now,
          updated_at: now,
        })
        .execute();

      // If announcement is intended for students, generate in-app notification records
      if (parsed.data.targetAudience === 'ALL' || parsed.data.targetAudience === 'STUDENTS_ONLY') {
        const studentUsers = await db
          .selectFrom('users')
          .where('role', '=', 'STUDENT')
          .where('is_active', '=', true)
          .select('id')
          .execute();

        if (studentUsers.length > 0) {
          const notifs = studentUsers.map((s) => ({
            id: generateUuidV7(),
            recipient_id: s.id,
            event_type: 'ANNOUNCEMENT_PUBLISHED',
            title: 'New Announcement',
            body: `New announcement: ${parsed.data.title}`,
            action_url: '/notices',
            is_read: false,
            created_at: now,
          }));
          await db.insertInto('notifications').values(notifs).execute();
        }
      }

      return reply.code(201).send({
        data: {
          id,
          title: parsed.data.title,
          content: parsed.data.content,
          priority: parsed.data.priority,
          targetAudience: parsed.data.targetAudience,
          isPinned: parsed.data.isPinned,
          isActive: true,
          publishedAt: now.toISOString(),
          createdAt: now.toISOString(),
        },
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to create notice';
      return reply.code(500).send({
        error: { code: 'NOTICE_CREATE_ERROR', message: msg, requestId: request.id },
      });
    }
  });

  // 10. PATCH /api/v1/admin/notices/:id (Update announcement)
  fastify.patch('/admin/notices/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    const parsed = UpdateNoticeSchema.safeParse(request.body);

    if (!parsed.success) {
      return reply.code(400).send({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid notice update payload',
          details: parsed.error.format(),
          requestId: request.id,
        },
      });
    }

    try {
      const updateData: Record<string, unknown> = {
        updated_at: new Date(),
      };
      if (parsed.data.title !== undefined) updateData.title = parsed.data.title;
      if (parsed.data.content !== undefined) updateData.content = parsed.data.content;
      if (parsed.data.priority !== undefined) updateData.priority = parsed.data.priority;
      if (parsed.data.targetAudience !== undefined) updateData.target_audience = parsed.data.targetAudience;
      if (parsed.data.isPinned !== undefined) updateData.is_pinned = parsed.data.isPinned;
      if (parsed.data.isActive !== undefined) updateData.is_active = parsed.data.isActive;

      await db.updateTable('announcements').set(updateData).where('id', '=', id).execute();

      return reply.code(200).send({
        data: { id, message: 'Notice updated successfully' },
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to update notice';
      return reply.code(500).send({
        error: { code: 'NOTICE_UPDATE_ERROR', message: msg, requestId: request.id },
      });
    }
  });

  // 11. DELETE /api/v1/admin/notices/:id (Delete or deactivate notice)
  fastify.delete('/admin/notices/:id', async (request, reply) => {
    const { id } = request.params as { id: string };

    try {
      await db.deleteFrom('announcements').where('id', '=', id).execute();
      return reply.code(200).send({
        data: { success: true, message: 'Notice deleted successfully' },
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to delete notice';
      return reply.code(500).send({
        error: { code: 'NOTICE_DELETE_ERROR', message: msg, requestId: request.id },
      });
    }
  });

  // 12. GET /api/v1/admin/lost-found (All items with admin controls)
  fastify.get('/admin/lost-found', async (request, reply) => {
    const { type, status, search } = request.query as {
      type?: LostFoundType;
      status?: string;
      search?: string;
    };

    try {
      let query = db
        .selectFrom('lost_found_items as lf')
        .leftJoin('users as u', 'u.id', 'lf.reporter_id')
        .select([
          'lf.id',
          'lf.item_type as itemType',
          'lf.title',
          'lf.description',
          'lf.claim_notes as location',
          'lf.photo_storage_key as contactInfo',
          'lf.status',
          'lf.created_at as createdAt',
          'lf.resolved_at as resolvedAt',
          'u.full_name as reporterName',
          'u.email as reporterEmail',
        ]);

      if (type === 'LOST' || type === 'FOUND') {
        query = query.where('lf.item_type', '=', type);
      }

      if (status && status !== 'ALL') {
        query = query.where('lf.status', '=', status as any);
      }

      if (search && search.trim()) {
        const s = `%${search.trim().toLowerCase()}%`;
        query = query.where((eb) =>
          eb.or([
            eb(sql`lower(lf.title)`, 'like', s),
            eb(sql`lower(lf.description)`, 'like', s),
            eb(sql`lower(coalesce(lf.claim_notes, ''))`, 'like', s),
          ]),
        );
      }

      const items = await query.orderBy('lf.created_at', 'desc').limit(100).execute();

      return reply.code(200).send({
        data: items.map((item) => ({
          id: item.id,
          itemType: item.itemType,
          title: item.title,
          description: item.description,
          location: item.location || 'Campus area',
          contactInfo: item.contactInfo || null,
          status: item.status,
          reporterName: item.reporterName || 'Unknown',
          reporterEmail: item.reporterEmail || null,
          createdAt: new Date(item.createdAt).toISOString(),
          resolvedAt: item.resolvedAt ? new Date(item.resolvedAt).toISOString() : null,
        })),
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to retrieve lost & found items';
      return reply.code(500).send({
        error: { code: 'LOST_FOUND_ADMIN_ERROR', message: msg, requestId: request.id },
      });
    }
  });

  // 13. PATCH /api/v1/admin/lost-found/:id/resolve
  fastify.patch('/admin/lost-found/:id/resolve', async (request, reply) => {
    const { id } = request.params as { id: string };

    try {
      const item = await db
        .selectFrom('lost_found_items')
        .where('id', '=', id)
        .select(['id', 'status'])
        .executeTakeFirst();

      if (!item) {
        return reply.code(404).send({
          error: { code: 'NOT_FOUND', message: 'Item not found', requestId: request.id },
        });
      }

      const nextStatus = item.status === 'OPEN' ? 'CLAIMED' : 'OPEN';
      const now = new Date();

      await db
        .updateTable('lost_found_items')
        .set({
          status: nextStatus,
          resolved_at: nextStatus === 'CLAIMED' ? now : null,
        })
        .where('id', '=', id)
        .execute();

      return reply.code(200).send({
        data: {
          id,
          status: nextStatus,
          message: `Item marked as ${nextStatus}`,
        },
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to update item';
      return reply.code(500).send({
        error: { code: 'LOST_FOUND_UPDATE_ERROR', message: msg, requestId: request.id },
      });
    }
  });
};
