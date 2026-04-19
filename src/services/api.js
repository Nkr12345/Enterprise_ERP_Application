// ═══════════════════════════════════════════════════════
// API SERVICE — Axios instance with interceptors
// ═══════════════════════════════════════════════════════
import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api/v1',
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
    'Accept':       'application/json',
  },
});

// ── Request interceptor ──
api.interceptors.request.use(
  (config) => {
    // Get token from store
    try {
      const stored = localStorage.getItem('erp-auth');
      if (stored) {
        const { state } = JSON.parse(stored);
        if (state?.accessToken) {
          config.headers.Authorization = `Bearer ${state.accessToken}`;
        }
      }
    } catch (_) {}

    // Add branch ID if set
    const branch = localStorage.getItem('erp-branch');
    if (branch) config.headers['X-Branch-ID'] = branch;

    return config;
  },
  (error) => Promise.reject(error)
);

// ── Response interceptor ──
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;

    // Handle 401 — try refresh token
    if (error.response?.status === 401 && !original._retry) {
      original._retry = true;
      try {
        const { useAuthStore } = await import('../store/authStore');
        const refreshed = await useAuthStore.getState().refreshAccessToken();
        if (refreshed) {
          return api(original);
        }
      } catch (_) {}
      // Refresh failed — redirect to login
      window.location.href = '/login';
    }

    return Promise.reject(error);
  }
);

export default api;
