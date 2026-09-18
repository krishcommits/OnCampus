import { Kysely, Selectable, sql } from 'kysely';
import {
  CreateReportRequest,
  AcknowledgeReportRequest,
  AssignReportRequest,
  ReassignReportRequest,
  StartProgressRequest,
  ResolveReportRequest,
  ConfirmResolutionRequest,
  RejectResolutionRequest,
  CreateProgressNoteRequest,
  ReportFilterQueryParams,
  ReportDetail,
  ReportTimeline,
  ReportProgressNoteItem,
  ReportListResponse,
} from '@oncampus/shared';
import { Database, ReportsTable } from '../db/types.js';
import { generateUuidV7, getDb } from '../db/client.js';
import { AuthenticatedUser } from '../auth/types.js';
import { TaxonomyService } from './taxonomy-service.js';
import { StorageProvider } from '../storage/types.js';

export class ReportService {
  constructor(
    private taxonomyService: TaxonomyService,
    private storageProvider: StorageProvider,
    private customDb?: Kysely<Database> | null,
  ) {}

  private get db(): Kysely<Database> {
    return this.customDb || getDb();
  }

  // --- Helper: Format Tracking Number ---
  private static generateTrackingNumber(): string {
    const now = new Date();
    const dateStr = now.toISOString().slice(0, 10).replace(/-/g, '');
    const rand = Math.floor(10000 + Math.random() * 90000);
    return `REP-${dateStr}-${rand}`;
  }

  // --- Helper: Verify Staff Department Access ---
  async checkStaffDepartmentAccess(userId: string, departmentId: string | null): Promise<boolean> {
    if (!departmentId) return false;

    // Check department membership
    const membership = await this.db
      .selectFrom('department_memberships')
      .where('user_id', '=', userId)
      .where('department_id', '=', departmentId)
      .select('id')
      .executeTakeFirst();

    if (membership) return true;

    // Check staff department scope
    const scope = await this.db
      .selectFrom('staff_department_scopes')
      .where('user_id', '=', userId)
      .where('department_id', '=', departmentId)
      .select('id')
      .executeTakeFirst();

    return !!scope;
  }

  async checkStaffCanAssign(userId: string, departmentId: string): Promise<boolean> {
    const scope = await this.db
      .selectFrom('staff_department_scopes')
      .where('user_id', '=', userId)
      .where('department_id', '=', departmentId)
      .where('can_assign_reports', '=', true)
      .select('id')
      .executeTakeFirst();

    if (scope) return true;

    // Primary department members may assign within department
    const membership = await this.db
      .selectFrom('department_memberships')
      .where('user_id', '=', userId)
      .where('department_id', '=', departmentId)
      .where('is_primary', '=', true)
      .select('id')
      .executeTakeFirst();

    return !!membership;
  }

  // --- Helper: Authorization Guard ---
  async verifyReportAccess(
    user: AuthenticatedUser,
    reportId: string,
  ): Promise<Selectable<ReportsTable>> {
    const isUuid =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(reportId);
    if (!isUuid) {
      const err = new Error('Invalid report ID format (must be a valid UUID)') as Error & {
        statusCode?: number;
        code?: string;
      };
      err.statusCode = 400;
      err.code = 'VALIDATION_ERROR';
      throw err;
    }

    const report = await this.db
      .selectFrom('reports')
      .where('id', '=', reportId)
      .selectAll()
      .executeTakeFirst();

    if (!report) {
      const err = new Error('Report not found') as Error & { statusCode?: number; code?: string };
      err.statusCode = 404;
      err.code = 'REPORT_NOT_FOUND';
      throw err;
    }

    if (user.role === 'ADMIN') {
      return report;
    }

    if (user.role === 'STUDENT') {
      if (report.reporter_id !== user.id) {
        const err = new Error('Report not found') as Error & { statusCode?: number; code?: string };
        err.statusCode = 404;
        err.code = 'REPORT_NOT_FOUND';
        throw err;
      }
      return report;
    }

    if (user.role === 'STAFF') {
      if (report.assigned_staff_id === user.id) {
        return report;
      }
      if (report.department_id) {
        const hasAccess = await this.checkStaffDepartmentAccess(user.id, report.department_id);
        if (hasAccess) return report;
      }
      const err = new Error('You do not have access to this report') as Error & {
        statusCode?: number;
        code?: string;
      };
      err.statusCode = 403;
      err.code = 'FORBIDDEN';
      throw err;
    }

    const err = new Error('Unauthorized') as Error & { statusCode?: number; code?: string };
    err.statusCode = 403;
    err.code = 'FORBIDDEN';
    throw err;
  }

