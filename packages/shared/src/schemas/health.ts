import { z } from 'zod';

export const HealthResponseSchema = z.object({
  status: z.enum(['ok', 'degraded', 'unhealthy']),
  timestamp: z.string().datetime(),
  uptimeSeconds: z.number().nonnegative(),
  environment: z.string(),
});

export const DependencyStatusSchema = z.enum([
  'healthy',
  'unhealthy',
  'not_configured',
  'unavailable',
]);

export const ReadinessResponseSchema = z.object({
  status: z.enum(['ready', 'not_ready']),
  timestamp: z.string().datetime(),
  checks: z.record(
    z.object({
      status: DependencyStatusSchema,
      message: z.string().optional(),
    }),
  ),
});
