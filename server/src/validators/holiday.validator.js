import { z } from 'zod';
import { calendarDate, idParams, trimmed } from './common.js';

export const createHolidaySchema = {
  body: z.object({ date: calendarDate, name: trimmed(2, 100) }),
};

export const listHolidaysSchema = {
  query: z.object({ year: z.coerce.number().int().min(2000).max(2100) }),
};

export const holidayIdSchema = { params: idParams };
