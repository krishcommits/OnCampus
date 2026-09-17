import { Kysely } from 'kysely';
import {
  RegisterRequest,
  LoginRequest,
  AuthResponse,
  AuthMeResponse,
  DepartmentScope,
  DepartmentMembership,
  StudentProfile,
  StaffProfile,
} from '@oncampus/shared';
import { Database } from '../db/types.js';
import { generateUuidV7, getDb } from '../db/client.js';
import { IdentityProvider, AuthenticatedUser } from './types.js';
import { EnvConfig } from '../config/index.js';

export interface LinkingTicket {
  id: string;
  oauthProviderSubjectId: string;
  campusEmail: string;
  providerName?: string;
  fullName?: string;
  status: 'PENDING' | 'VERIFIED' | 'EXPIRED';
  createdAt: number;
  expiresAt: number;
}

export class AuthService {
  constructor(
    private customDb: Kysely<Database> | null | undefined,
    private idp: IdentityProvider,
    private config: EnvConfig,
  ) {}

  private get db(): Kysely<Database> {
    return this.customDb || getDb();
  }

  private validateEmailDomain(email: string): void {
    const allowedDomainsStr = this.config.ALLOWED_CAMPUS_EMAIL_DOMAINS;
    if (!allowedDomainsStr || allowedDomainsStr.trim() === '*' || allowedDomainsStr.trim() === '') {
      return;
    }

    const allowedDomains = allowedDomainsStr
      .split(',')
      .map((d) => d.trim().toLowerCase().replace(/^@/, ''))
      .filter(Boolean);

    const parts = email.trim().toLowerCase().split('@');
    const emailDomain = parts.length > 1 ? parts[parts.length - 1].trim() : '';
    if (!emailDomain) {
      throw new Error('Invalid email format');
    }

    const isAllowed = allowedDomains.some(
      (domain) => emailDomain === domain || emailDomain.endsWith(`.${domain}`),
    );

    if (!isAllowed) {
      throw new Error(
        `Email domain '@${emailDomain}' is not authorized. Please use an official campus email address (${allowedDomains.map((d) => `@${d}`).join(', ')}).`,
      );
    }
  }

  extractStudentDetailsFromEmail(email: string): {
    rollNumber?: string;
    department?: string;
    enrollmentYear?: number;
  } {
    const localPart = email.split('@')[0].toUpperCase();

    // Match Amrita pattern: e.g. AM.SC.U4CSE26044 or BL.EN.U4ECE23015
    const amritaMatch = localPart.match(/^[A-Z]{2}\.[A-Z]{2}\.U\d([A-Z]{3,4})(\d{2})\d{3}$/i);
    let department: string | undefined;
    let enrollmentYear: number | undefined;

    if (amritaMatch) {
      department = amritaMatch[1].toUpperCase();
      const yr = parseInt(amritaMatch[2], 10);
      enrollmentYear = 2000 + yr;
    } else {
      const deptMatch = localPart.match(/(CSE|ECE|EEE|MECH|CIVIL|AIE|CYS|EAC|DSAI|BCA|MCA)/i);
      if (deptMatch) {
        department = deptMatch[0].toUpperCase();
      }
    }

    return {
      rollNumber: localPart,
      department,
      enrollmentYear,
    };
  }

  private async updateStudentProfileIfProvided(
    userId: string,
    params: {
      institution?: string;
      academicDepartment?: string;
      phoneNumber?: string;
      fullName?: string;
    },
  ): Promise<void> {
    const department = params.academicDepartment || params.institution;
    if (department || params.phoneNumber) {
      const updates: { academic_department?: string; phone_number?: string } = {};
      if (department) updates.academic_department = department;
      if (params.phoneNumber) updates.phone_number = params.phoneNumber;

      await this.db
        .updateTable('student_profiles')
        .set(updates)
        .where('user_id', '=', userId)
        .execute();
    }
    if (params.fullName && params.fullName.trim()) {
      await this.db
        .updateTable('users')
        .set({ full_name: params.fullName.trim() })
        .where('id', '=', userId)
        .where('full_name', '!=', params.fullName.trim())
        .execute();
    }
  }

