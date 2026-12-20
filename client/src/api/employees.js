import { apiClient } from './client.js';
import { cleanParams } from './params.js';

export async function fetchEmployees(filters) {
  const { data } = await apiClient.get('/employees', { params: cleanParams(filters) });
  return { items: data.data, meta: data.meta };
}

export async function createEmployee(details) {
  const { data } = await apiClient.post('/employees', details);
  return data.data;
}

export async function updateEmployee(id, changes) {
  const { data } = await apiClient.patch(`/employees/${id}`, changes);
  return data.data;
}

export async function setEmployeeStatus(id, isActive) {
  const { data } = await apiClient.patch(`/employees/${id}/status`, { isActive });
  return data.data;
}

export async function resetEmployeePassword(id) {
  const { data } = await apiClient.post(`/employees/${id}/reset-password`);
  return data.data;
}

export async function fetchAllEmployees(filters) {
  const all = [];
  let page = 1;
  let total;
  do {
    const list = await fetchEmployees({ ...filters, page, limit: 100 });
    all.push(...list.items);
    total = list.meta.total;
    page += 1;
  } while (all.length < total);
  return all;
}
