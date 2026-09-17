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

export class UserService {
  constructor(private customDb?: Kysely<Database> | null) {}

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
}
