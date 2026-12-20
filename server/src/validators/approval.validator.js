import { z } from 'zod';
import { DAY_STATUS } from '../utils/stateMachine.js';
import { calendarDate, objectId, pagination, trimmed } from './common.js';

const dayKey = { employeeId: objectId, workDate: calendarDate };
// BR-12
const comment = trimmed(5, 500);

export const listApprovalsSchema = {
  query: z.object({
    status: z.enum(Object.values(DAY_STATUS)).default(DAY_STATUS.SUBMITTED),
    employeeId: objectId.optional(),
    from: calendarDate.optional(),
    to: calendarDate.optional(),
    ...pagination,
  }),
};

export const approvalDaySchema = {
  query: z.object({ employeeId: objectId, date: calendarDate }),
};

export const approveSchema = { body: z.object(dayKey) };

export const bulkApproveSchema = {
  body: z.object({ items: z.array(z.object(dayKey)).min(1).max(100) }),
};

export const rejectSchema = { body: z.object({ ...dayKey, comment }) };

export const reopenSchema = { body: z.object({ ...dayKey, reason: comment }) };
