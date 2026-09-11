import { z } from 'zod';
import {
  UpdateStudentProfileSchema,
  UpdateStaffProfileSchema,
  AdminDepartmentScopeInputSchema,
  AdminDepartmentMembershipInputSchema,
  AdminUpdateUserRoleSchema,
  StudentProfileDetailSchema,
  StaffProfileDetailSchema,
} from '../schemas/user.js';
export type UpdateStudentProfileRequest = z.infer<typeof UpdateStudentProfileSchema>;
export type UpdateStaffProfileRequest = z.infer<typeof UpdateStaffProfileSchema>;
export type AdminDepartmentScopeInput = z.infer<typeof AdminDepartmentScopeInputSchema>;
export type AdminDepartmentMembershipInput = z.infer<typeof AdminDepartmentMembershipInputSchema>;
export type AdminUpdateUserRoleRequest = z.infer<typeof AdminUpdateUserRoleSchema>;
export type StudentProfileDetail = z.infer<typeof StudentProfileDetailSchema>;
export type StaffProfileDetail = z.infer<typeof StaffProfileDetailSchema>;
