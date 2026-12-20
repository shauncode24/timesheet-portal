import { apiClient } from './client.js';

export async function fetchDay(date) {
  const { data } = await apiClient.get('/timesheets/day', { params: { date } });
  return data.data;
}

export async function fetchWeek(start) {
  const { data } = await apiClient.get('/timesheets/week', { params: { start } });
  return data.data;
}

export async function createEntry(entry) {
  const { data } = await apiClient.post('/timesheets/entries', entry);
  return data.data;
}

export async function updateEntry(id, changes) {
  const { data } = await apiClient.patch(`/timesheets/entries/${id}`, changes);
  return data.data;
}

export async function deleteEntry(id) {
  const { data } = await apiClient.delete(`/timesheets/entries/${id}`);
  return data.data;
}

export async function submitDay(date) {
  const { data } = await apiClient.post(`/timesheets/days/${date}/submit`);
  return data.data;
}

export async function recallDay(date) {
  const { data } = await apiClient.post(`/timesheets/days/${date}/recall`);
  return data.data;
}

export async function copyPreviousDay(date) {
  const { data } = await apiClient.post(`/timesheets/days/${date}/copy-previous`);
  return data.data;
}
