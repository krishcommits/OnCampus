import { describe, it, expect } from 'vitest';
import {
  RegisterRequestSchema,
  LoginRequestSchema,
  ResetPasswordRequestSchema,
  ForgotPasswordRequestSchema,
  UserRoleSchema,
} from '../src/index.js';

describe('Shared Auth Schemas', () => {
  it('validates a valid registration request', () => {
    const valid = {
      email: 'student@campus.edu',
      password: 'SecurePassword123!',
      fullName: 'Alice Smith',
      studentIdNumber: 'STU-2026-001',
      academicDepartment: 'Computer Science',
      enrollmentYear: 2026,
      phoneNumber: '+1-555-0199',
    };

    const result = RegisterRequestSchema.safeParse(valid);
    expect(result.success).toBe(true);
  });

  it('rejects registration with invalid email or short password', () => {
    const invalidEmail = {
      email: 'not-an-email',
      password: 'validpassword123',
      fullName: 'Alice',
    };
    expect(RegisterRequestSchema.safeParse(invalidEmail).success).toBe(false);

    const shortPassword = {
      email: 'student@campus.edu',
      password: 'short',
      fullName: 'Alice',
    };
    expect(RegisterRequestSchema.safeParse(shortPassword).success).toBe(false);
  });

  it('validates login request', () => {
    expect(
      LoginRequestSchema.safeParse({
        email: 'student@campus.edu',
        password: 'password123',
      }).success,
    ).toBe(true);

    expect(
      LoginRequestSchema.safeParse({
        email: 'invalid',
        password: '',
      }).success,
    ).toBe(false);
  });

  it('validates password reset schemas', () => {
    expect(
      ForgotPasswordRequestSchema.safeParse({
        email: 'user@campus.edu',
      }).success,
    ).toBe(true);

    expect(
      ResetPasswordRequestSchema.safeParse({
        token: 'valid-reset-token',
        newPassword: 'NewSecurePassword123!',
      }).success,
    ).toBe(true);

    expect(
      ResetPasswordRequestSchema.safeParse({
        token: '',
        newPassword: 'short',
      }).success,
    ).toBe(false);
  });

  it('validates user roles', () => {
    expect(UserRoleSchema.safeParse('STUDENT').success).toBe(true);
    expect(UserRoleSchema.safeParse('STAFF').success).toBe(true);
    expect(UserRoleSchema.safeParse('ADMIN').success).toBe(true);
    expect(UserRoleSchema.safeParse('SUPERUSER').success).toBe(false);
  });
});
