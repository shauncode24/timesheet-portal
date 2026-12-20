import { listAuditLogs } from '../services/audit.service.js';
import { sendSuccess } from '../utils/response.js';

export async function list(req, res) {
  const { items, meta } = await listAuditLogs(req.validated.query);
  sendSuccess(res, items, { meta });
}
