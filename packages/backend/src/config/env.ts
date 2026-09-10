import { z } from 'zod';
import dotenv from 'dotenv';

dotenv.config();

export const EnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'staging', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  HOST: z.string().default('0.0.0.0'),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace']).default('info'),
  CORS_ORIGIN: z.string().default('http://localhost:3000'),
  DATABASE_URL: z.string().optional(),
});

export type EnvConfig = z.infer<typeof EnvSchema>;

export function loadConfig(overrideEnv?: Record<string, string | undefined>): EnvConfig {
  const env = overrideEnv || process.env;
  const result = EnvSchema.safeParse(env);

  if (!result.success) {
    const errorDetails = result.error.format();
    throw new Error(`Configuration validation failed: ${JSON.stringify(errorDetails, null, 2)}`);
  }

  return result.data;
}
