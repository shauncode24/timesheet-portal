import { apiClient } from './client.js';

export async function login(credentials) {
  const { data } = await apiClient.post('/auth/login', credentials);
  return data.data;
}

export async function fetchMe() {
  const { data } = await apiClient.get('/auth/me');
  return data.data;
}

export async function changePassword(passwords) {
  const { data } = await apiClient.post('/auth/change-password', passwords);
  return data.data;
}