  async provisionOrSyncStudent(params: {
    providerSubjectId: string;
    email: string;
    fullName?: string;
    institution?: string;
    studentIdNumber?: string;
    academicDepartment?: string;
    enrollmentYear?: number;
    phoneNumber?: string;
  }): Promise<AuthenticatedUser> {
    const normalizedEmail = params.email.toLowerCase().trim();
    this.validateEmailDomain(normalizedEmail);

    // 1. Check if identity mapping already exists
    const authIdentity = await this.db
      .selectFrom('auth_identities')
      .where('provider_subject_id', '=', params.providerSubjectId)
      .where('is_active', '=', true)
      .selectAll()
      .executeTakeFirst();

    if (authIdentity) {
      if (params.institution || params.academicDepartment || params.phoneNumber || params.fullName) {
        await this.updateStudentProfileIfProvided(authIdentity.user_id, params);
      }
      return this.getUserById(authIdentity.user_id, params.providerSubjectId);
    }

    // 2. Check if user with this email already exists
    const existingUser = await this.db
      .selectFrom('users')
      .where('email', '=', normalizedEmail)
      .selectAll()
      .executeTakeFirst();

    if (existingUser) {
      // Check if identity already exists before insert
      const existingIdentity = await this.db
        .selectFrom('auth_identities')
        .where('user_id', '=', existingUser.id)
        .where('provider_subject_id', '=', params.providerSubjectId)
        .select('id')
        .executeTakeFirst();

      if (!existingIdentity) {
        await this.db
          .insertInto('auth_identities')
          .values({
            id: generateUuidV7(),
            user_id: existingUser.id,
            provider_name: this.idp.providerName,
            provider_subject_id: params.providerSubjectId,
            is_active: true,
          })
          .execute();
      }

      if (params.institution || params.academicDepartment || params.phoneNumber || params.fullName) {
        await this.updateStudentProfileIfProvided(existingUser.id, params);
      }

      return this.getUserById(existingUser.id, params.providerSubjectId);
    }

    // 3. Provision new user strictly as STUDENT (prevents self-promotion)
    const userId = generateUuidV7();
    const authIdentityId = generateUuidV7();
    const extracted = this.extractStudentDetailsFromEmail(normalizedEmail);

    const baseRoll =
      params.studentIdNumber || extracted.rollNumber || `STU-${Date.now().toString().slice(-6)}`;
    let studentIdNumber = baseRoll;

    const existingProfile = await this.db
      .selectFrom('student_profiles')
      .where('student_id_number', '=', studentIdNumber)
      .select('user_id')
      .executeTakeFirst();

    if (existingProfile) {
      studentIdNumber = `${baseRoll}-${Date.now().toString().slice(-4)}`;
    }

    const fullName = (params.fullName || normalizedEmail.split('@')[0]).trim();
    const department =
      params.academicDepartment || extracted.department || params.institution || null;
    const enrollmentYear =
      params.enrollmentYear || extracted.enrollmentYear || new Date().getFullYear();

    await this.db.transaction().execute(async (trx) => {
      await trx
        .insertInto('users')
        .values({
          id: userId,
          role: 'STUDENT',
          email: normalizedEmail,
          full_name: fullName,
          is_active: true,
        })
        .execute();

      await trx
        .insertInto('auth_identities')
        .values({
          id: authIdentityId,
          user_id: userId,
          provider_name: this.idp.providerName,
          provider_subject_id: params.providerSubjectId,
          is_active: true,
        })
        .execute();

      await trx
        .insertInto('student_profiles')
        .values({
          user_id: userId,
          student_id_number: studentIdNumber,
          academic_department: department,
          enrollment_year: enrollmentYear,
          phone_number: params.phoneNumber || null,
        })
        .execute();

      await trx
        .insertInto('audit_logs')
        .values({
          id: generateUuidV7(),
          actor_id: userId,
          actor_role: 'STUDENT',
          action_type: 'USER_REGISTERED',
          entity_type: 'users',
          entity_id: userId,
          metadata_after: {
            email: normalizedEmail,
            role: 'STUDENT',
            provider: this.idp.providerName,
          },
        })
        .execute();
    });

    return this.getUserById(userId, params.providerSubjectId);
  }

