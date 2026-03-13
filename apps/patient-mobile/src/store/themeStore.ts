import { create } from 'zustand';

interface ThemeState {
  isDarkMode: boolean;
  language: string;
  toggleDarkMode: () => void;
  setLanguage: (lang: string) => void;
}

export const useThemeStore = create<ThemeState>((set) => ({
  isDarkMode: false,
  language: 'en',

  toggleDarkMode: () => {
    set((state) => ({ isDarkMode: !state.isDarkMode }));
  },

  setLanguage: (lang: string) => {
    set({ language: lang });
  },
}));
