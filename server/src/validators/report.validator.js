import { z } from 'zod';
import { DAY_STATUS } from '../utils/stateMachine.js';
import { calendarDate } from './common.js';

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
