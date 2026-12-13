/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_BASE_URL?: string;
  readonly VITE_APP_SURFACE?: string;
  readonly VITE_HOSPITAL_APP_URL?: string;
  readonly VITE_DOCTOR_APP_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
