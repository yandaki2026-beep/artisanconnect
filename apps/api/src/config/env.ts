import { z } from 'zod';
import dotenv from 'dotenv';

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().default(4000),
  DATABASE_URL: z.string().url(),
  CORS_ORIGIN: z.string().default('http://localhost:5173'),
  FRONTEND_URL: z.string().url().default('http://localhost:5173'),

  JWT_SECRET: z.string().min(32).default('dev-only-jwt-secret-do-not-use-in-prod-0000000'),
  JWT_EXPIRES_IN: z.string().default('15m'),

  REFRESH_SECRET: z
    .string()
    .min(32)
    .default('dev-only-refresh-secret-do-not-use-in-prod-00000'),
  REFRESH_TOKEN_TTL_DAYS: z.coerce.number().default(7),
  REFRESH_TOKEN_BYTES: z.coerce.number().default(48),

  EMAIL_VERIFY_TOKEN_TTL_MIN: z.coerce.number().default(60),
  PASSWORD_RESET_TOKEN_TTL_MIN: z.coerce.number().default(30),

  COOKIE_NAME: z.string().default('ac_refresh'),
  COOKIE_SECURE: z
    .preprocess((v) => (v === undefined ? undefined : v === 'true'), z.boolean().default(false)),
  COOKIE_SAME_SITE: z.enum(['strict', 'lax', 'none']).default('strict'),

  EMAIL_ADAPTER: z.enum(['local', 'smtp']).default('local'),
  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.coerce.number().default(1025),
  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional(),
  EMAIL_FROM: z
    .string()
    .default('ArtisanConnect <no-reply@artisan-connect.test>'),

  // Upload storage
  STORAGE_ADAPTER: z.enum(['local', 'cloudinary']).default('local'),
  STORAGE_DIR: z
    .string()
    .default(
      process.env.NODE_ENV === 'test'
        ? '.tmp-storage'
        : 'storage'
    ),
  STORAGE_PUBLIC_BASE_URL: z.string().default(''),
  MAX_UPLOAD_BYTES: z.coerce.number().default(5 * 1024 * 1024), // 5 MB
});

const _env = envSchema.safeParse(process.env);

if (!_env.success) {
  console.error('Invalid environment variables:', _env.error.format());
  process.exit(1);
}

export const env = _env.data;

if (
  env.NODE_ENV === 'production' &&
  (env.JWT_SECRET.startsWith('dev-only-') || env.REFRESH_SECRET.startsWith('dev-only-'))
) {
  console.error(
    'Invalid environment variables: JWT_SECRET and REFRESH_SECRET must be overridden in production.'
  );
  process.exit(1);
}
