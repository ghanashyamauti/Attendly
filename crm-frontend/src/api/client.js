import axios from 'axios';
import toast from 'react-hot-toast';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://127.0.0.1:8007',
  headers: { 'Content-Type': 'application/json' },
});

// Request Interceptor: Inject JWT token for superadmin
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('superadmin_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response Interceptor: Catch 401/403 and redirect to login
let alertShown = false;
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && !error.config.url.includes('/saas-superadmin/login')) {
      if (!alertShown) {
        alertShown = true;
        localStorage.removeItem('superadmin_token');
        toast.error('Superadmin session expired. Please sign in again.');
        setTimeout(() => {
          alertShown = false;
          window.location.href = '/login';
        }, 1500);
      }
    }
    return Promise.reject(error);
  }
);

export default api;
