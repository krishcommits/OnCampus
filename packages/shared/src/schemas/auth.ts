import { z } from 'zod';

export const UserRoleSchema = z.enum(['STUDENT', 'STAFF', 'ADMIN']);

export const RegisterRequestSchema = z.object({
  email: z.string().trim().email('Invalid email address').max(255),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128, 'Password must not exceed 128 characters'),
  fullName: z.string().trim().min(2, 'Full name must be at least 2 characters').max(255),
  studentIdNumber: z
    .string()
    .trim()
    .min(2, 'Student ID number must be at least 2 characters')
    .max(100)
    .optional(),
  academicDepartment: z.string().trim().max(255).optional(),
  enrollmentYear: z.number().int().min(2000).max(2100).optional(),
  phoneNumber: z.string().trim().max(50).optional(),
});

export const LoginRequestSchema = z.object({
  email: z.string().trim().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const ForgotPasswordRequestSchema = z.object({
  email: z.string().trim().email('Invalid email address'),
});

export const ResetPasswordRequestSchema = z.object({
  token: z.string().min(1, 'Reset token is required'),
  newPassword: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128, 'Password must not exceed 128 characters'),
});

export const VerifyEmailRequestSchema = z.object({
  token: z.string().min(1, 'Verification token is required'),
});

export const DepartmentScopeSchema = z.object({
  departmentId: z.string().uuid(),
  departmentCode: z.string(),
  departmentName: z.string(),
  canAssignReports: z.boolean(),
  canViewDepartmentAnalytics: z.boolean(),
  canManageDepartmentStaff: z.boolean(),
});

export const DepartmentMembershipSchema = z.object({
  id: z.string().uuid(),
  departmentId: z.string().uuid(),
  departmentCode: z.string(),
  departmentName: z.string(),
  isPrimary: z.boolean(),
});

export const StudentProfileSchema = z.object({
  studentIdNumber: z.string(),
  academicDepartment: z.string().nullable().optional(),
  enrollmentYear: z.number().nullable().optional(),
  phoneNumber: z.string().nullable().optional(),
});

export const StaffProfileSchema = z.object({
  employeeIdNumber: z.string(),
  officeLocation: z.string().nullable().optional(),
  title: z.string().nullable().optional(),
  operationalStatus: z.string(),
});

export const AuthUserSchema = z.object({
  id: z.string().uuid(),
  email: z.string().email(),
  fullName: z.string(),
  role: UserRoleSchema,
  isActive: z.boolean(),
  studentProfile: StudentProfileSchema.nullable().optional(),
  staffProfile: StaffProfileSchema.nullable().optional(),
  departmentMemberships: z.array(DepartmentMembershipSchema).default([]),
  departmentScopes: z.array(DepartmentScopeSchema),
  createdAt: z.string(),
});

export const AuthSessionSchema = z.object({
  accessToken: stringNonEmpty(),
  refreshToken: z.string().optional(),
  expiresInSeconds: z.number().positive(),
  tokenType: z.literal('Bearer'),
});

function stringNonEmpty() {
  return z.string().min(1);
}

export const AuthResponseSchema = z.object({
  data: z.object({
    user: AuthUserSchema,
    session: AuthSessionSchema,
  }),
});

export const AuthMeResponseSchema = z.object({
  data: z.object({
    user: AuthUserSchema,
  }),
});

export const StandardErrorDetailSchema = z.object({
  code: z.string(),
  message: z.string(),
  details: z.record(z.unknown()).optional(),
  requestId: z.string().optional(),
});

export const StandardErrorResponseSchema = z.object({
  error: StandardErrorDetailSchema,
});
