import { apiClient } from './client.js';

export async function fetchHolidays(year) {
  const { data } = await apiClient.get('/holidays', { params: { year } });
  return data.data;
}

export async function createHoliday(details) {
  const { data } = await apiClient.post('/holidays', details);
  return data.data;
}

export async function deleteHoliday(id) {
  const { data } = await apiClient.delete(`/holidays/${id}`);
  return data.data;
}
