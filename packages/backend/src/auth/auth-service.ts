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
      .map((d) => d.trim().toLowerCase())
      .filter(Boolean);

    const emailDomain = email.split('@')[1]?.toLowerCase();
    if (!emailDomain) {
      throw new Error('Invalid email format');
    }

    const isAllowed = allowedDomains.some(
      (domain) => emailDomain === domain || emailDomain.endsWith(`.${domain}`),
    );

    if (!isAllowed) {
      throw new Error(
        `Email domain '@${emailDomain}' is not authorized. Please use an official campus email address (${allowedDomains.join(', ')}).`,
      );
    }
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
    const studentIdNumber = request.studentIdNumber || `STU-${Date.now().toString().slice(-6)}`;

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
          academic_department: request.academicDepartment || null,
          enrollment_year: request.enrollmentYear || new Date().getFullYear(),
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

    // 5. Authenticate session via Identity Provider
    const session = await this.idp.authenticate({
      email: normalizedEmail,
      password: request.password,
    });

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
        throw new Error('Authenticated identity does not correspond to an active OnCampus user');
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
    await this.idp.revokeSession(token);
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
}
