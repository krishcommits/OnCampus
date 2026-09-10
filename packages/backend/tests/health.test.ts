import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { FastifyInstance } from 'fastify';
import { buildServer } from '../src/server.js';
import { loadConfig } from '../src/config/index.js';
import { HealthResponseSchema, ReadinessResponseSchema } from '@oncampus/shared';

describe('Backend Health & Readiness Endpoints', () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    const config = loadConfig({
      NODE_ENV: 'test',
      LOG_LEVEL: 'fatal',
    });
    app = await buildServer(config);
    await app.ready();
  });

  afterAll(async () => {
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

  it('GET /ready returns 503 and not_ready in Phase 0 (database not_configured)', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/ready',
    });

    expect(response.statusCode).toBe(503);
    const body = JSON.parse(response.body);
    const parseResult = ReadinessResponseSchema.safeParse(body);
    expect(parseResult.success).toBe(true);
    expect(body.status).toBe('not_ready');
    expect(body.checks.database.status).toBe('not_configured');
    expect(body.checks.database.message).toContain('not configured in Phase 0');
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