  async registerStudent(request: RegisterRequest): Promise<AuthResponse> {
    const normalizedEmail = request.email.toLowerCase().trim();

    // 1. Verify campus email domain
    this.validateEmailDomain(normalizedEmail);

    // 2. Verify email is not already registered in OnCampus DB
    const existingUser = await this.db
      .selectFrom('users')
      .where('email', '=', normalizedEmail)
      .select('id')
      .executeTakeFirst();

    if (existingUser) {
      throw new Error('An account with this email address already exists');
    }

    // 3. Register credentials in Identity Provider (Supabase Auth)
    const idpIdentity = await this.idp.register({
      email: normalizedEmail,
      password: request.password,
    });

    const userId = generateUuidV7();
    const authIdentityId = generateUuidV7();
    const extracted = this.extractStudentDetailsFromEmail(normalizedEmail);

    const baseRoll =
      request.studentIdNumber || extracted.rollNumber || `STU-${Date.now().toString().slice(-6)}`;
    let studentIdNumber = baseRoll;

    const existingProfile = await this.db
      .selectFrom('student_profiles')
      .where('student_id_number', '=', studentIdNumber)
      .select('user_id')
      .executeTakeFirst();

    if (existingProfile) {
      studentIdNumber = `${baseRoll}-${Date.now().toString().slice(-4)}`;
    }

    const academicDepartment =
      request.academicDepartment || extracted.department || null;
    const enrollmentYear =
      request.enrollmentYear || extracted.enrollmentYear || new Date().getFullYear();

    // 4. Atomic PostgreSQL Transaction: Provision User, AuthIdentity, StudentProfile, AuditLog
    await this.db.transaction().execute(async (trx) => {
      // Create user (strictly STUDENT role, prevents self-promotion)
      await trx
        .insertInto('users')
        .values({
          id: userId,
          role: 'STUDENT',
          email: normalizedEmail,
          full_name: request.fullName.trim(),
          is_active: true,
        })
        .execute();

      // Link Identity Provider mapping
      await trx
        .insertInto('auth_identities')
        .values({
          id: authIdentityId,
          user_id: userId,
          provider_name: this.idp.providerName,
          provider_subject_id: idpIdentity.providerSubjectId,
          is_active: true,
        })
        .execute();

      // Create student profile
      await trx
        .insertInto('student_profiles')
        .values({
          user_id: userId,
          student_id_number: studentIdNumber,
          academic_department: academicDepartment,
          enrollment_year: enrollmentYear,
          phone_number: request.phoneNumber || null,
        })
        .execute();

      // Append-only audit log
      await trx
        .insertInto('audit_logs')
        .values({
          id: generateUuidV7(),
          actor_id: userId,
          actor_role: 'STUDENT',
          action_type: 'USER_REGISTERED',
          entity_type: 'users',
          entity_id: userId,
          metadata_after: {
            email: normalizedEmail,
            role: 'STUDENT',
            provider: this.idp.providerName,
          },
        })
        .execute();
    });

    // 5. Authenticate session via Identity Provider (or return registration session)
    let session: {
      accessToken: string;
      refreshToken?: string;
      expiresInSeconds: number;
      providerSubjectId: string;
    } = {
      accessToken: `token_${userId}`,
      refreshToken: `refresh_${userId}`,
      expiresInSeconds: 3600,
      providerSubjectId: idpIdentity.providerSubjectId,
    };

    try {
      session = await this.idp.authenticate({
        email: normalizedEmail,
        password: request.password,
      });
    } catch {
      // If email confirmation is required by Supabase, keep registration session
    }

    return {
      data: {
        user: {
          id: userId,
          email: normalizedEmail,
          fullName: request.fullName.trim(),
          role: 'STUDENT',
          isActive: true,
          studentProfile: {
            studentIdNumber,
            academicDepartment: request.academicDepartment || null,
            enrollmentYear: request.enrollmentYear || new Date().getFullYear(),
            phoneNumber: request.phoneNumber || null,
          },
          staffProfile: null,
          departmentMemberships: [],
          departmentScopes: [],
          createdAt: new Date().toISOString(),
        },
        session: {
          accessToken: session.accessToken,
          refreshToken: session.refreshToken,
          expiresInSeconds: session.expiresInSeconds,
          tokenType: 'Bearer',
        },
      },
    };
  }

