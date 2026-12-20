import axios from 'axios';
import { getToken, setToken } from './session.js';

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  timeout: 15000,
});

apiClient.interceptors.request.use((config) => {
  const token = getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Turns the API error envelope (or a network failure) into one predictable error shape.
apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    let body = error.response?.data;
    // A failed file download still carries the JSON error envelope, inside a Blob.
    if (body instanceof Blob) body = await body.text().then(JSON.parse).catch(() => null);
    const apiError = body?.error;
    const normalised = new Error(apiError?.message ?? 'Cannot reach the server');
    normalised.status = error.response?.status;
    normalised.code = apiError?.code ?? 'NETWORK_ERROR';
    normalised.details = apiError?.details;
    // Only a dead session logs out: a wrong password at login is also a 401.
    if (normalised.code === 'UNAUTHENTICATED') setToken(null);
    return Promise.reject(normalised);
  },
);
