import { create } from 'zustand';
import { User } from '@/types';
import {
  adminLogin,
  doctorLogin,
  fetchAdminMe,
  fetchDoctorMe,
} from '@/services/api/auth';

interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  login: (email: string, password: string, role?: 'doctor' | 'admin') => Promise<void>;
  logout: () => void;
  checkAuth: () => Promise<void>;
  markDoctorPasswordChanged: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  token: null,
  isAuthenticated: false,
  isLoading: false,
  error: null,

  login: async (email: string, password: string, role: 'doctor' | 'admin' = 'doctor') => {
    set({ isLoading: true, error: null });
    try {
      const tokenResponse = role === 'admin'
        ? await adminLogin(email, password)
        : await doctorLogin(email, password);

      localStorage.setItem('auth_token', tokenResponse.access_token);

      if (role === 'admin') {
        const profile = await fetchAdminMe();
        const user: User = {
          id: profile.id,
          email: profile.email,
          firstName: profile.first_name,
          lastName: profile.last_name,
          role: 'admin',
        };
        localStorage.setItem('auth_user', JSON.stringify(user));
        set({
          user,
          token: tokenResponse.access_token,
          isAuthenticated: true,
          isLoading: false,
          error: null,
        });
        return;
      }

      const profile = await fetchDoctorMe();
      const user: User = {
        id: profile.id,
        email: profile.email,
        firstName: profile.first_name,
        lastName: profile.last_name,
        role: 'doctor',
        specialty: profile.specialty,
        avatar: profile.avatar,
        phone: profile.phone,
        mustChangePassword: profile.must_change_password ?? false,
      };
      localStorage.setItem('auth_user', JSON.stringify(user));
      set({
        user,
        token: tokenResponse.access_token,
        isAuthenticated: true,
        isLoading: false,
        error: null,
      });
    } catch {
      set({ error: 'Email ou mot de passe incorrect', isLoading: false });
      throw new Error('Email ou mot de passe incorrect');
    }
  },

  logout: () => {
    localStorage.removeItem('auth_token');
    localStorage.removeItem('auth_user');
    set({ user: null, token: null, isAuthenticated: false });
  },

  checkAuth: async () => {
    const token = localStorage.getItem('auth_token');
    const userStr = localStorage.getItem('auth_user');
    if (token && userStr) {
      try {
        const user = JSON.parse(userStr) as User;
        set({ user, token, isAuthenticated: true });
      } catch {
        set({ user: null, token: null, isAuthenticated: false });
      }
    } else {
      set({ user: null, token: null, isAuthenticated: false });
    }
  },

  markDoctorPasswordChanged: () => {
    set((state) => {
      if (!state.user || state.user.role !== 'doctor') return state;
      const updatedUser: User = { ...state.user, mustChangePassword: false };
      localStorage.setItem('auth_user', JSON.stringify(updatedUser));
      return { ...state, user: updatedUser };
    });
  },
}));