  // ==========================================
  // 1. Create Report
  // ==========================================
  async createReport(user: AuthenticatedUser, input: CreateReportRequest): Promise<ReportDetail> {
    // 1. Validate complete hierarchy & taxonomy (produces snapshots)
    let classification;
    try {
      classification = await this.taxonomyService.validateReportClassification({
        campusId: input.campusId,
        buildingId: input.buildingId,
        floorId: input.floorId,
        roomAreaId: input.roomAreaId,
        categoryId: input.categoryId,
        priorityId: input.priorityId,
      });
    } catch (e: unknown) {
      const eMsg = e instanceof Error ? e.message : 'Invalid classification';
      const err = new Error(eMsg) as Error & { statusCode?: number; code?: string };
      err.statusCode = 400;
      err.code = 'CLASSIFICATION_INVALID';
      throw err;
    }

    // 2. Server-side department routing from category default
    const category = await this.db
      .selectFrom('issue_categories')
      .where('id', '=', input.categoryId)
      .select(['default_department_id'])
      .executeTakeFirst();

    const departmentId = category?.default_department_id ?? null;

    // 3. Validate and verify media attachments
    if (input.mediaIds && input.mediaIds.length > 0) {
      for (const mediaId of input.mediaIds) {
        const media = await this.db
          .selectFrom('report_media')
          .where('id', '=', mediaId)
          .selectAll()
          .executeTakeFirst();

        if (!media) {
          const err = new Error(`Media attachment ${mediaId} not found`) as Error & {
            statusCode?: number;
            code?: string;
          };
          err.statusCode = 400;
          err.code = 'MEDIA_NOT_FOUND';
          throw err;
        }

        if (media.uploader_id !== user.id) {
          const err = new Error('Cannot attach media uploaded by another user.') as Error & {
            statusCode?: number;
            code?: string;
          };
          err.statusCode = 403;
          err.code = 'MEDIA_ATTACHMENT_FORBIDDEN';
          throw err;
        }

        if (media.report_id !== null) {
          const err = new Error(
            `Media attachment ${mediaId} is already associated with a report.`,
          ) as Error & { statusCode?: number; code?: string };
          err.statusCode = 400;
          err.code = 'MEDIA_ALREADY_ATTACHED';
          throw err;
        }

        // Verify media existence in storage via headObject
        const head = await this.storageProvider.headObject({
          bucket: media.storage_bucket,
          key: media.storage_key,
        });

        if (!head || !head.exists) {
          const err = new Error(
            `Media file for ${media.original_file_name} has not been uploaded to storage.`,
          ) as Error & { statusCode?: number; code?: string };
          err.statusCode = 400;
          err.code = 'MEDIA_UPLOAD_INCOMPLETE';
          throw err;
        }
      }
    }

    const reportId = generateUuidV7();
    const trackingNumber = ReportService.generateTrackingNumber();

    await this.db.transaction().execute(async (trx) => {
      // Insert report
      await trx
        .insertInto('reports')
        .values({
          id: reportId,
          tracking_number: trackingNumber,
          reporter_id: user.id,
          category_id: input.categoryId,
          category_snapshot: classification.snapshots.categorySnapshot,
          priority_id: input.priorityId,
          priority_snapshot: classification.snapshots.prioritySnapshot,
          room_area_id: input.roomAreaId,
          location_snapshot: classification.snapshots.locationSnapshot,
          gps_latitude:
            input.gps?.latitude !== undefined ? sql`${input.gps.latitude}::numeric` : null,
          gps_longitude:
            input.gps?.longitude !== undefined ? sql`${input.gps.longitude}::numeric` : null,
          department_id: departmentId,
          assigned_staff_id: null,
          title: input.title,
          description: input.description,
          current_status: 'SUBMITTED',
          version: 1,
        })
        .execute();

      // Attach & verify media records
      if (input.mediaIds && input.mediaIds.length > 0) {
        await trx
          .updateTable('report_media')
          .set({
            report_id: reportId,
            upload_status: 'VERIFIED',
          })
          .where('id', 'in', input.mediaIds)
          .execute();
      }

      // Record initial status history
      const historyId = generateUuidV7();
      await trx
        .insertInto('report_status_history')
        .values({
          id: historyId,
          report_id: reportId,
          from_status: null,
          to_status: 'SUBMITTED',
          actor_id: user.id,
          actor_role: user.role,
          transition_reason: 'Initial report submission',
          is_automatic: false,
        })
        .execute();

      // Write Transactional Outbox Event
      const outboxId = generateUuidV7();
      await trx
        .insertInto('outbox_events')
        .values({
          id: outboxId,
          event_type: 'REPORT_CREATED',
          aggregate_type: 'report',
          aggregate_id: reportId,
          payload: sql`${JSON.stringify({
            reportId,
            trackingNumber,
            reporterId: user.id,
            categoryId: input.categoryId,
            priorityId: input.priorityId,
            departmentId,
            title: input.title,
          })}::jsonb`,
          status: 'PENDING',
        })
        .execute();

      // Audit Log
      const auditId = generateUuidV7();
      await trx
        .insertInto('audit_logs')
        .values({
          id: auditId,
          actor_id: user.id,
          actor_role: user.role,
          action_type: 'REPORT_CREATED',
          entity_type: 'report',
          entity_id: reportId,
          metadata_after: sql`${JSON.stringify({
            trackingNumber,
            categoryId: input.categoryId,
            priorityId: input.priorityId,
            departmentId,
          })}::jsonb`,
        })
        .execute();

      // Create in-app notification for the reporter
      const notifId = generateUuidV7();
      await trx
        .insertInto('notifications')
        .values({
          id: notifId,
          recipient_id: user.id,
          event_type: 'REPORT_SUBMITTED',
          title: 'Report Submitted',
          body: `Your report "${input.title}" (${trackingNumber}) has been submitted successfully.`,
          action_url: `/reports`,
          is_read: false,
        })
        .execute();
    });

    return this.getReportById(user, reportId);
  }

  // ==========================================
  // 2. Lifecycle State Transitions
  // ==========================================

