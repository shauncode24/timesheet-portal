import 'dotenv/config';
import { z } from 'zod';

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
