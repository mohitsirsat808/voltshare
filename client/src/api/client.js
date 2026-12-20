import axios from 'axios';

/**
 * Shared Axios instance.
 * - Dev builds call relative /api URLs which Vite proxies to Express.
 * - Auth token is attached to every request automatically.
 * - A 401 on any endpoint except /auth/* logs the user out (expired token).
 */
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
  return {
    status: error.response?.status || 0,
    message: data?.message || error.message || 'Network error — is the server running?',
    errors: data?.errors || [],
  };
}

export default api;