  // SUBMITTED -> ACKNOWLEDGED
  async acknowledgeReport(
    user: AuthenticatedUser,
    reportId: string,
    input: AcknowledgeReportRequest,
  ): Promise<ReportDetail> {
    const report = await this.verifyReportAccess(user, reportId);

    if (user.role !== 'ADMIN' && user.role !== 'STAFF') {
      const err = new Error('Only staff or admins can acknowledge reports') as Error & {
        statusCode?: number;
      };
      err.statusCode = 403;
      throw err;
    }

    if (report.current_status !== 'SUBMITTED') {
      const err = new Error(
        `Cannot acknowledge report in status '${report.current_status}'. Expected 'SUBMITTED'.`,
      ) as Error & { statusCode?: number; code?: string };
      err.statusCode = 400;
      err.code = 'INVALID_STATE_TRANSITION';
      throw err;
    }

    if (report.version !== input.version) {
      const err = new Error('Report has been modified by another process.') as Error & {
        statusCode?: number;
        code?: string;
      };
      err.statusCode = 409;
      err.code = 'OPTIMISTIC_LOCK_CONFLICT';
      throw err;
    }

    await this.db.transaction().execute(async (trx) => {
      await trx
        .updateTable('reports')
        .set({
          current_status: 'ACKNOWLEDGED',
          acknowledged_at: sql`CURRENT_TIMESTAMP`,
          updated_at: sql`CURRENT_TIMESTAMP`,
          version: sql`version + 1`,
        })
        .where('id', '=', reportId)
        .where('version', '=', input.version)
        .execute();

      const historyId = generateUuidV7();
      await trx
        .insertInto('report_status_history')
        .values({
          id: historyId,
          report_id: reportId,
          from_status: 'SUBMITTED',
          to_status: 'ACKNOWLEDGED',
          actor_id: user.id,
          actor_role: user.role,
          transition_reason: input.comment ?? null,
          is_automatic: false,
        })
        .execute();

      const outboxId = generateUuidV7();
      await trx
        .insertInto('outbox_events')
        .values({
          id: outboxId,
          event_type: 'REPORT_STATUS_CHANGED',
          aggregate_type: 'report',
          aggregate_id: reportId,
          payload: sql`${JSON.stringify({
            reportId,
            fromStatus: 'SUBMITTED',
            toStatus: 'ACKNOWLEDGED',
            actorId: user.id,
          })}::jsonb`,
          status: 'PENDING',
        })
        .execute();

      const auditId = generateUuidV7();
      await trx
        .insertInto('audit_logs')
        .values({
          id: auditId,
          actor_id: user.id,
          actor_role: user.role,
          action_type: 'REPORT_ACKNOWLEDGED',
          entity_type: 'report',
          entity_id: reportId,
          metadata_after: sql`${JSON.stringify({ toStatus: 'ACKNOWLEDGED' })}::jsonb`,
        })
        .execute();

      // Create in-app notification for the reporter
      if (report.reporter_id) {
        const notifId = generateUuidV7();
        await trx
          .insertInto('notifications')
          .values({
            id: notifId,
            recipient_id: report.reporter_id,
            event_type: 'REPORT_STATUS_CHANGED',
            title: 'Complaint Acknowledged',
            body: `Your complaint ${report.tracking_number} has been acknowledged.`,
            action_url: '/reports',
            is_read: false,
          })
          .execute();
      }
    });

    return this.getReportById(user, reportId);
  }

  // ACKNOWLEDGED -> ASSIGNED
  async assignReport(
    user: AuthenticatedUser,
    reportId: string,
    input: AssignReportRequest,
  ): Promise<ReportDetail> {
    const report = await this.verifyReportAccess(user, reportId);

    if (user.role !== 'ADMIN') {
      const canAssign = await this.checkStaffCanAssign(user.id, input.departmentId);
      if (!canAssign) {
        const err = new Error(
          'You do not have assignment authority for the target department.',
        ) as Error & { statusCode?: number; code?: string };
        err.statusCode = 403;
        err.code = 'FORBIDDEN';
        throw err;
      }
    }

    // Strict state check: must be ACKNOWLEDGED
    if (report.current_status !== 'ACKNOWLEDGED') {
      const err = new Error(
        `Cannot assign report in status '${report.current_status}'. Report must be 'ACKNOWLEDGED' before assignment.`,
      ) as Error & { statusCode?: number; code?: string };
      err.statusCode = 400;
      err.code = 'INVALID_STATE_TRANSITION';
      throw err;
    }

    if (report.version !== input.version) {
      const err = new Error('Report has been modified by another process.') as Error & {
        statusCode?: number;
        code?: string;
      };
      err.statusCode = 409;
      err.code = 'OPTIMISTIC_LOCK_CONFLICT';
      throw err;
    }

    // Verify department exists
    const dept = await this.db
      .selectFrom('departments')
      .where('id', '=', input.departmentId)
      .where('is_active', '=', true)
      .select('id')
      .executeTakeFirst();

    if (!dept) {
      const err = new Error('Target department does not exist or is inactive') as Error & {
        statusCode?: number;
      };
      err.statusCode = 400;
      throw err;
    }

    // Verify assigned staff if provided
    if (input.assignedStaffId) {
      const staffUser = await this.db
        .selectFrom('users')
        .where('id', '=', input.assignedStaffId)
        .where('role', '=', 'STAFF')
        .where('is_active', '=', true)
        .select('id')
        .executeTakeFirst();

      if (!staffUser) {
        const err = new Error('Assigned user is not an active staff member') as Error & {
          statusCode?: number;
        };
        err.statusCode = 400;
        throw err;
      }
    }

    await this.db.transaction().execute(async (trx) => {
      await trx
        .updateTable('reports')
        .set({
          current_status: 'ASSIGNED',
          department_id: input.departmentId,
          assigned_staff_id: input.assignedStaffId ?? null,
          assigned_at: sql`CURRENT_TIMESTAMP`,
          updated_at: sql`CURRENT_TIMESTAMP`,
          version: sql`version + 1`,
        })
        .where('id', '=', reportId)
        .where('version', '=', input.version)
        .execute();

      // Assignment history
      const assignmentId = generateUuidV7();
      await trx
        .insertInto('report_assignment_history')
        .values({
          id: assignmentId,
          report_id: reportId,
          previous_department_id: report.department_id,
          new_department_id: input.departmentId,
          previous_staff_id: report.assigned_staff_id,
          new_staff_id: input.assignedStaffId ?? null,
          assigned_by_id: user.id,
          reassignment_reason: input.reason ?? null,
        })
        .execute();

      // Status history
      const historyId = generateUuidV7();
      await trx
        .insertInto('report_status_history')
        .values({
          id: historyId,
          report_id: reportId,
          from_status: 'ACKNOWLEDGED',
          to_status: 'ASSIGNED',
          actor_id: user.id,
          actor_role: user.role,
          transition_reason: input.reason ?? null,
          is_automatic: false,
        })
        .execute();

      // Outbox
      const outboxId = generateUuidV7();
      await trx
        .insertInto('outbox_events')
        .values({
          id: outboxId,
          event_type: 'REPORT_ASSIGNED',
          aggregate_type: 'report',
          aggregate_id: reportId,
          payload: sql`${JSON.stringify({
            reportId,
            departmentId: input.departmentId,
            assignedStaffId: input.assignedStaffId ?? null,
            assignedById: user.id,
          })}::jsonb`,
          status: 'PENDING',
        })
        .execute();

      // Audit Log
      const auditId = generateUuidV7();
      await trx
        .insertInto('audit_logs')
        .values({
          id: auditId,
          actor_id: user.id,
          actor_role: user.role,
          action_type: 'REPORT_ASSIGNED',
          entity_type: 'report',
          entity_id: reportId,
          metadata_after: sql`${JSON.stringify({
            departmentId: input.departmentId,
            assignedStaffId: input.assignedStaffId ?? null,
          })}::jsonb`,
        })
        .execute();
    });

    return this.getReportById(user, reportId);
  }

