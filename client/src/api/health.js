import { apiClient } from './client.js';

export async function fetchHealth() {
  const { data } = await apiClient.get('/health');
  return data.data;
}
