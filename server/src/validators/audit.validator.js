import { z } from 'zod';
import { AUDIT_ACTIONS } from '../models/AuditLog.js';
import { calendarDate, objectId, pagination, trimmed } from './common.js';

export const listAuditSchema = {
  query: z.object({
    entityType: trimmed(1, 50).optional(),
    actorId: objectId.optional(),
    action: z.enum(AUDIT_ACTIONS).optional(),
    from: calendarDate.optional(),
    to: calendarDate.optional(),
    ...pagination,
  }),
};