  // Reassign Report
  async reassignReport(
    user: AuthenticatedUser,
    reportId: string,
    input: ReassignReportRequest,
  ): Promise<ReportDetail> {
    const report = await this.verifyReportAccess(user, reportId);

    if (user.role !== 'ADMIN') {
      const canAssign = await this.checkStaffCanAssign(user.id, input.departmentId);
      if (!canAssign) {
        const err = new Error(
          'You do not have reassignment authority for the target department.',
        ) as Error & { statusCode?: number; code?: string };
        err.statusCode = 403;
        err.code = 'FORBIDDEN';
        throw err;
      }
    }

    if (report.version !== input.version) {
      const err = new Error('Report has been modified by another process.') as Error & {
        statusCode?: number;
        code?: string;
      };
      err.statusCode = 409;
      err.code = 'OPTIMISTIC_LOCK_CONFLICT';
      throw err;
    }

    await this.db.transaction().execute(async (trx) => {
      await trx
        .updateTable('reports')
        .set({
          department_id: input.departmentId,
          assigned_staff_id: input.assignedStaffId ?? null,
          updated_at: sql`CURRENT_TIMESTAMP`,
          version: sql`version + 1`,
        })
        .where('id', '=', reportId)
        .where('version', '=', input.version)
        .execute();

      const assignmentId = generateUuidV7();
      await trx
        .insertInto('report_assignment_history')
        .values({
          id: assignmentId,
          report_id: reportId,
          previous_department_id: report.department_id,
          new_department_id: input.departmentId,
          previous_staff_id: report.assigned_staff_id,
          new_staff_id: input.assignedStaffId ?? null,
          assigned_by_id: user.id,
          reassignment_reason: input.reason ?? null,
        })
        .execute();

      const outboxId = generateUuidV7();
      await trx
        .insertInto('outbox_events')
        .values({
          id: outboxId,
          event_type: 'REPORT_REASSIGNED',
          aggregate_type: 'report',
          aggregate_id: reportId,
          payload: sql`${JSON.stringify({
            reportId,
            departmentId: input.departmentId,
            assignedStaffId: input.assignedStaffId ?? null,
            assignedById: user.id,
          })}::jsonb`,
          status: 'PENDING',
        })
        .execute();

      const auditId = generateUuidV7();
      await trx
        .insertInto('audit_logs')
        .values({
          id: auditId,
          actor_id: user.id,
          actor_role: user.role,
          action_type: 'REPORT_REASSIGNED',
          entity_type: 'report',
          entity_id: reportId,
          metadata_after: sql`${JSON.stringify({
            departmentId: input.departmentId,
            assignedStaffId: input.assignedStaffId ?? null,
          })}::jsonb`,
        })
        .execute();
    });

    return this.getReportById(user, reportId);
  }

  // ASSIGNED -> IN_PROGRESS
  async startProgress(
    user: AuthenticatedUser,
    reportId: string,
    input: StartProgressRequest,
  ): Promise<ReportDetail> {
    const report = await this.verifyReportAccess(user, reportId);

    if (user.role !== 'ADMIN' && user.role !== 'STAFF') {
      const err = new Error('Only staff or admins can start work on reports') as Error & {
        statusCode?: number;
      };
      err.statusCode = 403;
      throw err;
    }

    if (report.current_status !== 'ASSIGNED') {
      const err = new Error(
        `Cannot start progress on report in status '${report.current_status}'. Expected 'ASSIGNED'.`,
      ) as Error & { statusCode?: number; code?: string };
      err.statusCode = 400;
      err.code = 'INVALID_STATE_TRANSITION';
      throw err;
    }

    if (report.version !== input.version) {
      const err = new Error('Report has been modified by another process.') as Error & {
        statusCode?: number;
        code?: string;
      };
      err.statusCode = 409;
      err.code = 'OPTIMISTIC_LOCK_CONFLICT';
      throw err;
    }

    await this.db.transaction().execute(async (trx) => {
      await trx
        .updateTable('reports')
        .set({
          current_status: 'IN_PROGRESS',
          in_progress_at: sql`CURRENT_TIMESTAMP`,
          updated_at: sql`CURRENT_TIMESTAMP`,
          version: sql`version + 1`,
        })
        .where('id', '=', reportId)
        .where('version', '=', input.version)
        .execute();

      const historyId = generateUuidV7();
      await trx
        .insertInto('report_status_history')
        .values({
          id: historyId,
          report_id: reportId,
          from_status: 'ASSIGNED',
          to_status: 'IN_PROGRESS',
          actor_id: user.id,
          actor_role: user.role,
          transition_reason: 'Work started by assigned staff',
          is_automatic: false,
        })
        .execute();

      const outboxId = generateUuidV7();
      await trx
        .insertInto('outbox_events')
        .values({
          id: outboxId,
          event_type: 'REPORT_STATUS_CHANGED',
          aggregate_type: 'report',
          aggregate_id: reportId,
          payload: sql`${JSON.stringify({
            reportId,
            fromStatus: 'ASSIGNED',
            toStatus: 'IN_PROGRESS',
            actorId: user.id,
          })}::jsonb`,
          status: 'PENDING',
        })
        .execute();

      const auditId = generateUuidV7();
      await trx
        .insertInto('audit_logs')
        .values({
          id: auditId,
          actor_id: user.id,
          actor_role: user.role,
          action_type: 'REPORT_STARTED',
          entity_type: 'report',
          entity_id: reportId,
          metadata_after: sql`${JSON.stringify({ toStatus: 'IN_PROGRESS' })}::jsonb`,
        })
        .execute();

      // Create in-app notification for the reporter
      if (report.reporter_id) {
        const notifId = generateUuidV7();
        await trx
          .insertInto('notifications')
          .values({
            id: notifId,
            recipient_id: report.reporter_id,
            event_type: 'REPORT_STATUS_CHANGED',
            title: 'Complaint In Progress',
            body: `Your complaint ${report.tracking_number} is now In Progress.`,
            action_url: '/reports',
            is_read: false,
          })
          .execute();
      }
    });

    return this.getReportById(user, reportId);
  }

