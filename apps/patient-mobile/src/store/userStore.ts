import { create } from 'zustand';
import { mockUser } from '../mocks/user.mock';
import type { User } from '../types';

interface UserState {
  user: User;
  notificationCount: number;
  isUpdating: boolean;
  updateProfile: (data: Partial<User>) => Promise<void>;
  setNotificationCount: (count: number) => void;
}

export const useUserStore = create<UserState>((set) => ({
  user: mockUser,
  notificationCount: 3,
  isUpdating: false,

  updateProfile: async (data: Partial<User>) => {
    set({ isUpdating: true });
    await new Promise((resolve) => setTimeout(resolve, 1000));
    set((state) => ({
      user: { ...state.user, ...data },
      isUpdating: false,
    }));
  },

  setNotificationCount: (count: number) => {
    set({ notificationCount: count });
  },
}));
