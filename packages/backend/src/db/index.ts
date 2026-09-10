import { DependencyStatus } from '@oncampus/shared';

/**
 * Database Foundation Interface Placeholder for Phase 1
 *
 * In Phase 1, this will be initialized with Kysely and connection pooling.
 * In Phase 0, it explicitly and honestly reports that the database layer is not configured.
 */

export interface DatabaseHealthCheck {
  isHealthy: boolean;
  status: DependencyStatus;
  message?: string;
}

export async function checkDatabaseHealth(): Promise<DatabaseHealthCheck> {
  // Phase 0: Database connection is not yet configured or connected (deferred to Phase 1)
  return {
    isHealthy: false,
    status: 'not_configured',
    message:
      'Database connection is not configured in Phase 0 (pending Phase 1 Kysely initialization)',
  };
}
