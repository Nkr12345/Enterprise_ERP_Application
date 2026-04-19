// ═══════════════════════════════════════════════════════
// AUTH STORE — Zustand global state for authentication
// ═══════════════════════════════════════════════════════
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import api from '../services/api';

export const useAuthStore = create(
  persist(
    (set, get) => ({
      user:            null,
      accessToken:     null,
      refreshToken:    null,
      isAuthenticated: false,

      // Login action
      login: async (identifier, password) => {
        const res = await api.post('/auth/login', { identifier, password });
        const { user, access_token, refresh_token } = res.data.data;
        set({
          user,
          accessToken:     access_token,
          refreshToken:    refresh_token,
          isAuthenticated: true,
        });
        api.defaults.headers.common['Authorization'] = `Bearer ${access_token}`;
        return user;
      },

      // Logout action
      logout: async () => {
        try { await api.post('/auth/logout'); } catch (_) {}
        delete api.defaults.headers.common['Authorization'];
        set({ user: null, accessToken: null, refreshToken: null, isAuthenticated: false });
      },

      // Update user in store
      setUser: (user) => set({ user }),

      // Refresh token
      refreshAccessToken: async () => {
        try {
          const { refreshToken } = get();
          if (!refreshToken) return false;
          const res = await api.post('/auth/refresh-token', { refresh_token: refreshToken });
          const { access_token, refresh_token } = res.data.data;
          set({ accessToken: access_token, refreshToken: refresh_token });
          api.defaults.headers.common['Authorization'] = `Bearer ${access_token}`;
          return true;
        } catch (_) {
          set({ user: null, accessToken: null, refreshToken: null, isAuthenticated: false });
          return false;
        }
      },

      // Check permission
      hasPermission: (module, action) => {
        const { user } = get();
        if (!user?.role) return false;
        const perms = user.role.permissions || {};
        if (perms.all) return true;
        return !!(perms[module] && (perms[module][action] || perms[module] === true));
      },

      // Check role
      hasRole: (...roles) => {
        const { user } = get();
        return roles.includes(user?.role?.name);
      },
    }),
    {
      name:    'erp-auth',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        user:            state.user,
        accessToken:     state.accessToken,
        refreshToken:    state.refreshToken,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
);
