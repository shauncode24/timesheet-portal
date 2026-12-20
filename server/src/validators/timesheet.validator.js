import { z } from 'zod';
import { isValidEntryMinutes } from '../utils/minutes.js';
import { calendarDate, idParams, objectId, trimmed } from './common.js';

// BR-02
const minutes = z
  .number()
  .refine(isValidEntryMinutes, 'Must be a multiple of 15 between 15 and 600');
const note = trimmed(0, 500);

export const daySchema = { query: z.object({ date: calendarDate }) };

export const weekSchema = { query: z.object({ start: calendarDate }) };

export const createEntrySchema = {
  body: z.object({
    workDate: calendarDate,
    projectId: objectId,
    taskId: objectId,
    minutes,
    note: note.optional(),
  }),
};

export const updateEntrySchema = {
  params: idParams,
  body: z.object({ minutes, note }).partial(),
};

export const dayParamsSchema = { params: z.object({ date: calendarDate }) };

export const entryIdSchema = { params: idParams };
