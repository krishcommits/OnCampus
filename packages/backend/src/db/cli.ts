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
