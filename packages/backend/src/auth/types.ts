import {
  UserRole,
  StudentProfile,
  StaffProfile,
  DepartmentScope,
  DepartmentMembership,
} from '@oncampus/shared';

export interface AuthUserIdentity {
  providerSubjectId: string;
  email: string;
  isEmailVerified: boolean;
  fullName?: string;
  metadata?: Record<string, unknown>;
}

export interface AuthSessionResult {
  accessToken: string;
  refreshToken?: string;
  expiresInSeconds: number;
  providerSubjectId: string;
}

export interface IdentityProvider {
  readonly providerName: string;
  register(credentials: { email: string; password: string }): Promise<AuthUserIdentity>;
  authenticate(credentials: { email: string; password: string }): Promise<AuthSessionResult>;
  verifySession(token: string): Promise<AuthUserIdentity>;
  revokeSession(token: string): Promise<void>;
  requestPasswordReset(email: string): Promise<void>;
  resetPassword(params: { token: string; newPassword: string }): Promise<void>;
  verifyEmail(token: string): Promise<void>;
  deleteUser?(providerSubjectId: string): Promise<void>;
}

export interface AuthenticatedUser {
  id: string; // OnCampus users.id (UUIDv7)
  email: string;
  fullName: string;
  role: UserRole;
  isActive: boolean;
  providerSubjectId: string;
  studentProfile?: StudentProfile | null;
  staffProfile?: StaffProfile | null;
  departmentMemberships: DepartmentMembership[];
  departmentScopes: DepartmentScope[];
  createdAt: string;
}
