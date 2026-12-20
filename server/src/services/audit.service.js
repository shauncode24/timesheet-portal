import { AuditLog } from '../models/AuditLog.js';

export async function recordAudit(entry) {
  await AuditLog.create(entry);
}
