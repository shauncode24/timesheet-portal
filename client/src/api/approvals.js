import { apiClient } from './client.js';
import { cleanParams } from './params.js';

export async function fetchApprovals(filters) {
  const { data } = await apiClient.get('/approvals', { params: cleanParams(filters) });
  return { items: data.data, meta: data.meta };
}

export async function fetchReviewDay(employeeId, date) {
  const { data } = await apiClient.get('/approvals/day', { params: { employeeId, date } });
  return data.data;
}

// action: approve, reject (with comment) or reopen (with reason).
export async function reviewDay(action, body) {
  const { data } = await apiClient.post(`/approvals/${action}`, body);
  return data.data;
}

export async function bulkApprove(items) {
  const { data } = await apiClient.post('/approvals/bulk-approve', { items });
  return data.data;
}
