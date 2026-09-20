import { Kysely, sql } from 'kysely';
import {
  UpdateStudentProfileRequest,
  UpdateStaffProfileRequest,
  AdminUpdateUserRoleRequest,
  StudentProfileDetail,
  StaffProfileDetail,
  DepartmentMembership,
  DepartmentScope,
} from '@oncampus/shared';
import { Database } from '../db/types.js';
import { generateUuidV7, getDb } from '../db/client.js';
import { IdentityProvider } from '../auth/types.js';
import { StorageProvider } from '../storage/types.js';

export class UserService {
  constructor(
    private customDb?: Kysely<Database> | null,
    private storageProvider?: StorageProvider | null,
  ) {}

  private get db(): Kysely<Database> {
    return this.customDb || getDb();
  }

  async getStudentProfile(userId: string): Promise<StudentProfileDetail> {
    const sp = await this.db
      .selectFrom('student_profiles')
      .where('user_id', '=', userId)
      .selectAll()
      .executeTakeFirst();

    if (!sp) {
      throw new Error('Student profile not found');
    }

    return {
      userId: sp.user_id,
      studentIdNumber: sp.student_id_number,
      academicDepartment: sp.academic_department ?? null,
      enrollmentYear: sp.enrollment_year ?? null,
      phoneNumber: sp.phone_number ?? null,
      createdAt: sp.created_at.toISOString(),
      updatedAt: sp.updated_at.toISOString(),
    };
  }

  async updateStudentProfile(
    userId: string,
    input: UpdateStudentProfileRequest,
  ): Promise<StudentProfileDetail> {
    const existing = await this.db
      .selectFrom('student_profiles')
      .where('user_id', '=', userId)
      .selectAll()
      .executeTakeFirst();

    if (!existing) {
      throw new Error('Student profile not found');
    }

    const updateValues: Record<string, unknown> = {
      updated_at: sql`CURRENT_TIMESTAMP`,
    };

    if (input.phoneNumber !== undefined) {
      updateValues.phone_number = input.phoneNumber;
    }
    if (input.academicDepartment !== undefined) {
      updateValues.academic_department = input.academicDepartment;
    }

    await this.db
      .updateTable('student_profiles')
      .set(updateValues)
      .where('user_id', '=', userId)
      .execute();

    return this.getStudentProfile(userId);
  }

  async getStaffProfile(userId: string): Promise<StaffProfileDetail> {
    const stp = await this.db
      .selectFrom('staff_profiles')
      .where('user_id', '=', userId)
      .selectAll()
      .executeTakeFirst();

    if (!stp) {
      throw new Error('Staff profile not found');
    }

    const memberships = await this.db
      .selectFrom('department_memberships as dm')
      .innerJoin('departments as d', 'd.id', 'dm.department_id')
      .where('dm.user_id', '=', userId)
      .where('d.is_active', '=', true)
      .select([
        'dm.id as id',
        'd.id as departmentId',
        'd.code as departmentCode',
        'd.name as departmentName',
        'dm.is_primary as isPrimary',
      ])
      .execute();

    const scopes = await this.db
      .selectFrom('staff_department_scopes as sds')
      .innerJoin('departments as d', 'd.id', 'sds.department_id')
      .where('sds.user_id', '=', userId)
      .where('d.is_active', '=', true)
      .select([
        'd.id as departmentId',
        'd.code as departmentCode',
        'd.name as departmentName',
        'sds.can_assign_reports as canAssignReports',
        'sds.can_view_department_analytics as canViewDepartmentAnalytics',
        'sds.can_manage_department_staff as canManageDepartmentStaff',
      ])
      .execute();

    return {
      userId: stp.user_id,
      employeeIdNumber: stp.employee_id_number,
      officeLocation: stp.office_location ?? null,
      title: stp.title ?? null,
      operationalStatus: stp.operational_status,
      departmentMemberships: memberships.map((m) => ({
        id: m.id,
        departmentId: m.departmentId,
        departmentCode: m.departmentCode,
        departmentName: m.departmentName,
        isPrimary: m.isPrimary,
      })),
      departmentScopes: scopes.map((s) => ({
        departmentId: s.departmentId,
        departmentCode: s.departmentCode,
        departmentName: s.departmentName,
        canAssignReports: s.canAssignReports,
        canViewDepartmentAnalytics: s.canViewDepartmentAnalytics,
        canManageDepartmentStaff: s.canManageDepartmentStaff,
      })),
      createdAt: stp.created_at.toISOString(),
      updatedAt: stp.updated_at.toISOString(),
    };
  }

