export const APP_CONFIG = {
  APP_NAME: 'MedIA Care',
  APP_VERSION: '1.0.0',
  API_BASE_URL: import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000/api/v1',
  DEFAULT_AVATAR: 'https://ui-avatars.com/api/?background=2563EB&color=fff',
  ITEMS_PER_PAGE: 20,
  DEBOUNCE_MS: 300,
  TOAST_DURATION: 5000,
  MOCK_API_DELAY: 500,
} as const;

export const TEST_CREDENTIALS = {
  email: 'docteur@media-care.com',
  password: 'Medecin2025!',
} as const;