  // IN_PROGRESS -> RESOLVED
  async resolveReport(
    user: AuthenticatedUser,
    reportId: string,
    input: ResolveReportRequest,
  ): Promise<ReportDetail> {
    const report = await this.verifyReportAccess(user, reportId);

    if (user.role !== 'ADMIN' && user.role !== 'STAFF') {
      const err = new Error('Only staff or admins can mark reports as resolved') as Error & {
        statusCode?: number;
      };
      err.statusCode = 403;
      throw err;
    }

    if (report.current_status !== 'IN_PROGRESS') {
      const err = new Error(
        `Cannot resolve report in status '${report.current_status}'. Expected 'IN_PROGRESS'.`,
      ) as Error & { statusCode?: number; code?: string };
      err.statusCode = 400;
      err.code = 'INVALID_STATE_TRANSITION';
      throw err;
    }

    if (report.version !== input.version) {
      const err = new Error('Report has been modified by another process.') as Error & {
        statusCode?: number;
        code?: string;
      };
      err.statusCode = 409;
      err.code = 'OPTIMISTIC_LOCK_CONFLICT';
      throw err;
    }

    // Validate resolution media if provided
    if (input.mediaIds && input.mediaIds.length > 0) {
      for (const mediaId of input.mediaIds) {
        const media = await this.db
          .selectFrom('report_media')
          .where('id', '=', mediaId)
          .selectAll()
          .executeTakeFirst();

        if (!media) {
          const err = new Error(`Media attachment ${mediaId} not found`) as Error & {
            statusCode?: number;
          };
          err.statusCode = 400;
          throw err;
        }

        const head = await this.storageProvider.headObject({
          bucket: media.storage_bucket,
          key: media.storage_key,
        });

        if (!head || !head.exists) {
          const err = new Error(
            `Media upload ${media.original_file_name} not found in storage`,
          ) as Error & {
            statusCode?: number;
          };
          err.statusCode = 400;
          throw err;
        }
      }
    }

    await this.db.transaction().execute(async (trx) => {
      await trx
        .updateTable('reports')
        .set({
          current_status: 'RESOLVED',
          resolved_at: sql`CURRENT_TIMESTAMP`,
          updated_at: sql`CURRENT_TIMESTAMP`,
          version: sql`version + 1`,
        })
        .where('id', '=', reportId)
        .where('version', '=', input.version)
        .execute();

      if (input.mediaIds && input.mediaIds.length > 0) {
        await trx
          .updateTable('report_media')
          .set({
            report_id: reportId,
            upload_status: 'VERIFIED',
          })
          .where('id', 'in', input.mediaIds)
          .execute();
      }

      if (input.resolutionNotes) {
        const noteId = generateUuidV7();
        await trx
          .insertInto('report_progress_notes')
          .values({
            id: noteId,
            report_id: reportId,
            author_id: user.id,
            author_role: user.role,
            note_text: input.resolutionNotes,
            visibility_scope: 'PUBLIC',
          })
          .execute();
      }

      const historyId = generateUuidV7();
      await trx
        .insertInto('report_status_history')
        .values({
          id: historyId,
          report_id: reportId,
          from_status: 'IN_PROGRESS',
          to_status: 'RESOLVED',
          actor_id: user.id,
          actor_role: user.role,
          transition_reason: input.resolutionNotes ?? 'Work marked resolved by staff',
          is_automatic: false,
        })
        .execute();

      const outboxId = generateUuidV7();
      await trx
        .insertInto('outbox_events')
        .values({
          id: outboxId,
          event_type: 'REPORT_RESOLVED',
          aggregate_type: 'report',
          aggregate_id: reportId,
          payload: sql`${JSON.stringify({
            reportId,
            resolvedById: user.id,
            resolvedAt: new Date().toISOString(),
          })}::jsonb`,
          status: 'PENDING',
        })
        .execute();

      const auditId = generateUuidV7();
      await trx
        .insertInto('audit_logs')
        .values({
          id: auditId,
          actor_id: user.id,
          actor_role: user.role,
          action_type: 'REPORT_RESOLVED',
          entity_type: 'report',
          entity_id: reportId,
          metadata_after: sql`${JSON.stringify({ toStatus: 'RESOLVED' })}::jsonb`,
        })
        .execute();

      // Create in-app notification for the reporter
      if (report.reporter_id) {
        const notifId = generateUuidV7();
        await trx
          .insertInto('notifications')
          .values({
            id: notifId,
            recipient_id: report.reporter_id,
            event_type: 'REPORT_STATUS_CHANGED',
            title: 'Complaint Resolved',
            body: `Your complaint ${report.tracking_number} has been resolved.`,
            action_url: '/reports',
            is_read: false,
          })
          .execute();
      }
    });

    return this.getReportById(user, reportId);
  }

