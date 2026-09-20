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
  AUTH_PROVIDER_TYPE: z.enum(['supabase', 'mock']).default('supabase'),
  SUPABASE_URL: z.string().optional(),
  SUPABASE_ANON_KEY: z.string().optional(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().optional(),
  SUPABASE_JWT_SECRET: z.string().optional(),
  STORAGE_PROVIDER_TYPE: z.enum(['supabase', 'mock']).default('mock'),
  SUPABASE_STORAGE_BUCKET: z.string().default('oncampus-media'),
  ALLOWED_CAMPUS_EMAIL_DOMAINS: z
    .string()
    .default('am.students.amrita.edu,students.amrita.edu,amrita.edu'),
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
