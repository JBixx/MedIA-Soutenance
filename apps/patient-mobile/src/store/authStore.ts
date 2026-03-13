import { create } from 'zustand';
import { mockUser } from '../mocks/user.mock';
import type { User } from '../types';

interface AuthState {
  isAuthenticated: boolean;
  isLoading: boolean;
  user: User | null;
  hasSeenOnboarding: boolean;
  error: string | null;
  login: (email: string, password: string) => Promise<void>;
  register: (data: RegisterData) => Promise<void>;
  logout: () => void;
  setOnboardingSeen: () => void;
  clearError: () => void;
}

interface RegisterData {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  password: string;
}

export const useAuthStore = create<AuthState>((set) => ({
  isAuthenticated: false,
  isLoading: false,
  user: null,
  hasSeenOnboarding: false,
  error: null,

  login: async (email: string, password: string) => {
    set({ isLoading: true, error: null });
    try {
      // Simulate API call
      await new Promise((resolve) => setTimeout(resolve, 1500));

      if (email === 'patient@test.com' && password === 'Patient123!') {
        set({ isAuthenticated: true, user: mockUser, isLoading: false });
      } else {
        set({ error: 'Invalid email or password', isLoading: false });
      }
    } catch {
      set({ error: 'Something went wrong. Please try again.', isLoading: false });
    }
  },

  register: async (data: RegisterData) => {
    set({ isLoading: true, error: null });
    try {
      await new Promise((resolve) => setTimeout(resolve, 2000));
      const newUser: User = {
        ...mockUser,
        firstName: data.firstName,
        lastName: data.lastName,
        fullName: `${data.firstName} ${data.lastName}`,
        email: data.email,
        phone: data.phone,
      };
      set({ isAuthenticated: true, user: newUser, isLoading: false });
    } catch {
      set({ error: 'Registration failed. Please try again.', isLoading: false });
    }
  },

  logout: () => {
    set({ isAuthenticated: false, user: null, error: null });
  },

  setOnboardingSeen: () => {
    set({ hasSeenOnboarding: true });
  },

  clearError: () => {
    set({ error: null });
  },
}));