  async login(request: LoginRequest): Promise<AuthResponse> {
    const normalizedEmail = request.email.toLowerCase().trim();

    // 1. Authenticate with Identity Provider
    const session = await this.idp.authenticate({
      email: normalizedEmail,
      password: request.password,
    });

    // 2. Resolve OnCampus user mapped to providerSubjectId or email
    const authIdentity = await this.db
      .selectFrom('auth_identities')
      .where('provider_subject_id', '=', session.providerSubjectId)
      .where('is_active', '=', true)
      .selectAll()
      .executeTakeFirst();

    let userId: string;

    if (authIdentity) {
      userId = authIdentity.user_id;
    } else {
      // Fallback: check if existing user with email exists to link provider identity
      const existingUser = await this.db
        .selectFrom('users')
        .where('email', '=', normalizedEmail)
        .selectAll()
        .executeTakeFirst();

      if (!existingUser) {
        throw new Error('No OnCampus account is associated with this identity');
      }

      userId = existingUser.id;

      // Link identity
      await this.db
        .insertInto('auth_identities')
        .values({
          id: generateUuidV7(),
          user_id: userId,
          provider_name: this.idp.providerName,
          provider_subject_id: session.providerSubjectId,
          is_active: true,
        })
        .execute();
    }

    const authenticatedUser = await this.getUserById(userId, session.providerSubjectId);

    if (!authenticatedUser.isActive) {
      throw new Error('This account has been deactivated. Please contact campus administration.');
    }

    return {
      data: {
        user: authenticatedUser,
        session: {
          accessToken: session.accessToken,
          refreshToken: session.refreshToken,
          expiresInSeconds: session.expiresInSeconds,
          tokenType: 'Bearer',
        },
      },
    };
  }

  async resolveUserFromToken(token: string): Promise<AuthenticatedUser> {
    // 1. Validate session token with Identity Provider
    const identity = await this.idp.verifySession(token);

    // 2. Find mapped OnCampus user
    const authIdentity = await this.db
      .selectFrom('auth_identities')
      .where('provider_subject_id', '=', identity.providerSubjectId)
      .where('is_active', '=', true)
      .select(['user_id'])
      .executeTakeFirst();

    if (!authIdentity) {
      // Fallback by email lookup
      const userByEmail = await this.db
        .selectFrom('users')
        .where('email', '=', identity.email.toLowerCase().trim())
        .select(['id'])
        .executeTakeFirst();

      if (!userByEmail) {
        return this.provisionOrSyncStudent({
          providerSubjectId: identity.providerSubjectId,
          email: identity.email,
          fullName: identity.fullName,
        });
      }

      const existingUserIdentity = await this.db
        .selectFrom('auth_identities')
        .where('user_id', '=', userByEmail.id)
        .where('provider_name', '=', this.idp.providerName)
        .select('id')
        .executeTakeFirst();

      if (existingUserIdentity) {
        await this.db
          .updateTable('auth_identities')
          .set({
            provider_subject_id: identity.providerSubjectId,
            is_active: true,
            updated_at: new Date(),
          })
          .where('id', '=', existingUserIdentity.id)
          .execute();
      } else {
        await this.db
          .insertInto('auth_identities')
          .values({
            id: generateUuidV7(),
            user_id: userByEmail.id,
            provider_name: this.idp.providerName,
            provider_subject_id: identity.providerSubjectId,
            is_active: true,
          })
          .execute();
      }

      return this.getUserById(userByEmail.id, identity.providerSubjectId);
    }

    return this.getUserById(authIdentity.user_id, identity.providerSubjectId);
  }

