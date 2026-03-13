export const colors = {
  primary: {
    DEFAULT: '#1A56DB',
    light: '#3B82F6',
    dark: '#1E40AF',
    gradient: {
      start: '#1A56DB',
      middle: '#2563EB',
      end: '#1E40AF',
    },
  },
  accent: {
    blue: '#2563EB',
    pink: '#EC4899',
  },
  neutral: {
    background: '#F9FAFB',
    card: '#FFFFFF',
    border: '#E5E7EB',
  },
  text: {
    primary: '#111827',
    secondary: '#6B7280',
    light: '#9CA3AF',
    white: '#FFFFFF',
  },
  semantic: {
    success: '#10B981',
    warning: '#F59E0B',
    danger: '#EF4444',
    emergency: '#DC2626',
    info: '#3B82F6',
  },
  star: '#FBBF24',
  transparent: 'transparent',
  white: '#FFFFFF',
  black: '#000000',
} as const;

export type ColorKey = keyof typeof colors;
