import { z } from 'zod';
import { UserRoleSchema, DepartmentScopeSchema, DepartmentMembershipSchema } from './auth.js';

export { DepartmentMembershipSchema };

export const UpdateStudentProfileSchema = z
  .object({
    phoneNumber: z.string().trim().max(50).nullable().optional(),
    academicDepartment: z.string().trim().max(255).nullable().optional(),
  })
  .strict();

export const UpdateStaffProfileSchema = z
  .object({
    officeLocation: z.string().trim().max(255).nullable().optional(),
    title: z.string().trim().max(255).nullable().optional(),
  })
  .strict();

export const AdminDepartmentScopeInputSchema = z.object({
  departmentId: z.string().uuid(),
  canAssignReports: z.boolean().default(false),
  canViewDepartmentAnalytics: z.boolean().default(false),
  canManageDepartmentStaff: z.boolean().default(false),
});

export const AdminDepartmentMembershipInputSchema = z.object({
  departmentId: z.string().uuid(),
  isPrimary: z.boolean().default(false),
});

export const AdminUpdateUserRoleSchema = z
  .object({
    role: UserRoleSchema,
    departmentScopes: z.array(AdminDepartmentScopeInputSchema).optional(),
    departmentMemberships: z.array(AdminDepartmentMembershipInputSchema).optional(),
  })
  .strict();

export const StudentProfileDetailSchema = z.object({
  userId: z.string().uuid(),
  studentIdNumber: z.string(),
  academicDepartment: z.string().nullable().optional(),
  enrollmentYear: z.number().nullable().optional(),
  phoneNumber: z.string().nullable().optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const StaffProfileDetailSchema = z.object({
  userId: z.string().uuid(),
  employeeIdNumber: z.string(),
  officeLocation: z.string().nullable().optional(),
  title: z.string().nullable().optional(),
  operationalStatus: z.string(),
  departmentMemberships: z.array(DepartmentMembershipSchema),
  departmentScopes: z.array(DepartmentScopeSchema),
  createdAt: z.string(),
  updatedAt: z.string(),
});
