import axios, { AxiosHeaders, type AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { APP_CONFIG, HOSPITAL_BASENAME } from '@/constants/config';
import { authTokens } from '@/services/storage/authTokens';

const apiClient = axios.create({
  baseURL: APP_CONFIG.API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
    // Évite la page d'avertissement de ngrok (offre gratuite) sur les appels d'API.
    'ngrok-skip-browser-warning': 'true',
  },
  timeout: 15000,
});

/** Requêtes d'authentification : un 401 y signifie « mauvais identifiants », pas « session expirée ». */
const AUTH_ENDPOINTS = [
  '/auth/session',
  '/auth/login',
  '/auth/admin/login',
  '/auth/register',
  '/auth/forgot-password',
  '/auth/reset-password',
  '/auth/refresh',
];

/** Renouvelle le jeton s'il expire dans moins de 2 minutes. */
const REFRESH_MARGIN_MS = 2 * 60 * 1000;

function isAuthEndpoint(url?: string) {
  const value = String(url || '');
  return AUTH_ENDPOINTS.some((path) => value.includes(path));
}

function tokenExpiry(token: string): number | null {
  try {
    const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    return typeof payload.exp === 'number' ? payload.exp * 1000 : null;
  } catch {
    return null;
  }
}

let refreshPromise: Promise<string | null> | null = null;

/**
 * Un seul renouvellement à la fois : les requêtes concurrentes attendent la même promesse.
 * Utilise axios « nu » pour ne pas repasser par les intercepteurs (pas de boucle).
 */
export function refreshAccessToken(): Promise<string | null> {
  if (refreshPromise) return refreshPromise;
  const refreshToken = authTokens.getRefresh();
  if (!refreshToken) return Promise.resolve(null);

  refreshPromise = axios
    .post<{ access_token: string; refresh_token: string }>(
      `${APP_CONFIG.API_BASE_URL}/auth/refresh`,
      { refresh_token: refreshToken },
      { timeout: 15000 }
    )
    .then(({ data }) => {
      authTokens.set(data.access_token, data.refresh_token);
      return data.access_token;
    })
    .catch((err: AxiosError) => {
      // Seul un refus explicite invalide la session ; une coupure réseau ne déconnecte pas.
      if (err.response?.status === 401 || err.response?.status === 422) authTokens.clear();
      return null;
    })
    .finally(() => {
      refreshPromise = null;
    });
  return refreshPromise;
}

/** Jeton d'accès valide (renouvelé si besoin) — pour les usages hors axios, comme le WebSocket. */
export async function ensureFreshAccessToken(): Promise<string | null> {
  const token = authTokens.getAccess();
  if (!token) return null;
  const expiry = tokenExpiry(token);
  if (expiry && expiry - Date.now() < REFRESH_MARGIN_MS) return (await refreshAccessToken()) ?? token;
  return token;
}

function redirectToLogin() {
  authTokens.clear();
  const base = APP_CONFIG.APP_SURFACE === 'hospital' ? HOSPITAL_BASENAME : '';
  const loginPath = APP_CONFIG.APP_SURFACE === 'hospital' ? `${base}/` : '/login';
  if (window.location.pathname !== loginPath && window.location.pathname !== base) {
    // Chemin relatif au routeur (sans le préfixe /etablissement) : il sera rejoué par navigate().
    const from = `${window.location.pathname.slice(base.length) || '/'}${window.location.search}`;
    try {
      sessionStorage.setItem('auth_redirect', from);
    } catch {
      /* stockage indisponible */
    }
    window.location.href = loginPath;
  }
}

apiClient.interceptors.request.use(async (config) => {
  if (config.data instanceof FormData) {
    const headers = AxiosHeaders.from(config.headers);
    headers.delete('Content-Type');
    config.headers = headers;
  }

  let token = authTokens.getAccess();
  if (token && !isAuthEndpoint(config.url)) {
    const expiry = tokenExpiry(token);
    if (expiry && expiry - Date.now() < REFRESH_MARGIN_MS) {
      token = (await refreshAccessToken()) ?? token;
    }
  }
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const original = error.config as (InternalAxiosRequestConfig & { _retried?: boolean }) | undefined;
    if (error.response?.status !== 401 || !original || isAuthEndpoint(original.url)) {
      return Promise.reject(error);
    }
    if (!original._retried) {
      original._retried = true;
      const fresh = await refreshAccessToken();
      if (fresh) {
        original.headers.Authorization = `Bearer ${fresh}`;
        return apiClient(original);
      }
    }
    // Jeton rejeté et renouvellement impossible : la session est réellement terminée.
    if (!authTokens.getRefresh() || original._retried) redirectToLogin();
    return Promise.reject(error);
  }
);

export default apiClient;
