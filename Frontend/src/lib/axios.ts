import axios from 'axios';
import { useAuthStore } from '../store/authStore';
import { useOrgStore } from '../store/orgStore';

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request Interceptor: Attach JWT Token & Multi-tenant X-Org-Id
api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().token || localStorage.getItem('auth_token');
  const currentOrg = useOrgStore.getState().currentOrg;

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  if (currentOrg?.id) {
    config.headers['X-Org-Id'] = currentOrg.id.toString();
  }

  return config;
});

// Response Interceptor: Handle unauthenticated & extract payload
api.interceptors.response.use(
  (response) => {
    // The backend uses sendSuccess(res, 200, message, data) which formats as { success: true, data: ..., message: ... }
    return response.data;
  },
  (error) => {
    if (error.response?.status === 401) {
      useAuthStore.getState().logout();
      const isPublicPath =
        window.location.pathname.startsWith('/login') ||
        window.location.pathname.startsWith('/register') ||
        window.location.pathname.startsWith('/apply') ||
        window.location.pathname.includes('/apply') ||
        window.location.pathname.startsWith('/oauth') ||
        window.location.pathname.startsWith('/auth');

      if (!isPublicPath) {
        window.location.href = '/login';
      }
    }
    const errorMessage = error.response?.data?.message || error.message || 'An unexpected error occurred';
    return Promise.reject(new Error(errorMessage));
  }
);