  async updateStaffProfile(
    userId: string,
    input: UpdateStaffProfileRequest,
  ): Promise<StaffProfileDetail> {
    const existing = await this.db
      .selectFrom('staff_profiles')
      .where('user_id', '=', userId)
      .selectAll()
      .executeTakeFirst();

    if (!existing) {
      throw new Error('Staff profile not found');
    }

    const updateValues: Record<string, unknown> = {
      updated_at: sql`CURRENT_TIMESTAMP`,
    };

    if (input.officeLocation !== undefined) {
      updateValues.office_location = input.officeLocation;
    }
    if (input.title !== undefined) {
      updateValues.title = input.title;
    }

    await this.db
      .updateTable('staff_profiles')
      .set(updateValues)
      .where('user_id', '=', userId)
      .execute();

    return this.getStaffProfile(userId);
  }

  async adminUpdateUserRoleAndScopes(
    adminUserId: string,
    targetUserId: string,
    input: AdminUpdateUserRoleRequest,
  ): Promise<{
    id: string;
    email: string;
    fullName: string;
    role: string;
    departmentMemberships: DepartmentMembership[];
    departmentScopes: DepartmentScope[];
  }> {
    const user = await this.db
      .selectFrom('users')
      .where('id', '=', targetUserId)
      .selectAll()
      .executeTakeFirst();

    if (!user) {
      throw new Error('Target user not found');
    }

    // Prevent demoting the last active administrator
    if (user.role === 'ADMIN' && input.role !== 'ADMIN') {
      const adminCount = await this.db
        .selectFrom('users')
        .where('role', '=', 'ADMIN')
        .where('is_active', '=', true)
        .select(sql<number>`count(*)`.as('count'))
        .executeTakeFirst();

      if (Number(adminCount?.count || 0) <= 1) {
        const error = Object.assign(new Error('Cannot demote the last remaining active Administrator'), {
          code: 'LAST_ADMIN_DEMOTION_FORBIDDEN',
        });
        throw error;
      }
    }

    // Validate all referenced departments
    const deptIds = new Set<string>();
    if (input.departmentMemberships) {
      input.departmentMemberships.forEach((m) => deptIds.add(m.departmentId));
    }
    if (input.departmentScopes) {
      input.departmentScopes.forEach((s) => deptIds.add(s.departmentId));
    }

    if (deptIds.size > 0) {
      const activeDepts = await this.db
        .selectFrom('departments')
        .where('id', 'in', Array.from(deptIds))
        .where('is_active', '=', true)
        .select(['id'])
        .execute();

      if (activeDepts.length !== deptIds.size) {
        throw new Error('One or more specified departments are invalid or inactive');
      }
    }

    await this.db.transaction().execute(async (trx) => {
      // 1. Update user role
      await trx
        .updateTable('users')
        .set({
          role: input.role,
          updated_at: sql`CURRENT_TIMESTAMP`,
        })
        .where('id', '=', targetUserId)
        .execute();

      // 2. Role-specific profile management
      if (input.role === 'STAFF' || input.role === 'ADMIN') {
        const staffProfile = await trx
          .selectFrom('staff_profiles')
          .where('user_id', '=', targetUserId)
          .select(['user_id'])
          .executeTakeFirst();

        if (!staffProfile) {
          await trx
            .insertInto('staff_profiles')
            .values({
              user_id: targetUserId,
              employee_id_number: `EMP-${Date.now().toString().slice(-6)}`,
              title: input.role === 'ADMIN' ? 'Administrator' : 'Staff Member',
              operational_status: 'ACTIVE',
            })
            .execute();
        } else {
          await trx
            .updateTable('staff_profiles')
            .set({
              operational_status: 'ACTIVE',
              updated_at: sql`CURRENT_TIMESTAMP`,
            })
            .where('user_id', '=', targetUserId)
            .execute();
        }
      } else if (input.role === 'STUDENT') {
        // Demoting to STUDENT: deactivate staff profile if exists and ensure student profile exists
        await trx
          .updateTable('staff_profiles')
          .set({
            operational_status: 'INACTIVE',
            updated_at: sql`CURRENT_TIMESTAMP`,
          })
          .where('user_id', '=', targetUserId)
          .execute();

        const studentProfile = await trx
          .selectFrom('student_profiles')
          .where('user_id', '=', targetUserId)
          .select(['user_id'])
          .executeTakeFirst();

        if (!studentProfile) {
          await trx
            .insertInto('student_profiles')
            .values({
              user_id: targetUserId,
              student_id_number: `STU-${Date.now().toString().slice(-6)}`,
              enrollment_year: new Date().getFullYear(),
            })
            .execute();
        }

        // Demoted students cannot retain any staff memberships or scopes
        await trx
          .deleteFrom('department_memberships')
          .where('user_id', '=', targetUserId)
          .execute();

        await trx
          .deleteFrom('staff_department_scopes')
          .where('user_id', '=', targetUserId)
          .execute();
      }

      // 3. Update department memberships if specified and not a STUDENT
      if (input.role !== 'STUDENT' && input.departmentMemberships !== undefined) {
        await trx
          .deleteFrom('department_memberships')
          .where('user_id', '=', targetUserId)
          .execute();

        for (const dm of input.departmentMemberships) {
          await trx
            .insertInto('department_memberships')
            .values({
              id: generateUuidV7(),
              user_id: targetUserId,
              department_id: dm.departmentId,
              is_primary: dm.isPrimary,
            })
            .execute();
        }
      }

      // 4. Update department scopes if specified and not a STUDENT
      if (input.role !== 'STUDENT' && input.departmentScopes !== undefined) {
        await trx
          .deleteFrom('staff_department_scopes')
          .where('user_id', '=', targetUserId)
          .execute();

        for (const scope of input.departmentScopes) {
          await trx
            .insertInto('staff_department_scopes')
            .values({
              id: generateUuidV7(),
              user_id: targetUserId,
              department_id: scope.departmentId,
              can_assign_reports: scope.canAssignReports,
              can_view_department_analytics: scope.canViewDepartmentAnalytics,
              can_manage_department_staff: scope.canManageDepartmentStaff,
            })
            .execute();
        }
      }

      // 5. Append-only audit log
      await trx
        .insertInto('audit_logs')
        .values({
          id: generateUuidV7(),
          actor_id: adminUserId,
          actor_role: 'ADMIN',
          action_type: 'USER_ROLE_UPDATED',
          entity_type: 'users',
          entity_id: targetUserId,
          metadata_before: {
            role: user.role,
          },
          metadata_after: {
            role: input.role,
            departmentScopesCount: input.departmentScopes?.length ?? 0,
            departmentMembershipsCount: input.departmentMemberships?.length ?? 0,
          },
        })
        .execute();
    });

    const updatedUser = await this.db
      .selectFrom('users')
      .where('id', '=', targetUserId)
      .selectAll()
      .executeTakeFirstOrThrow();

    const memberships = await this.db
      .selectFrom('department_memberships as dm')
      .innerJoin('departments as d', 'd.id', 'dm.department_id')
      .where('dm.user_id', '=', targetUserId)
      .where('d.is_active', '=', true)
      .select([
        'dm.id as id',
        'd.id as departmentId',
        'd.code as departmentCode',
        'd.name as departmentName',
        'dm.is_primary as isPrimary',
      ])
      .execute();

    const scopes = await this.db
      .selectFrom('staff_department_scopes as sds')
      .innerJoin('departments as d', 'd.id', 'sds.department_id')
      .where('sds.user_id', '=', targetUserId)
      .where('d.is_active', '=', true)
      .select([
        'd.id as departmentId',
        'd.code as departmentCode',
        'd.name as departmentName',
        'sds.can_assign_reports as canAssignReports',
        'sds.can_view_department_analytics as canViewDepartmentAnalytics',
        'sds.can_manage_department_staff as canManageDepartmentStaff',
      ])
      .execute();

    return {
      id: updatedUser.id,
      email: updatedUser.email,
      fullName: updatedUser.full_name,
      role: updatedUser.role,
      departmentMemberships: memberships.map((m) => ({
        id: m.id,
        departmentId: m.departmentId,
        departmentCode: m.departmentCode,
        departmentName: m.departmentName,
        isPrimary: m.isPrimary,
      })),
      departmentScopes: scopes.map((s) => ({
        departmentId: s.departmentId,
        departmentCode: s.departmentCode,
        departmentName: s.departmentName,
        canAssignReports: s.canAssignReports,
        canViewDepartmentAnalytics: s.canViewDepartmentAnalytics,
        canManageDepartmentStaff: s.canManageDepartmentStaff,
      })),
    };
  }

