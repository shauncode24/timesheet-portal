import axios from 'axios';

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  timeout: 15000,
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
    return Promise.reject(normalised);
  },
);
