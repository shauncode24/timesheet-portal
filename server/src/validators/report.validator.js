import { z } from 'zod';
import { DAY_STATUS } from '../utils/stateMachine.js';
import { isValidMonth } from '../utils/dateUtils.js';
import { calendarDate, objectId, trimmed } from './common.js';

// One status or several, comma separated.
const status = z
  .string()
  .transform((value) => value.split(','))
  .pipe(z.array(z.enum(Object.values(DAY_STATUS))).min(1));

const format = z.enum(['json', 'csv']).default('json');
const range = { from: calendarDate, to: calendarDate };

export const mySummarySchema = {
  query: z.object({ ...range, status: status.optional(), format }),
};

export const monthlySchema = {
  query: z.object({
    month: z.string().refine(isValidMonth, 'Must be a month as YYYY-MM'),
    employeeId: objectId.optional(),
    projectId: objectId.optional(),
    department: trimmed(0, 100).optional(),
    status: status.optional(),
    format,
  }),
};

export const totalsSchema = {
  query: z.object({ ...range, status: status.optional(), format }),
};

export const complianceSchema = { query: z.object({ ...range, format }) };
