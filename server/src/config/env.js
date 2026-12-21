import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';

// The one .env lives at the repo root and is shared with the client. Hosts that set real
// environment variables simply have no file, and dotenv never overrides what is already set.
dotenv.config({ path: fileURLToPath(new URL('../../../.env', import.meta.url)), quiet: true });

const schema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  MONGODB_URI: z.string().min(1),
  JWT_SECRET: z.string().min(32),
  JWT_EXPIRES_IN: z.string().default('8h'),
  CLIENT_ORIGIN: z
    .string()
    .default('http://localhost:5173')
    .transform((value) => value.split(',').map((origin) => origin.trim())),
  BACKDATE_LIMIT_DAYS: z.coerce.number().int().min(0).default(14),
  ORG_TIMEZONE: z.string().default('Asia/Kolkata'),
  // Today only counts as a missing day from this hour (org time) onwards.
  MISSING_REMINDER_HOUR: z.coerce.number().int().min(0).max(23).default(18),
});

const result = schema.safeParse(process.env);

if (!result.success) {
  const problems = result.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`);
  throw new Error(`Invalid environment configuration\n${problems.join('\n')}`);
}

export const env = result.data;
