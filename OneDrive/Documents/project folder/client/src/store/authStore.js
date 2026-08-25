import { create } from 'zustand';
import api from '../services/api';

export const useAuthStore = create((set, get) => ({
  user: null,
  token: null,
  isAuthenticated: false,
  isLoading: false,
  error: null,

  initAuth: () => {
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem('agentflow_auth');
        if (stored) {
          const parsed = JSON.parse(stored);
          if (parsed.token && parsed.user) {
            set({
              user: parsed.user,
              token: parsed.token,
              isAuthenticated: true
            });
            // Refresh profile in background
            get().fetchProfile();
          }
        }
      } catch (e) {}
    }
  },

  login: async (email, password) => {
    set({ isLoading: true, error: null });
    try {
      const res = await api.post('/auth/login', { email, password });
      const { token, user } = res.data.data;
      
      if (typeof window !== 'undefined') {
        localStorage.setItem('agentflow_auth', JSON.stringify({ token, user }));
      }

      set({
        user,
        token,
        isAuthenticated: true,
        isLoading: false,
        error: null
      });

      return { success: true, user };
    } catch (err) {
      const msg = err.response?.data?.error?.message || err.message || 'Login failed';
      set({ isLoading: false, error: msg });
      return { success: false, error: msg };
    }
  },

  register: async (name, email, password, role = 'operator') => {
    set({ isLoading: true, error: null });
    try {
      const res = await api.post('/auth/register', { name, email, password, role });
      const { token, user } = res.data.data;

      if (typeof window !== 'undefined') {
        localStorage.setItem('agentflow_auth', JSON.stringify({ token, user }));
      }

      set({
        user,
        token,
        isAuthenticated: true,
        isLoading: false,
        error: null
      });

      return { success: true, user };
    } catch (err) {
      const msg = err.response?.data?.error?.message || err.message || 'Registration failed';
      set({ isLoading: false, error: msg });
      return { success: false, error: msg };
    }
  },

  logout: () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('agentflow_auth');
    }
    set({
      user: null,
      token: null,
      isAuthenticated: false,
      error: null
    });
  },

  fetchProfile: async () => {
    try {
      const res = await api.get('/auth/me');
      set({ user: res.data.data, isAuthenticated: true });
    } catch (err) {
      if (err.response?.status === 401) {
        get().logout();
      }
    }
  }
}));