  // RESOLVED -> STUDENT_CONFIRMED -> CLOSED (Reporter Student only)
  async confirmResolution(
    user: AuthenticatedUser,
    reportId: string,
    input: ConfirmResolutionRequest,
  ): Promise<ReportDetail> {
    const report = await this.verifyReportAccess(user, reportId);

    // Strictly reporter only
    if (report.reporter_id !== user.id) {
      const err = new Error(
        'Only the student who submitted this report can confirm its resolution.',
      ) as Error & { statusCode?: number; code?: string };
      err.statusCode = 403;
      err.code = 'CONFIRMATION_FORBIDDEN';
      throw err;
    }

    if (report.current_status !== 'RESOLVED') {
      const err = new Error(
        `Cannot confirm report in status '${report.current_status}'. Expected 'RESOLVED'.`,
      ) as Error & { statusCode?: number; code?: string };
      err.statusCode = 400;
      err.code = 'INVALID_STATE_TRANSITION';
      throw err;
    }

    if (report.version !== input.version) {
      const err = new Error('Report has been modified by another process.') as Error & {
        statusCode?: number;
        code?: string;
      };
      err.statusCode = 409;
      err.code = 'OPTIMISTIC_LOCK_CONFLICT';
      throw err;
    }

    await this.db.transaction().execute(async (trx) => {
      // 1. Transition report to CLOSED
      await trx
        .updateTable('reports')
        .set({
          current_status: 'CLOSED',
          closed_at: sql`CURRENT_TIMESTAMP`,
          updated_at: sql`CURRENT_TIMESTAMP`,
          version: sql`version + 1`,
        })
        .where('id', '=', reportId)
        .where('version', '=', input.version)
        .execute();

      // 2. Status History: Step 1: RESOLVED -> STUDENT_CONFIRMED
      const historyId1 = generateUuidV7();
      await trx
        .insertInto('report_status_history')
        .values({
          id: historyId1,
          report_id: reportId,
          from_status: 'RESOLVED',
          to_status: 'STUDENT_CONFIRMED',
          actor_id: user.id,
          actor_role: 'STUDENT',
          transition_reason: input.feedback ?? 'Resolution confirmed by student',
          is_automatic: false,
        })
        .execute();

      // 3. Status History: Step 2: STUDENT_CONFIRMED -> CLOSED
      const historyId2 = generateUuidV7();
      await trx
        .insertInto('report_status_history')
        .values({
          id: historyId2,
          report_id: reportId,
          from_status: 'STUDENT_CONFIRMED',
          to_status: 'CLOSED',
          actor_id: user.id,
          actor_role: 'STUDENT',
          transition_reason: 'Closed upon student confirmation',
          is_automatic: false,
        })
        .execute();

      // 4. Outbox event
      const outboxId = generateUuidV7();
      await trx
        .insertInto('outbox_events')
        .values({
          id: outboxId,
          event_type: 'REPORT_CLOSED',
          aggregate_type: 'report',
          aggregate_id: reportId,
          payload: sql`${JSON.stringify({
            reportId,
            confirmedBy: user.id,
            isAutomatic: false,
            closureType: 'STUDENT_CONFIRMED',
            closedAt: new Date().toISOString(),
          })}::jsonb`,
          status: 'PENDING',
        })
        .execute();

      // 5. Audit log
      const auditId = generateUuidV7();
      await trx
        .insertInto('audit_logs')
        .values({
          id: auditId,
          actor_id: user.id,
          actor_role: user.role,
          action_type: 'REPORT_CONFIRMED_CLOSED',
          entity_type: 'report',
          entity_id: reportId,
          metadata_after: sql`${JSON.stringify({
            toStatus: 'CLOSED',
            closureType: 'STUDENT_CONFIRMED',
            isAutomatic: false,
          })}::jsonb`,
        })
        .execute();
    });

    return this.getReportById(user, reportId);
  }

