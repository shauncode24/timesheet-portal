import { apiClient } from './client.js';
import { cleanParams } from './params.js';

export async function fetchReport(path, filters) {
  const { data } = await apiClient.get(`/reports/${path}`, { params: cleanParams(filters) });
  return data.data;
}

export async function downloadCsv(path, filters, filename) {
  const { data } = await apiClient.get(`/reports/${path}`, {
    params: { ...cleanParams(filters), format: 'csv' },
    responseType: 'blob',
  });
  const url = URL.createObjectURL(data);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
