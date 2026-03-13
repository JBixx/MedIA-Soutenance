export const API_ENDPOINTS = {
  AUTH: {
    LOGIN: '/auth/login',
    LOGOUT: '/auth/logout',
    ME: '/auth/me',
  },
  PATIENTS: {
    LIST: '/patients',
    DETAIL: (id: string) => `/patients/${id}`,
    CREATE: '/patients',
    UPDATE: (id: string) => `/patients/${id}`,
  },
  CONSULTATIONS: {
    LIST: '/consultations',
    DETAIL: (id: string) => `/consultations/${id}`,
    CREATE: '/consultations',
  },
  EMERGENCY: {
    LIST: '/emergencies',
    DETAIL: (id: string) => `/emergencies/${id}`,
    UPDATE: (id: string) => `/emergencies/${id}`,
  },
  AI: {
    SUMMARY: (patientId: string) => `/ai/summary/${patientId}`,
    PREDIAGNOSIS: '/ai/prediagnosis',
  },
} as const;
