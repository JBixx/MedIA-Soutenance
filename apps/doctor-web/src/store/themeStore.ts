import { create } from 'zustand';

const THEME_KEY = 'media-care-theme';

function readStoredDark(): boolean {
  try {
    return localStorage.getItem(THEME_KEY) === 'dark';
  } catch {
    return false;
  }
}

function applyDarkClass(isDark: boolean) {
  const root = document.documentElement;
  root.classList.toggle('dark', isDark);
}

interface ThemeState {
  sidebarCollapsed: boolean;
  isDark: boolean;
  toggleSidebar: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  toggleDark: () => void;
  setDark: (isDark: boolean) => void;
}

export const useThemeStore = create<ThemeState>((set) => {
  const isDark = readStoredDark();
  if (typeof document !== 'undefined') applyDarkClass(isDark);

  return {
    sidebarCollapsed: false,
    isDark,
    toggleSidebar: () => set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
    setSidebarCollapsed: (collapsed) => set({ sidebarCollapsed: collapsed }),
    toggleDark: () =>
      set((state) => {
        const next = !state.isDark;
        localStorage.setItem(THEME_KEY, next ? 'dark' : 'light');
        applyDarkClass(next);
        return { isDark: next };
      }),
    setDark: (isDark) => {
      localStorage.setItem(THEME_KEY, isDark ? 'dark' : 'light');
      applyDarkClass(isDark);
      set({ isDark });
    },
  };
});
