import { describe, it, expect } from 'vitest';
import {
  UpdateStudentProfileSchema,
  UpdateStaffProfileSchema,
  AdminUpdateUserRoleSchema,
} from '../src/schemas/user.js';

describe('Phase 3 Shared User & Authorization Schemas', () => {
  describe('UpdateStudentProfileSchema', () => {
    it('accepts valid phone number and academic department', () => {
      const valid = {
        phoneNumber: '+1-555-123-4567',
        academicDepartment: 'Electrical Engineering',
      };
      const result = UpdateStudentProfileSchema.safeParse(valid);
      expect(result.success).toBe(true);
    });

    it('rejects attempt to modify role or administrative fields', () => {
      const malicious = {
        phoneNumber: '+1-555-123-4567',
        role: 'ADMIN',
      };
      const result = UpdateStudentProfileSchema.safeParse(malicious);
      expect(result.success).toBe(false);
    });
  });

  describe('UpdateStaffProfileSchema', () => {
    it('accepts valid office location and title', () => {
      const valid = {
        officeLocation: 'Building C, Room 204',
        title: 'Lead Maintenance Technician',
      };
      const result = UpdateStaffProfileSchema.safeParse(valid);
      expect(result.success).toBe(true);
    });

    it('rejects attempt to modify operational status or role', () => {
      const malicious = {
        title: 'Technician',
        role: 'ADMIN',
        operationalStatus: 'SUPER_ADMIN',
      };
      const result = UpdateStaffProfileSchema.safeParse(malicious);
      expect(result.success).toBe(false);
    });
  });

  describe('AdminUpdateUserRoleSchema', () => {
    it('accepts valid role update with department scopes and memberships', () => {
      const valid = {
        role: 'STAFF',
        departmentMemberships: [
          {
            departmentId: '018d3b2f-7c1a-7b3c-9a4f-8e2b9c7d1e01',
            isPrimary: true,
          },
        ],
        departmentScopes: [
          {
            departmentId: '018d3b2f-7c1a-7b3c-9a4f-8e2b9c7d1e01',
            canAssignReports: true,
            canViewDepartmentAnalytics: true,
            canManageDepartmentStaff: false,
          },
        ],
      };
      const result = AdminUpdateUserRoleSchema.safeParse(valid);
      expect(result.success).toBe(true);
    });

    it('rejects invalid role strings', () => {
      const invalid = {
        role: 'SUPER_USER',
      };
      const result = AdminUpdateUserRoleSchema.safeParse(invalid);
      expect(result.success).toBe(false);
    });
  });
});
