import { apiClient } from './client.js';
import { cleanParams } from './params.js';

export async function fetchAuditLogs(filters) {
  const { data } = await apiClient.get('/audit-logs', { params: cleanParams(filters) });
  return { items: data.data, meta: data.meta };
}
