import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { newDb } from 'pg-mem';
import { Kysely, PostgresDialect } from 'kysely';
import { Database } from '../src/db/types.js';
import { AuthService } from '../src/auth/auth-service.js';
import { MockIdentityProvider } from '../src/auth/mock-provider.js';
import { loadConfig } from '../src/config/index.js';
import { setCustomDb, closeDb } from '../src/db/client.js';
import * as initialMigration from '../src/db/migrations/001_initial_schema.js';

describe('Real Supabase Student Authentication Flow & Provisioning', () => {
  let db: Kysely<Database>;
  let authService: AuthService;
  let mockIdp: MockIdentityProvider;

  beforeAll(async () => {
    const mem = newDb();
    const adapter = mem.adapters.createPg();

    db = new Kysely<Database>({
      dialect: new PostgresDialect({
        pool: new adapter.Pool(),
      }),
    });

    setCustomDb(db);
    await initialMigration.up(db);

    const config = loadConfig({
      ALLOWED_CAMPUS_EMAIL_DOMAINS: 'am.students.amrita.edu,students.amrita.edu,amrita.edu',
    });
    mockIdp = new MockIdentityProvider();
    authService = new AuthService(db, mockIdp, config);
  });

  afterAll(async () => {
    await closeDb();
  });

  it('extracts student roll number, department, and enrollment year from Amrita student email', () => {
    const extracted = authService.extractStudentDetailsFromEmail('am.sc.u4cse26044@am.students.amrita.edu');
    expect(extracted.rollNumber).toBe('AM.SC.U4CSE26044');
    expect(extracted.department).toBe('CSE');
    expect(extracted.enrollmentYear).toBe(2026);
  });

  it('provisions student with strictly STUDENT role and creates linked student_profile and auth_identity', async () => {
    const uniqueEmail = `am.sc.u4cse26044.${Date.now()}@am.students.amrita.edu`;
    const providerSubjectId = `supabase_sub_${Date.now()}`;

    const user = await authService.provisionOrSyncStudent({
      providerSubjectId,
      email: uniqueEmail,
      fullName: 'Amrita Student',
      institution: 'Amrita School of Computing',
    });

    expect(user.role).toBe('STUDENT');
    expect(user.email).toBe(uniqueEmail);
    expect(user.fullName).toBe('Amrita Student');
    expect(user.studentProfile).toBeDefined();
    expect(user.studentProfile?.academicDepartment).toBe('CSE');
    expect(user.studentProfile?.enrollmentYear).toBe(2026);

    // Verify in database
    const dbUser = await db
      .selectFrom('users')
      .where('id', '=', user.id)
      .selectAll()
      .executeTakeFirst();
    expect(dbUser?.role).toBe('STUDENT');

    const dbIdentity = await db
      .selectFrom('auth_identities')
      .where('user_id', '=', user.id)
      .selectAll()
      .executeTakeFirst();
    expect(dbIdentity?.provider_subject_id).toBe(providerSubjectId);

    // Verify idempotency: calling provisionOrSyncStudent again returns same user without error
    const duplicateCall = await authService.provisionOrSyncStudent({
      providerSubjectId,
      email: uniqueEmail,
      fullName: 'Amrita Student',
    });
    expect(duplicateCall.id).toBe(user.id);
  });

  it('rejects unauthorized email domains', async () => {
    await expect(
      authService.provisionOrSyncStudent({
        providerSubjectId: 'unauth_sub',
        email: 'attacker@hacker.com',
        fullName: 'Attacker',
      }),
    ).rejects.toThrow(/not authorized/i);
  });

  it('Case 1: Direct campus email OAuth auto-links and provisions with linked: true', async () => {
    const amritaEmail = `cb.en.u4cse${Date.now().toString().slice(-5)}@am.students.amrita.edu`;
    const token = mockIdp.createMockToken({
      email: amritaEmail,
      providerSubjectId: `oauth_amrita_${Date.now()}`,
      fullName: 'Campus Student',
    });

    const status = await authService.checkOAuthStatus(token);
    expect(status.linked).toBe(true);
    expect(status.user).toBeDefined();
    expect(status.user?.email).toBe(amritaEmail);
    expect(status.user?.role).toBe('STUDENT');
  });

  it('Case 2: Personal email OAuth reports linked: false until campus email is verified', async () => {
    const personalEmail = `student.${Date.now()}@gmail.com`;
    const oauthSubjectId = `oauth_google_${Date.now()}`;
    const token = mockIdp.createMockToken({
      email: personalEmail,
      providerSubjectId: oauthSubjectId,
      fullName: 'Personal User',
    });

    // Initial check: unlinked
    const initialStatus = await authService.checkOAuthStatus(token);
    expect(initialStatus.linked).toBe(false);
    expect(initialStatus.providerEmail).toBe(personalEmail);
    expect(initialStatus.providerSubjectId).toBe(oauthSubjectId);

    // Verify campus email and link OAuth identity
    const verifiedCampusEmail = `am.en.u4cse${Date.now().toString().slice(-5)}@am.students.amrita.edu`;
    const linkedUser = await authService.linkCampusEmail({
      campusEmail: verifiedCampusEmail,
      oauthProviderSubjectId: oauthSubjectId,
      providerName: 'google',
      fullName: 'Personal User',
    });

    expect(linkedUser.email).toBe(verifiedCampusEmail);
    expect(linkedUser.role).toBe('STUDENT');
    expect(linkedUser.studentProfile).toBeDefined();

    // Future OAuth login with same Google account now reports linked: true
    const subsequentStatus = await authService.checkOAuthStatus(token);
    expect(subsequentStatus.linked).toBe(true);
    expect(subsequentStatus.user?.id).toBe(linkedUser.id);
    expect(subsequentStatus.user?.email).toBe(verifiedCampusEmail);
  });

  it('Existing user linking: does NOT create duplicate users or student_profiles', async () => {
    const existingCampusEmail = `am.en.u4aie${Date.now().toString().slice(-5)}@am.students.amrita.edu`;
    const originalSub = `email_pass_sub_${Date.now()}`;

    // Provision original account (as if via email/password)
    const originalUser = await authService.provisionOrSyncStudent({
      providerSubjectId: originalSub,
      email: existingCampusEmail,
      fullName: 'Original Student',
    });

    const newOAuthSubjectId = `oauth_google_${Date.now()}`;

    // Link new OAuth identity to existing campus email
    const linkedUser = await authService.linkCampusEmail({
      campusEmail: existingCampusEmail,
      oauthProviderSubjectId: newOAuthSubjectId,
      providerName: 'google',
    });

    // ID must match original user
    expect(linkedUser.id).toBe(originalUser.id);

    // Count user rows in DB with this email
    const userRows = await db
      .selectFrom('users')
      .where('email', '=', existingCampusEmail)
      .selectAll()
      .execute();
    expect(userRows).toHaveLength(1);

    // Count student_profile rows for this user
    const profileRows = await db
      .selectFrom('student_profiles')
      .where('user_id', '=', originalUser.id)
      .selectAll()
      .execute();
    expect(profileRows).toHaveLength(1);

    // Verify auth_identities has both entries linked to same user
    const identities = await db
      .selectFrom('auth_identities')
      .where('user_id', '=', originalUser.id)
      .selectAll()
      .execute();
    expect(identities.length).toBeGreaterThanOrEqual(2);
    expect(identities.some((i) => i.provider_subject_id === newOAuthSubjectId)).toBe(true);
  });
});
