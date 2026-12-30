import './load-env.js';
import { z } from 'zod';
const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  DATABASE_URL: z.string().url(),
  JWT_SECRET: z.string().min(32),
  JWT_TTL_SECONDS: z.coerce.number().int().min(60).max(86400).default(28800),
  FRONTEND_ORIGINS: z.string().default('http://localhost:5173,http://127.0.0.1:5173'),
  UPLOAD_DIR: z.string().default('uploads'),
  LOGIN_RATE_LIMIT: z.coerce.number().int().positive().default(10),
  TRUST_PROXY: z.coerce.number().int().min(0).max(5).default(0),
});
const result = schema.safeParse(process.env);
if (!result.success)
  throw new Error(
    `Invalid environment: ${result.error.issues.map((i) => i.path.join('.')).join(', ')}`,
  );
export const env = Object.freeze({
  ...result.data,
  origins: [
    ...result.data.FRONTEND_ORIGINS.split(',').map((s) => s.trim()),
    ...(result.data.NODE_ENV === 'development'
      ? [`http://localhost:${result.data.PORT}`, `http://127.0.0.1:${result.data.PORT}`]
      : []),
  ],
});
