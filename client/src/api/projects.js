import { apiClient } from './client.js';
import { cleanParams } from './params.js';

export async function fetchProjects(filters) {
  const { data } = await apiClient.get('/projects', { params: cleanParams(filters) });
  return { items: data.data, meta: data.meta };
}

export async function createProject(details) {
  const { data } = await apiClient.post('/projects', details);
  return data.data;
}

export async function updateProject(id, changes) {
  const { data } = await apiClient.patch(`/projects/${id}`, changes);
  return data.data;
}

export async function setProjectMembers(id, employeeIds) {
  const { data } = await apiClient.put(`/projects/${id}/members`, { employeeIds });
  return data.data;
}

export async function fetchTasks(projectId, filters = {}) {
  const { data } = await apiClient.get(`/projects/${projectId}/tasks`, {
    params: cleanParams(filters),
  });
  return data.data;
}

export async function createTask(projectId, details) {
  const { data } = await apiClient.post(`/projects/${projectId}/tasks`, details);
  return data.data;
}

export async function updateTask(id, changes) {
  const { data } = await apiClient.patch(`/tasks/${id}`, changes);
  return data.data;
}