  // RESOLVED -> IN_PROGRESS (Student Rejection / Reopen)
  async rejectResolution(
    user: AuthenticatedUser,
    reportId: string,
    input: RejectResolutionRequest,
  ): Promise<ReportDetail> {
    const report = await this.verifyReportAccess(user, reportId);

    // Strictly reporter only
    if (report.reporter_id !== user.id) {
      const err = new Error(
        'Only the student who submitted this report can reject its resolution.',
      ) as Error & { statusCode?: number; code?: string };
      err.statusCode = 403;
      err.code = 'REJECTION_FORBIDDEN';
      throw err;
    }

    if (report.current_status !== 'RESOLVED') {
      const err = new Error(
        `Cannot reject resolution in status '${report.current_status}'. Expected 'RESOLVED'.`,
      ) as Error & { statusCode?: number; code?: string };
      err.statusCode = 400;
      err.code = 'INVALID_STATE_TRANSITION';
      throw err;
    }

    if (report.version !== input.version) {
      const err = new Error('Report has been modified by another process.') as Error & {
        statusCode?: number;
        code?: string;
      };
      err.statusCode = 409;
      err.code = 'OPTIMISTIC_LOCK_CONFLICT';
      throw err;
    }

    await this.db.transaction().execute(async (trx) => {
      await trx
        .updateTable('reports')
        .set({
          current_status: 'IN_PROGRESS',
          reopened_at: sql`CURRENT_TIMESTAMP`,
          resolved_at: null,
          updated_at: sql`CURRENT_TIMESTAMP`,
          version: sql`version + 1`,
        })
        .where('id', '=', reportId)
        .where('version', '=', input.version)
        .execute();

      // Record rejection note
      const noteId = generateUuidV7();
      await trx
        .insertInto('report_progress_notes')
        .values({
          id: noteId,
          report_id: reportId,
          author_id: user.id,
          author_role: user.role,
          note_text: `[Reopened by student]: ${input.rejectionReason}`,
          visibility_scope: 'PUBLIC',
        })
        .execute();

      const historyId = generateUuidV7();
      await trx
        .insertInto('report_status_history')
        .values({
          id: historyId,
          report_id: reportId,
          from_status: 'RESOLVED',
          to_status: 'IN_PROGRESS',
          actor_id: user.id,
          actor_role: user.role,
          transition_reason: input.rejectionReason,
          is_automatic: false,
        })
        .execute();

      const outboxId = generateUuidV7();
      await trx
        .insertInto('outbox_events')
        .values({
          id: outboxId,
          event_type: 'REPORT_REOPENED',
          aggregate_type: 'report',
          aggregate_id: reportId,
          payload: sql`${JSON.stringify({
            reportId,
            reopenedBy: user.id,
            rejectionReason: input.rejectionReason,
          })}::jsonb`,
          status: 'PENDING',
        })
        .execute();

      const auditId = generateUuidV7();
      await trx
        .insertInto('audit_logs')
        .values({
          id: auditId,
          actor_id: user.id,
          actor_role: user.role,
          action_type: 'REPORT_REOPENED',
          entity_type: 'report',
          entity_id: reportId,
          metadata_after: sql`${JSON.stringify({
            toStatus: 'IN_PROGRESS',
            reason: input.rejectionReason,
          })}::jsonb`,
        })
        .execute();
    });

    return this.getReportById(user, reportId);
  }

  // ==========================================
  // 3. Progress Notes
  // ==========================================
  async addProgressNote(
    user: AuthenticatedUser,
    reportId: string,
    input: CreateProgressNoteRequest,
  ): Promise<ReportProgressNoteItem> {
    await this.verifyReportAccess(user, reportId);

    // Students cannot create internal notes
    if (user.role === 'STUDENT') {
      if (input.visibilityScope === 'INTERNAL') {
        const err = new Error('Students cannot create internal progress notes') as Error & {
          statusCode?: number;
          code?: string;
        };
        err.statusCode = 403;
        err.code = 'FORBIDDEN_NOTE_SCOPE';
        throw err;
      }
    }

    const noteId = generateUuidV7();
    await this.db.transaction().execute(async (trx) => {
      await trx
        .insertInto('report_progress_notes')
        .values({
          id: noteId,
          report_id: reportId,
          author_id: user.id,
          author_role: user.role,
          note_text: input.noteText,
          visibility_scope: input.visibilityScope,
        })
        .execute();

      const outboxId = generateUuidV7();
      await trx
        .insertInto('outbox_events')
        .values({
          id: outboxId,
          event_type: 'REPORT_NOTE_ADDED',
          aggregate_type: 'report',
          aggregate_id: reportId,
          payload: sql`${JSON.stringify({
            reportId,
            noteId,
            authorId: user.id,
            authorRole: user.role,
            visibilityScope: input.visibilityScope,
          })}::jsonb`,
          status: 'PENDING',
        })
        .execute();
    });

    const note = await this.db
      .selectFrom('report_progress_notes')
      .where('id', '=', noteId)
      .selectAll()
      .executeTakeFirstOrThrow();

    return {
      id: note.id,
      reportId: note.report_id,
      authorId: note.author_id,
      authorRole: note.author_role,
      noteText: note.note_text,
      visibilityScope: note.visibility_scope as 'PUBLIC' | 'INTERNAL',
      createdAt: note.created_at.toISOString(),
      updatedAt: note.updated_at.toISOString(),
    };
  }

  // ==========================================
  // 4. Report Retrieval
  // ==========================================
  async getReportById(user: AuthenticatedUser, reportId: string): Promise<ReportDetail> {
    const report = await this.verifyReportAccess(user, reportId);

    // Fetch media attachments
    const mediaRows = await this.db
      .selectFrom('report_media')
      .where('report_id', '=', reportId)
      .where('deleted_at', 'is', null)
      .selectAll()
      .execute();

    return {
      id: report.id,
      trackingNumber: report.tracking_number,
      reporterId: report.reporter_id,
      categoryId: report.category_id,
      categorySnapshot: report.category_snapshot,
      priorityId: report.priority_id,
      prioritySnapshot: report.priority_snapshot,
      roomAreaId: report.room_area_id,
      locationSnapshot: report.location_snapshot,
      gpsLatitude: report.gps_latitude !== null ? Number(report.gps_latitude) : null,
      gpsLongitude: report.gps_longitude !== null ? Number(report.gps_longitude) : null,
      departmentId: report.department_id ?? null,
      assignedStaffId: report.assigned_staff_id ?? null,
      title: report.title,
      description: report.description,
      currentStatus: report.current_status as ReportDetail['currentStatus'],
      version: report.version,
      createdAt: report.created_at.toISOString(),
      acknowledgedAt: report.acknowledged_at ? report.acknowledged_at.toISOString() : null,
      assignedAt: report.assigned_at ? report.assigned_at.toISOString() : null,
      inProgressAt: report.in_progress_at ? report.in_progress_at.toISOString() : null,
      resolvedAt: report.resolved_at ? report.resolved_at.toISOString() : null,
      closedAt: report.closed_at ? report.closed_at.toISOString() : null,
      autoClosedAt: report.auto_closed_at ? report.auto_closed_at.toISOString() : null,
      reopenedAt: report.reopened_at ? report.reopened_at.toISOString() : null,
      updatedAt: report.updated_at.toISOString(),
      media: mediaRows.map((m) => ({
        id: m.id,
        fileName: m.original_file_name,
        mimeType: m.mime_type,
        fileSizeBytes: Number(m.file_size_bytes),
        uploadStatus: m.upload_status,
        url: `/api/v1/media/${m.id}/content`,
      })),
    };
  }

