import { describe, it, expect } from 'vitest';
import { HealthResponseSchema, ReadinessResponseSchema } from '../src/index.js';

describe('Shared Health Schemas', () => {
  it('validates a valid HealthResponse', () => {
    const valid = {
      status: 'ok',
      timestamp: new Date().toISOString(),
      uptimeSeconds: 120,
      environment: 'test',
    };
    const parsed = HealthResponseSchema.safeParse(valid);
    expect(parsed.success).toBe(true);
  });

  it('validates a valid ReadinessResponse when ready', () => {
    const valid = {
      status: 'ready',
      timestamp: new Date().toISOString(),
      checks: {
        database: { status: 'healthy' },
      },
    };
    const parsed = ReadinessResponseSchema.safeParse(valid);
    expect(parsed.success).toBe(true);
  });

  it('validates a valid ReadinessResponse when dependency is not_configured / not_ready', () => {
    const valid = {
      status: 'not_ready',
      timestamp: new Date().toISOString(),
      checks: {
        database: {
          status: 'not_configured',
          message: 'Database connection is not configured in Phase 0',
        },
      },
    };
    const parsed = ReadinessResponseSchema.safeParse(valid);
    expect(parsed.success).toBe(true);
  });
});
