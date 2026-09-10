import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { FastifyInstance } from 'fastify';
import { newDb } from 'pg-mem';
import { Kysely, PostgresDialect } from 'kysely';
import pg from 'pg';
import { buildServer } from '../src/server.js';
import { loadConfig } from '../src/config/index.js';
import { setCustomDb, closeDb } from '../src/db/client.js';
import { Database } from '../src/db/types.js';
import { HealthResponseSchema, ReadinessResponseSchema } from '@oncampus/shared';

describe('Backend Health & Readiness Endpoints (Phase 1)', () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    const config = loadConfig({
      NODE_ENV: 'test',
      LOG_LEVEL: 'fatal',
      DATABASE_URL: 'postgresql://test:test@localhost:5432/oncampus_test',
    });
    app = await buildServer(config);
    await app.ready();
  });

  afterAll(async () => {
    await closeDb();
    await app.close();
  });

  it('GET /health returns 200 and conforms to HealthResponseSchema', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/health',
    });

    expect(response.statusCode).toBe(200);
    const body = JSON.parse(response.body);
    const parseResult = HealthResponseSchema.safeParse(body);
    expect(parseResult.success).toBe(true);
    expect(body.status).toBe('ok');
    expect(response.headers['x-request-id']).toBeDefined();
  });

  it('GET /ready returns 200 and ready when database connection is healthy', async () => {
    const mem = newDb();
    const adapter = mem.adapters.createPg();
    const testDb = new Kysely<Database>({
      dialect: new PostgresDialect({
        pool: new adapter.Pool(),
      }),
    });

    setCustomDb(testDb);

    const response = await app.inject({
      method: 'GET',
      url: '/ready',
    });

    expect(response.statusCode).toBe(200);
    const body = JSON.parse(response.body);
    const parseResult = ReadinessResponseSchema.safeParse(body);
    expect(parseResult.success).toBe(true);
    expect(body.status).toBe('ready');
    expect(body.checks.database.status).toBe('healthy');
  });

  it('GET /ready returns 503 and not_ready when database is unavailable', async () => {
    // Inject a failing database instance
    const failingDb = new Kysely<Database>({
      dialect: new PostgresDialect({
        pool: {
          connect: async () => {
            throw new Error('Connection refused at localhost:5432');
          },
          end: async () => {},
        } as unknown as pg.Pool,
      }),
    });

    setCustomDb(failingDb);

    const response = await app.inject({
      method: 'GET',
      url: '/ready',
    });

    expect(response.statusCode).toBe(503);
    const body = JSON.parse(response.body);
    const parseResult = ReadinessResponseSchema.safeParse(body);
    expect(parseResult.success).toBe(true);
    expect(body.status).toBe('not_ready');
    expect(body.checks.database.status).toBe('unavailable');
    expect(body.checks.database.message).toContain('Connection refused');
  });

  it('propagates client-supplied X-Request-Id', async () => {
    const customReqId = 'req_custom_test_12345';
    const response = await app.inject({
      method: 'GET',
      url: '/health',
      headers: {
        'x-request-id': customReqId,
      },
    });

    expect(response.statusCode).toBe(200);
    expect(response.headers['x-request-id']).toBe(customReqId);
  });
});