  async getReportTimeline(user: AuthenticatedUser, reportId: string): Promise<ReportTimeline> {
    await this.verifyReportAccess(user, reportId);

    // 1. Status history
    const statusHistory = await this.db
      .selectFrom('report_status_history')
      .where('report_id', '=', reportId)
      .orderBy('created_at', 'asc')
      .selectAll()
      .execute();

    // 2. Assignment history
    const assignmentHistory = await this.db
      .selectFrom('report_assignment_history')
      .where('report_id', '=', reportId)
      .orderBy('assigned_at', 'asc')
      .selectAll()
      .execute();

    // 3. Progress notes (Strip internal notes for students!)
    let notesQuery = this.db.selectFrom('report_progress_notes').where('report_id', '=', reportId);

    if (user.role === 'STUDENT') {
      notesQuery = notesQuery.where('visibility_scope', '=', 'PUBLIC');
    }

    const progressNotes = await notesQuery.orderBy('created_at', 'asc').selectAll().execute();

    return {
      reportId,
      statusHistory: statusHistory.map((sh) => ({
        id: sh.id,
        reportId: sh.report_id,
        fromStatus: sh.from_status,
        toStatus: sh.to_status,
        actorId: sh.actor_id,
        actorRole: sh.actor_role,
        transitionReason: sh.transition_reason,
        isAutomatic: sh.is_automatic,
        createdAt: sh.created_at.toISOString(),
      })),
      assignmentHistory: assignmentHistory.map((ah) => ({
        id: ah.id,
        reportId: ah.report_id,
        previousDepartmentId: ah.previous_department_id,
        newDepartmentId: ah.new_department_id,
        previousStaffId: ah.previous_staff_id,
        newStaffId: ah.new_staff_id,
        assignedById: ah.assigned_by_id,
        reassignmentReason: ah.reassignment_reason,
        assignedAt: ah.assigned_at.toISOString(),
      })),
      progressNotes: progressNotes.map((pn) => ({
        id: pn.id,
        reportId: pn.report_id,
        authorId: pn.author_id,
        authorRole: pn.author_role,
        noteText: pn.note_text,
        visibilityScope: pn.visibility_scope as 'PUBLIC' | 'INTERNAL',
        createdAt: pn.created_at.toISOString(),
        updatedAt: pn.updated_at.toISOString(),
      })),
    };
  }

  // ==========================================
  // 5. Query / List Reports
  // ==========================================
  async listReports(
    user: AuthenticatedUser,
    queryParams: ReportFilterQueryParams,
    scope: 'STUDENT_OWN' | 'STAFF_ASSIGNED' | 'STAFF_DEPARTMENT' | 'ADMIN_GLOBAL',
    departmentIdScope?: string,
  ): Promise<ReportListResponse> {
    const limit = queryParams.limit || 20;
    let query = this.db.selectFrom('reports').selectAll();

    if (scope === 'STUDENT_OWN') {
      query = query.where('reporter_id', '=', user.id);
    } else if (scope === 'STAFF_ASSIGNED') {
      query = query.where('assigned_staff_id', '=', user.id);
    } else if (scope === 'STAFF_DEPARTMENT') {
      if (departmentIdScope) {
        query = query.where('department_id', '=', departmentIdScope);
      }
    } else if (scope === 'ADMIN_GLOBAL') {
      if (queryParams.departmentId) {
        query = query.where('department_id', '=', queryParams.departmentId);
      }
    }

    if (queryParams.status) {
      const statuses = queryParams.status.split(',').map((s) => s.trim());
      query = query.where('current_status', 'in', statuses);
    }

    if (queryParams.categoryId) {
      query = query.where('category_id', '=', queryParams.categoryId);
    }

    if (queryParams.priorityId) {
      query = query.where('priority_id', '=', queryParams.priorityId);
    }

    const rows = await query
      .orderBy('created_at', 'desc')
      .limit(limit + 1)
      .execute();

    const hasMore = rows.length > limit;
    const items = hasMore ? rows.slice(0, limit) : rows;

    return {
      data: items.map((report) => ({
        id: report.id,
        trackingNumber: report.tracking_number,
        reporterId: report.reporter_id,
        categoryId: report.category_id,
        categorySnapshot: report.category_snapshot,
        priorityId: report.priority_id,
        prioritySnapshot: report.priority_snapshot,
        roomAreaId: report.room_area_id,
        locationSnapshot: report.location_snapshot,
        gpsLatitude: report.gps_latitude !== null ? Number(report.gps_latitude) : null,
        gpsLongitude: report.gps_longitude !== null ? Number(report.gps_longitude) : null,
        departmentId: report.department_id ?? null,
        assignedStaffId: report.assigned_staff_id ?? null,
        title: report.title,
        description: report.description,
        currentStatus: report.current_status as ReportDetail['currentStatus'],
        version: report.version,
        createdAt: report.created_at.toISOString(),
        acknowledgedAt: report.acknowledged_at ? report.acknowledged_at.toISOString() : null,
        assignedAt: report.assigned_at ? report.assigned_at.toISOString() : null,
        inProgressAt: report.in_progress_at ? report.in_progress_at.toISOString() : null,
        resolvedAt: report.resolved_at ? report.resolved_at.toISOString() : null,
        closedAt: report.closed_at ? report.closed_at.toISOString() : null,
        autoClosedAt: report.auto_closed_at ? report.auto_closed_at.toISOString() : null,
        reopenedAt: report.reopened_at ? report.reopened_at.toISOString() : null,
        updatedAt: report.updated_at.toISOString(),
      })),
      pagination: {
        limit,
        hasMore,
        nextCursor: null,
      },
    };
  }
}