  async getUserById(userId: string, providerSubjectId?: string): Promise<AuthenticatedUser> {
    const user = await this.db
      .selectFrom('users')
      .where('id', '=', userId)
      .selectAll()
      .executeTakeFirst();

    if (!user) {
      throw new Error('User not found');
    }

    if (!user.is_active || user.deleted_at !== null) {
      throw new Error('Account is deactivated or deleted');
    }

    let studentProfile: StudentProfile | null = null;
    let staffProfile: StaffProfile | null = null;
    let departmentMemberships: DepartmentMembership[] = [];
    let departmentScopes: DepartmentScope[] = [];

    if (user.role === 'STUDENT') {
      const sp = await this.db
        .selectFrom('student_profiles')
        .where('user_id', '=', userId)
        .selectAll()
        .executeTakeFirst();

      if (sp) {
        studentProfile = {
          studentIdNumber: sp.student_id_number,
          academicDepartment: sp.academic_department ?? null,
          enrollmentYear: sp.enrollment_year ?? null,
          phoneNumber: sp.phone_number ?? null,
        };
      }
    } else if (user.role === 'STAFF' || user.role === 'ADMIN') {
      const stp = await this.db
        .selectFrom('staff_profiles')
        .where('user_id', '=', userId)
        .selectAll()
        .executeTakeFirst();

      if (stp) {
        staffProfile = {
          employeeIdNumber: stp.employee_id_number,
          officeLocation: stp.office_location ?? null,
          title: stp.title ?? null,
          operationalStatus: stp.operational_status,
        };
      }

      // Load departmental memberships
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

      departmentMemberships = memberships.map((m) => ({
        id: m.id,
        departmentId: m.departmentId,
        departmentCode: m.departmentCode,
        departmentName: m.departmentName,
        isPrimary: m.isPrimary,
      }));

      // Load departmental scopes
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

      departmentScopes = scopes.map((s) => ({
        departmentId: s.departmentId,
        departmentCode: s.departmentCode,
        departmentName: s.departmentName,
        canAssignReports: s.canAssignReports,
        canViewDepartmentAnalytics: s.canViewDepartmentAnalytics,
        canManageDepartmentStaff: s.canManageDepartmentStaff,
      }));
    }

    return {
      id: user.id,
      email: user.email,
      fullName: user.full_name,
      role: user.role,
      isActive: user.is_active,
      providerSubjectId: providerSubjectId || '',
      studentProfile,
      staffProfile,
      departmentMemberships,
      departmentScopes,
      createdAt: user.created_at.toISOString(),
    };
  }

  async getMe(user: AuthenticatedUser): Promise<AuthMeResponse> {
    // Refresh user context from database
    const freshUser = await this.getUserById(user.id, user.providerSubjectId);
    return {
      data: {
        user: freshUser,
      },
    };
  }

  async logout(token: string): Promise<void> {
    if (token === 'dev_preview_token') {
      return;
    }
    try {
      await this.idp.revokeSession(token);
    } catch {
      // Best-effort session revocation
    }
  }

  async requestPasswordReset(email: string): Promise<void> {
    await this.idp.requestPasswordReset(email);
  }