  async adminDeleteStudentAccount(
    adminUserId: string,
    targetUserId: string,
    idp?: IdentityProvider,
  ): Promise<{ success: boolean; message: string }> {
    if (adminUserId === targetUserId) {
      const error = Object.assign(new Error('Cannot delete your own administrator account'), {
        code: 'SELF_DELETION_FORBIDDEN',
        statusCode: 400,
      });
      throw error;
    }

    const targetUser = await this.db
      .selectFrom('users')
      .where('id', '=', targetUserId)
      .selectAll()
      .executeTakeFirst();

    if (!targetUser) {
      const error = Object.assign(new Error('Target user not found'), {
        code: 'USER_NOT_FOUND',
        statusCode: 404,
      });
      throw error;
    }

    if (targetUser.role === 'ADMIN') {
      const error = Object.assign(new Error('Cannot delete an administrator account'), {
        code: 'ADMIN_DELETION_FORBIDDEN',
        statusCode: 403,
      });
      throw error;
    }

    // Retrieve provider subject IDs from auth_identities before deleting DB records
    const identities = await this.db
      .selectFrom('auth_identities')
      .where('user_id', '=', targetUserId)
      .select(['provider_subject_id', 'provider_name'])
      .execute();

    // 1. Delete identity from Identity Provider (Supabase Auth / Mock IdP) FIRST with retries.
    // This prevents leaving an orphaned Supabase Auth identity if IdP deletion fails.
    if (idp && typeof idp.deleteUser === 'function') {
      for (const identity of identities) {
        let lastError: unknown = null;
        let succeeded = false;
        const maxAttempts = 3;
        const backoffMs = [100, 250, 500];

        for (let attempt = 0; attempt < maxAttempts; attempt++) {
          try {
            await idp.deleteUser(identity.provider_subject_id);
            succeeded = true;
            break;
          } catch (idpErr: unknown) {
            lastError = idpErr;
            const errMsg = idpErr instanceof Error ? idpErr.message.toLowerCase() : '';
            // If identity is already gone from IdP (404/not found/does not exist), treat as succeeded (idempotent)
            if (
              errMsg.includes('not found') ||
              errMsg.includes('404') ||
              errMsg.includes('does not exist') ||
              errMsg.includes('user not found')
            ) {
              succeeded = true;
              break;
            }
            if (attempt < maxAttempts - 1) {
              await new Promise((resolve) => setTimeout(resolve, backoffMs[attempt]));
            }
          }
        }

        if (!succeeded) {
          console.error(
            `Failed to delete provider identity ${identity.provider_subject_id} for user ${targetUserId} after ${maxAttempts} attempts:`,
            lastError,
          );
          const error = Object.assign(
            new Error(
              'Failed to remove authentication credentials from identity provider. Account was not removed. Please try again.',
            ),
            {
              code: 'AUTH_PROVIDER_DELETE_FAILED',
              statusCode: 502,
              cause: lastError,
            },
          );
          throw error;
        }
      }
    }

    const mediaToDelete: { bucket: string; key: string }[] = [];

    // 2. Execute atomic DB cascade & cleanup in transaction
    await this.db.transaction().execute(async (trx) => {
      // 1. Reports authored by the target user
      const userReports = await trx
        .selectFrom('reports')
        .where('reporter_id', '=', targetUserId)
        .select(['id'])
        .execute();

      const userReportIds = userReports.map((r) => r.id);

      // Clean up report media uploaded by user OR attached to user's reports
      if (userReportIds.length > 0) {
        const mediaRecords = await trx
          .selectFrom('report_media')
          .where((eb) =>
            eb.or([
              eb('uploader_id', '=', targetUserId),
              eb('report_id', 'in', userReportIds),
            ]),
          )
          .select(['storage_bucket', 'storage_key'])
          .execute();

        for (const m of mediaRecords) {
          mediaToDelete.push({ bucket: m.storage_bucket, key: m.storage_key });
        }

        await trx
          .deleteFrom('report_media')
          .where((eb) =>
            eb.or([
              eb('uploader_id', '=', targetUserId),
              eb('report_id', 'in', userReportIds),
            ]),
          )
          .execute();

        // Clean up progress notes on user's reports
        await trx
          .deleteFrom('report_progress_notes')
          .where((eb) =>
            eb.or([
              eb('author_id', '=', targetUserId),
              eb('report_id', 'in', userReportIds),
            ]),
          )
          .execute();

        // Clean up assignment history for user's reports
        await trx
          .deleteFrom('report_assignment_history')
          .where('report_id', 'in', userReportIds)
          .execute();

        // Clean up status history for user's reports
        await trx
          .deleteFrom('report_status_history')
          .where('report_id', 'in', userReportIds)
          .execute();

        // Delete reports
        await trx
          .deleteFrom('reports')
          .where('reporter_id', '=', targetUserId)
          .execute();
      } else {
        // Even if no reports authored, clean up any media or notes authored by targetUser
        const mediaRecords = await trx
          .selectFrom('report_media')
          .where('uploader_id', '=', targetUserId)
          .select(['storage_bucket', 'storage_key'])
          .execute();

        for (const m of mediaRecords) {
          mediaToDelete.push({ bucket: m.storage_bucket, key: m.storage_key });
        }

        await trx
          .deleteFrom('report_media')
          .where('uploader_id', '=', targetUserId)
          .execute();

        await trx
          .deleteFrom('report_progress_notes')
          .where('author_id', '=', targetUserId)
          .execute();
      }

      // Nullify any assigned_staff_id on other reports
      await trx
        .updateTable('reports')
        .set({ assigned_staff_id: null })
        .where('assigned_staff_id', '=', targetUserId)
        .execute();

      // 2. Lost and found items
      await trx
        .deleteFrom('lost_found_items')
        .where('reporter_id', '=', targetUserId)
        .execute();

      await trx
        .updateTable('lost_found_items')
        .set({ claimant_id: null })
        .where('claimant_id', '=', targetUserId)
        .execute();

      // 3. Emergency events
      const emergencyEvents = await trx
        .selectFrom('emergency_events')
        .where('user_id', '=', targetUserId)
        .select(['id'])
        .execute();

      const emergencyEventIds = emergencyEvents.map((e) => e.id);
      if (emergencyEventIds.length > 0) {
        await trx
          .deleteFrom('emergency_delivery_attempts')
          .where('emergency_event_id', 'in', emergencyEventIds)
          .execute();

        await trx
          .deleteFrom('emergency_audit_logs')
          .where('emergency_event_id', 'in', emergencyEventIds)
          .execute();

        await trx
          .deleteFrom('emergency_events')
          .where('user_id', '=', targetUserId)
          .execute();
      }

      // Nullify acknowledged_by_id on emergency_events
      await trx
        .updateTable('emergency_events')
        .set({ acknowledged_by_id: null })
        .where('acknowledged_by_id', '=', targetUserId)
        .execute();

      // 4. Clean up any announcements if authored by user
      await trx
        .deleteFrom('announcements')
        .where('author_id', '=', targetUserId)
        .execute();

      // 5. Append-only audit log before deleting user
      await trx
        .insertInto('audit_logs')
        .values({
          id: generateUuidV7(),
          actor_id: adminUserId,
          actor_role: 'ADMIN',
          action_type: 'USER_REMOVED',
          entity_type: 'users',
          entity_id: targetUserId,
          metadata_before: {
            email: targetUser.email,
            role: targetUser.role,
            fullName: targetUser.full_name,
          },
          metadata_after: {
            removed: true,
            removedBy: adminUserId,
          },
        })
        .execute();

      // 6. Write Transactional Outbox Event for user removal
      await trx
        .insertInto('outbox_events')
        .values({
          id: generateUuidV7(),
          event_type: 'USER_REMOVED',
          aggregate_type: 'user',
          aggregate_id: targetUserId,
          payload: sql`${JSON.stringify({
            userId: targetUserId,
            email: targetUser.email,
            role: targetUser.role,
            fullName: targetUser.full_name,
            removedBy: adminUserId,
            identities: identities.map((i) => ({
              provider: i.provider_name,
              subjectId: i.provider_subject_id,
            })),
            timestamp: new Date().toISOString(),
          })}::jsonb`,
          status: 'PUBLISHED',
        })
        .execute();

      // 7. Delete from users table (cascades to student_profiles, auth_identities, notifications, user_notification_preferences, idempotency_keys)
      await trx
        .deleteFrom('users')
        .where('id', '=', targetUserId)
        .execute();
    });

    // 3. Best-effort media binary cleanup from persistent storage
    if (this.storageProvider && mediaToDelete.length > 0) {
      for (const media of mediaToDelete) {
        try {
          await this.storageProvider.deleteObject({
            bucket: media.bucket,
            key: media.key,
          });
        } catch (storageErr) {
          console.warn(
            `Failed to clean up storage object ${media.bucket}/${media.key} after account deletion:`,
            storageErr,
          );
        }
      }
    }

    return {
      success: true,
      message: 'Student account has been permanently removed.',
    };
  }
}
