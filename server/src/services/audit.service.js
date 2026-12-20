import { env } from '../config/env.js';
import { AuditLog } from '../models/AuditLog.js';
import { addDays, startOfDay } from '../utils/dateUtils.js';
import { paginate } from '../utils/pagination.js';

export async function recordAudit(entry) {
  await AuditLog.create(entry);
}

// `from` and `to` are whole days in the organisation's timezone, both included.
function createdBetween(from, to) {
  if (!from && !to) return undefined;
  return {
    ...(from && { $gte: startOfDay(from, env.ORG_TIMEZONE) }),
    ...(to && { $lt: startOfDay(addDays(to, 1), env.ORG_TIMEZONE) }),
  };
}

export async function listAuditLogs({ entityType, actorId, action, from, to, page, limit }) {
  const createdAt = createdBetween(from, to);
  const filter = {
    ...(entityType && { entityType }),
    ...(actorId && { actorId }),
    ...(action && { action }),
    ...(createdAt && { createdAt }),
  };
  const { items, meta } = await paginate(
    AuditLog,
    filter,
    { page, limit },
    { createdAt: -1, _id: -1 },
  );
  await AuditLog.populate(items, [
    { path: 'actorId', select: 'name' },
    { path: 'subjectEmployeeId', select: 'name' },
  ]);

  return {
    meta,
    items: items.map((record) => ({
      _id: record._id,
      createdAt: record.createdAt,
      action: record.action,
      entityType: record.entityType,
      entityId: record.entityId,
      actor: record.actorId?.name ?? null,
      subject: record.subjectEmployeeId?.name ?? null,
      reason: record.reason ?? null,
      before: record.before ?? null,
      after: record.after ?? null,
    })),
  };
}