  async resetPassword(token: string, newPassword: string): Promise<void> {
    await this.idp.resetPassword({ token, newPassword });
  }

  async verifyEmail(token: string): Promise<void> {
    await this.idp.verifyEmail(token);
  }

  isAllowedEmailDomain(email: string): boolean {
    try {
      this.validateEmailDomain(email);
      return true;
    } catch {
      return false;
    }
  }

  async checkOAuthStatus(token: string): Promise<{
    linked: boolean;
    user?: AuthenticatedUser;
    providerEmail?: string;
    providerSubjectId?: string;
    fullName?: string;
  }> {
    const identity = await this.idp.verifySession(token);

    // 1. Check if identity mapping already exists in auth_identities
    const authIdentity = await this.db
      .selectFrom('auth_identities')
      .where('provider_subject_id', '=', identity.providerSubjectId)
      .where('is_active', '=', true)
      .select(['user_id'])
      .executeTakeFirst();

    if (authIdentity) {
      const user = await this.getUserById(authIdentity.user_id, identity.providerSubjectId);
      return { linked: true, user };
    }

    // 2. Check if user is already registered or pre-provisioned in users table (e.g. pre-provisioned ADMIN)
    const normalizedEmail = identity.email.toLowerCase().trim();
    const existingUser = await this.db
      .selectFrom('users')
      .where('email', '=', normalizedEmail)
      .select(['id', 'role'])
      .executeTakeFirst();

    if (existingUser) {
      const existingIdentity = await this.db
        .selectFrom('auth_identities')
        .where('user_id', '=', existingUser.id)
        .where('provider_name', '=', this.idp.providerName)
        .select('id')
        .executeTakeFirst();

      if (existingIdentity) {
        await this.db
          .updateTable('auth_identities')
          .set({
            provider_subject_id: identity.providerSubjectId,
            is_active: true,
            updated_at: new Date(),
          })
          .where('id', '=', existingIdentity.id)
          .execute();
      } else {
        await this.db
          .insertInto('auth_identities')
          .values({
            id: generateUuidV7(),
            user_id: existingUser.id,
            provider_name: this.idp.providerName,
            provider_subject_id: identity.providerSubjectId,
            is_active: true,
          })
          .execute();
      }

      const user = await this.getUserById(existingUser.id, identity.providerSubjectId);
      return { linked: true, user };
    }

    // 3. If not in users, check if OAuth email itself is an authorized campus email
    if (this.isAllowedEmailDomain(normalizedEmail)) {
      // Direct campus email OAuth login - auto link or provision
      const user = await this.provisionOrSyncStudent({
        providerSubjectId: identity.providerSubjectId,
        email: normalizedEmail,
        fullName: identity.fullName,
      });
      return { linked: true, user };
    }

    // 3. Unlinked personal OAuth login
    return {
      linked: false,
      providerEmail: identity.email,
      providerSubjectId: identity.providerSubjectId,
      fullName: identity.fullName,
    };
  }

