import { getDb, closeDb } from './client.js';
import { migrateToLatest, migrateDown } from './migrator.js';
import { seedInitialTaxonomyAndConfig } from './seed.js';

async function main() {
  const command = process.argv[2];

  if (!command) {
    console.error('Usage: tsx src/db/cli.ts <migrate|rollback|seed>');
    process.exit(1);
  }

  const db = getDb();

  try {
    if (command === 'migrate') {
      console.log('Running pending database migrations...');
      const { error, results } = await migrateToLatest(db);

      results?.forEach((it) => {
        if (it.status === 'Success') {
          console.log(`✓ Migration "${it.migrationName}" executed successfully.`);
        } else if (it.status === 'Error') {
          console.error(`✗ Migration "${it.migrationName}" failed.`);
        }
      });

      if (error) {
        console.error('Migration failed:', error);
        process.exit(1);
      }
      console.log('Database is up to date.');
    } else if (command === 'rollback') {
      console.log('Rolling back last database migration...');
      const { error, results } = await migrateDown(db);

      results?.forEach((it) => {
        if (it.status === 'Success') {
          console.log(`✓ Rollback of "${it.migrationName}" completed.`);
        } else if (it.status === 'Error') {
          console.error(`✗ Rollback of "${it.migrationName}" failed.`);
        }
      });

      if (error) {
        console.error('Rollback failed:', error);
        process.exit(1);
      }
      console.log('Rollback finished.');
    } else if (command === 'seed') {
      console.log('Seeding initial taxonomy and configurations...');
      await seedInitialTaxonomyAndConfig(db);
      console.log('✓ Seeding completed successfully.');
    } else if (command === 'set-admin') {
      const targetEmail = process.argv[3];
      if (!targetEmail || !targetEmail.includes('@')) {
        console.error('Usage: tsx src/db/cli.ts set-admin <email>');
        process.exit(1);
      }
      const email = targetEmail.trim().toLowerCase();
      const existingUser = await db
        .selectFrom('users')
        .where('email', '=', email)
        .selectAll()
        .executeTakeFirst();

      let targetUserId: string;

      if (existingUser) {
        targetUserId = existingUser.id;
        await db
          .updateTable('users')
          .set({ role: 'ADMIN', is_active: true, updated_at: new Date() })
          .where('id', '=', existingUser.id)
          .execute();
        console.log(`✓ User ${email} (ID: ${existingUser.id}) has been successfully designated as ADMIN.`);
      } else {
        const { generateUuidV7 } = await import('./client.js');
        const newUserId = generateUuidV7();
        targetUserId = newUserId;
        await db
          .insertInto('users')
          .values({
            id: newUserId,
            email,
            full_name: 'Campus Admin',
            role: 'ADMIN',
            is_active: true,
            created_at: new Date(),
            updated_at: new Date(),
          })
          .execute();
        console.log(`✓ Admin user record pre-provisioned for ${email} (ID: ${newUserId}).`);
      }

      // Check if Supabase auth.users already contains this email, and if so, link auth_identities
      try {
        const { sql } = await import('kysely');
        const authUserResult = await sql<{ id: string }>`
          SELECT id FROM auth.users WHERE lower(email) = ${email} LIMIT 1
        `.execute(db);

        if (authUserResult.rows.length > 0) {
          const supabaseUid = authUserResult.rows[0].id;
          const existingAuthIdent = await db
            .selectFrom('auth_identities')
            .where('user_id', '=', targetUserId)
            .select('id')
            .executeTakeFirst();

          if (existingAuthIdent) {
            await db
              .updateTable('auth_identities')
              .set({
                provider_subject_id: supabaseUid,
                is_active: true,
                updated_at: new Date(),
              })
              .where('id', '=', existingAuthIdent.id)
              .execute();
            console.log(`✓ Linked existing Supabase Auth UID (${supabaseUid}) to user ${email}.`);
          } else {
            const { generateUuidV7 } = await import('./client.js');
            await db
              .insertInto('auth_identities')
              .values({
                id: generateUuidV7(),
                user_id: targetUserId,
                provider_name: 'supabase',
                provider_subject_id: supabaseUid,
                is_active: true,
              })
              .execute();
            console.log(`✓ Created auth identity mapping Supabase Auth UID (${supabaseUid}) to user ${email}.`);
          }
        } else {
          console.log(`ℹ Supabase Auth account for ${email} not yet detected in auth.users.`);
          console.log(`  When this account logs in or is created in Supabase Auth, OnCampus will dynamically link it upon first login.`);
        }
      } catch {
        // Direct access to auth.users schema might be restricted depending on connection role; dynamic token resolution handles it as well.
        console.log(`ℹ When logging in via Supabase Auth with ${email}, the session will automatically link and authenticate with the ADMIN role.`);
      }
    } else {
      console.error(`Unknown command: ${command}`);
      process.exit(1);
    }
  } catch (err) {
    console.error('Database command error:', err);
    process.exit(1);
  } finally {
    await closeDb();
  }
}

main();
