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
  (error) => {
    const apiError = error.response?.data?.error;
    const normalised = new Error(apiError?.message ?? 'Cannot reach the server');
    normalised.status = error.response?.status;
    normalised.code = apiError?.code ?? 'NETWORK_ERROR';
    normalised.details = apiError?.details;
    // Only a dead session logs out: a wrong password at login is also a 401.
    if (normalised.code === 'UNAUTHENTICATED') setToken(null);
    return Promise.reject(normalised);
  },
);
