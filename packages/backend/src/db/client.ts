import { Kysely, PostgresDialect, sql } from 'kysely';
import pg from 'pg';
import { uuidv7 } from 'uuidv7';
import { Database } from './types.js';
import { loadConfig } from '../config/index.js';
import { DependencyStatus } from '@oncampus/shared';

const { Pool } = pg;

let dbInstance: Kysely<Database> | null = null;
let poolInstance: pg.Pool | null = null;

export function generateUuidV7(): string {
  return uuidv7();
}

export function createDb(connectionString?: string): {
  db: Kysely<Database>;
  pool: pg.Pool;
} {
  const config = loadConfig();
  const connStr = connectionString || config.DATABASE_URL;

  if (!connStr) {
    throw new Error('DATABASE_URL is required to initialize the database connection');
  }

  const isCloudOrSslRequired =
    connStr.includes('supabase.co') ||
    connStr.includes('pooler.supabase.com') ||
    connStr.includes('sslmode=require') ||
    config.NODE_ENV === 'production' ||
    config.NODE_ENV === 'staging';

  const pool = new Pool({
    connectionString: connStr,
    max: 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 10000,
    ssl: isCloudOrSslRequired ? { rejectUnauthorized: false } : undefined,
  });

  const dialect = new PostgresDialect({
    pool,
  });

  const db = new Kysely<Database>({
    dialect,
  });

  return { db, pool };
}

export function getDb(): Kysely<Database> {
  if (!dbInstance) {
    const { db, pool } = createDb();
    dbInstance = db;
    poolInstance = pool;
  }
  return dbInstance;
}

export function setCustomDb(db: Kysely<Database> | null, pool?: pg.Pool): void {
  dbInstance = db;
  poolInstance = pool || null;
}

export async function closeDb(): Promise<void> {
  if (dbInstance) {
    await dbInstance.destroy();
    dbInstance = null;
    poolInstance = null;
  } else if (poolInstance) {
    try {
      await poolInstance.end();
    } catch {
      // Ignore if pool was already closed
    }
    poolInstance = null;
  }
}

export interface DatabaseHealthCheck {
  isHealthy: boolean;
  status: DependencyStatus;
  message?: string;
  latencyMs?: number;
}

export async function checkDatabaseHealth(): Promise<DatabaseHealthCheck> {
  const config = loadConfig();

  if (!config.DATABASE_URL && !dbInstance) {
    return {
      isHealthy: false,
      status: 'not_configured',
      message: 'DATABASE_URL is not configured in environment',
    };
  }

  try {
    const db = getDb();
    const start = Date.now();

    // Execute bounded query with timeout
    await sql`SELECT 1`.execute(db);
    const latencyMs = Date.now() - start;

    return {
      isHealthy: true,
      status: 'healthy',
      latencyMs,
    };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown database error';
    return {
      isHealthy: false,
      status: 'unavailable',
      message: `Database health check failed: ${errorMessage}`,
    };
  }
}
