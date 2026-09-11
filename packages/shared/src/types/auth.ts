import { z } from 'zod';
import {
  UserRoleSchema,
  RegisterRequestSchema,
  LoginRequestSchema,
  ForgotPasswordRequestSchema,
  ResetPasswordRequestSchema,
  VerifyEmailRequestSchema,
  DepartmentScopeSchema,
  DepartmentMembershipSchema,
  StudentProfileSchema,
  StaffProfileSchema,
  AuthUserSchema,
  AuthSessionSchema,
  AuthResponseSchema,
  AuthMeResponseSchema,
  StandardErrorDetailSchema,
  StandardErrorResponseSchema,
} from '../schemas/auth.js';

export type UserRole = z.infer<typeof UserRoleSchema>;
export type RegisterRequest = z.infer<typeof RegisterRequestSchema>;
export type LoginRequest = z.infer<typeof LoginRequestSchema>;
export type ForgotPasswordRequest = z.infer<typeof ForgotPasswordRequestSchema>;
export type ResetPasswordRequest = z.infer<typeof ResetPasswordRequestSchema>;
export type VerifyEmailRequest = z.infer<typeof VerifyEmailRequestSchema>;
export type DepartmentScope = z.infer<typeof DepartmentScopeSchema>;
export type DepartmentMembership = z.infer<typeof DepartmentMembershipSchema>;
export type StudentProfile = z.infer<typeof StudentProfileSchema>;
export type StaffProfile = z.infer<typeof StaffProfileSchema>;
export type AuthUser = z.infer<typeof AuthUserSchema>;
export type AuthSession = z.infer<typeof AuthSessionSchema>;
export type AuthResponse = z.infer<typeof AuthResponseSchema>;
export type AuthMeResponse = z.infer<typeof AuthMeResponseSchema>;
export type StandardErrorDetail = z.infer<typeof StandardErrorDetailSchema>;
export type StandardErrorResponse = z.infer<typeof StandardErrorResponseSchema>;
