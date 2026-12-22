import axios from 'axios';

const api = axios.create({ baseURL: '/api' });

api.interceptors.request.use((config) => {
  try {
    const saved = JSON.parse(localStorage.getItem('voltshare-auth'));
    if (saved?.token) config.headers.Authorization = `Bearer ${saved.token}`;
  } catch {
    /* ignore corrupt storage */
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (error) => {
    const status = error.response?.status;
    const url = error.config?.url || '';
    if (status === 401 && !url.startsWith('/auth')) {
      localStorage.removeItem('voltshare-auth');
      if (window.location.pathname !== '/login') {
        window.location.assign('/login?expired=1');
      }
    }
    return Promise.reject(error);
  }
);

/** Extracts { message, errors } from an Axios error in one place. */
export function apiError(error) {
  const data = error.response?.data;
 
  const backendUnreachable =
    error.response?.status === 500 && !(data && typeof data === 'object' && data.success !== undefined);

  return {
    status: error.response?.status || 0,
    message: backendUnreachable
      ? 'Cannot reach the VoltShare API. Is the backend running on port 5000? Start it with "npm run dev" in the server/ folder (or just "npm run dev" at the project root) — see README → Troubleshooting.'
      : data?.message || error.message || 'Network error — is the server running?',
    errors: data?.errors || [],
  };
}

export default api;