  async linkCampusEmail(params: {
    campusEmail: string;
    oauthProviderSubjectId: string;
    providerName?: string;
    fullName?: string;
  }): Promise<AuthenticatedUser> {
    const normalizedEmail = params.campusEmail.toLowerCase().trim();
    this.validateEmailDomain(normalizedEmail);

    if (!params.oauthProviderSubjectId) {
      throw new Error('OAuth provider identity is required');
    }

    // 1. Check if user with this campus email already exists
    const existingUser = await this.db
      .selectFrom('users')
      .where('email', '=', normalizedEmail)
      .selectAll()
      .executeTakeFirst();

    let targetUserId: string;

    if (existingUser) {
      targetUserId = existingUser.id;
      if (params.fullName && params.fullName.trim()) {
        await this.updateStudentProfileIfProvided(targetUserId, { fullName: params.fullName.trim() });
      }
    } else {
      // Provision user and student_profile for this verified campus email
      const newStudent = await this.provisionOrSyncStudent({
        providerSubjectId: params.oauthProviderSubjectId,
        email: normalizedEmail,
        fullName: params.fullName,
      });
      targetUserId = newStudent.id;
    }

    // 2. Ensure auth_identities has provider_subject_id pointing to targetUserId
    const existingIdentity = await this.db
      .selectFrom('auth_identities')
      .where('provider_subject_id', '=', params.oauthProviderSubjectId)
      .selectAll()
      .executeTakeFirst();

    if (existingIdentity) {
      if (existingIdentity.user_id !== targetUserId) {
        await this.db
          .updateTable('auth_identities')
          .set({
            user_id: targetUserId,
            is_active: true,
            updated_at: new Date(),
          })
          .where('id', '=', existingIdentity.id)
          .execute();
      }
    } else {
      await this.db
        .insertInto('auth_identities')
        .values({
          id: generateUuidV7(),
          user_id: targetUserId,
          provider_name: params.providerName || this.idp.providerName,
          provider_subject_id: params.oauthProviderSubjectId,
          is_active: true,
        })
        .execute();
    }

    return this.getUserById(targetUserId, params.oauthProviderSubjectId);
  }

  private linkingTickets = new Map<string, LinkingTicket>();

  createLinkingTicket(params: {
    campusEmail: string;
    oauthProviderSubjectId: string;
    providerName?: string;
    fullName?: string;
  }): LinkingTicket {
    const normalizedEmail = params.campusEmail.toLowerCase().trim();
    this.validateEmailDomain(normalizedEmail);

    if (!params.oauthProviderSubjectId) {
      throw new Error('OAuth provider identity is required');
    }

    const id = generateUuidV7();
    const now = Date.now();
    const ticket: LinkingTicket = {
      id,
      oauthProviderSubjectId: params.oauthProviderSubjectId,
      campusEmail: normalizedEmail,
      providerName: params.providerName,
      fullName: params.fullName,
      status: 'PENDING',
      createdAt: now,
      expiresAt: now + 15 * 60 * 1000,
    };

    this.linkingTickets.set(id, ticket);
    return ticket;
  }

  getLinkingTicket(ticketId: string): LinkingTicket | null {
    const ticket = this.linkingTickets.get(ticketId);
    if (!ticket) return null;
    if (ticket.status !== 'VERIFIED' && Date.now() > ticket.expiresAt) {
      ticket.status = 'EXPIRED';
    }
    return ticket;
  }

  async verifyAndLinkTicket(params: {
    ticketId: string;
    token?: string;
  }): Promise<{ ticket: LinkingTicket; user: AuthenticatedUser }> {
    const ticket = this.getLinkingTicket(params.ticketId);
    if (!ticket) {
      throw new Error('Linking ticket not found');
    }
    if (ticket.status === 'EXPIRED') {
      throw new Error('Linking ticket has expired. Please request a new verification link.');
    }

    if (ticket.status === 'VERIFIED') {
      const existingUser = await this.db
        .selectFrom('users')
        .where('email', '=', ticket.campusEmail)
        .select('id')
        .executeTakeFirst();
      if (existingUser) {
        const user = await this.getUserById(existingUser.id, ticket.oauthProviderSubjectId);
        return { ticket, user };
      }
    }

    if (params.token) {
      const idpUser = await this.idp.verifySession(params.token);
      if (idpUser.email.toLowerCase().trim() !== ticket.campusEmail.toLowerCase().trim()) {
        throw new Error('Session email does not match requested campus email');
      }
    }

    const user = await this.linkCampusEmail({
      campusEmail: ticket.campusEmail,
      oauthProviderSubjectId: ticket.oauthProviderSubjectId,
      providerName: ticket.providerName,
      fullName: ticket.fullName,
    });

    ticket.status = 'VERIFIED';
    this.linkingTickets.set(ticket.id, ticket);

    return { ticket, user };
  }
}
