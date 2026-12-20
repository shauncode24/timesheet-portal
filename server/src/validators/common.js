import { z } from 'zod';
import { isValidDate } from '../utils/dateUtils.js';

export const objectId = z.string().regex(/^[0-9a-f]{24}$/i, 'Invalid id');

export const calendarDate = z.string().refine(isValidDate, 'Must be a valid YYYY-MM-DD date');

export const trimmed = (min, max) =>
  z
    .string()
    .trim()
    .min(min, min === 1 ? 'Required' : `Must be at least ${min} characters`)
    .max(max, `Must be at most ${max} characters`);

export const booleanQuery = z.enum(['true', 'false']).transform((value) => value === 'true');

export const pagination = {
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
};

export const idParams = z.object({ id: objectId });
