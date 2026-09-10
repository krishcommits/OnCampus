import { Kysely, Migration, MigrationProvider, Migrator, MigrationResult } from 'kysely';
import * as initialSchema from './migrations/001_initial_schema.js';

export class StaticMigrationProvider implements MigrationProvider {
  async getMigrations(): Promise<Record<string, Migration>> {
    return {
      '001_initial_schema': initialSchema,
    };
  }
}

export function createMigrator<T>(db: Kysely<T>): Migrator {
  return new Migrator({
    db,
    provider: new StaticMigrationProvider(),
  });
}

export async function migrateToLatest<T>(db: Kysely<T>): Promise<{
  error?: unknown;
  results?: MigrationResult[];
}> {
  const migrator = createMigrator(db);
  const { error, results } = await migrator.migrateToLatest();

  if (error) {
    return { error, results };
  }

  return { results };
}

export async function migrateDown<T>(db: Kysely<T>): Promise<{
  error?: unknown;
  results?: MigrationResult[];
}> {
  const migrator = createMigrator(db);
  const { error, results } = await migrator.migrateDown();

  if (error) {
    return { error, results };
  }

  return { results };
}
