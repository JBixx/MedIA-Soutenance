const LOOPBACK_HOSTS = new Set(['localhost', '127.0.0.1', '0.0.0.0', '[::1]', '::1']);

/** Chemin de l'API servi par le proxy Vite (dev) ou nginx (prod), sur la même origine que la page. */
const SAME_ORIGIN_API_PATH = '/api/v1';

function currentLocation(): Location | null {
  return typeof window === 'undefined' ? null : window.location;
}

function isLoopback(hostname: string): boolean {
  return LOOPBACK_HOSTS.has(hostname.toLowerCase());
}

/**
 * Résout l'URL de l'API pour l'appareil qui affiche la page.
 *
 * `127.0.0.1` / `localhost` désignent l'appareil lui-même : depuis un téléphone ou un autre PC
 * du réseau, ces adresses pointent vers cet appareil et non vers le serveur. Dans ce cas (ou si
 * la page est en HTTPS et l'API en HTTP, ce que le navigateur bloque), on passe par le chemin
 * relatif `/api/v1`, relayé vers le backend par le proxy de même origine.
 */
function resolveApiBaseUrl(configured: string | undefined): string {
  const raw = (configured || SAME_ORIGIN_API_PATH).replace(/\/$/, '');
  const location = currentLocation();
  if (!location || raw.startsWith('/')) return raw;

  try {
    const api = new URL(raw);
    const pageIsRemote = !isLoopback(location.hostname);
    const mixedContent = location.protocol === 'https:' && api.protocol === 'http:';
    if ((pageIsRemote && isLoopback(api.hostname)) || mixedContent) {
      return SAME_ORIGIN_API_PATH;
    }
    return raw;
  } catch {
    return raw;
  }
}

/** Remplace un hôte loopback par l'hôte réellement utilisé pour ouvrir la page (port conservé). */
function resolveAppUrl(configured: string | undefined, fallbackPort: string): string {
  const location = currentLocation();
  const raw = configured || `http://localhost:${fallbackPort}`;
  if (!location) return raw;
  try {
    const url = new URL(raw);
    if (isLoopback(url.hostname) && !isLoopback(location.hostname)) {
      url.hostname = location.hostname;
      url.protocol = location.protocol;
    }
    return url.toString().replace(/\/$/, '');
  } catch {
    return raw;
  }
}

/**
 * Chemin de l'espace établissement sur une adresse unique (ngrok, `vite preview`, production) :
 * https://exemple.app/ = espace médecin, https://exemple.app/etablissement = espace hôpital.
 */
export const HOSPITAL_PATH_PREFIX = '/etablissement';

/** Développement « deux ports » historique : 3001 (médecin) et 3002 (hôpital). */
const DUAL_PORT_DEV = ['3001', '3002'].includes(currentLocation()?.port ?? '');
const ENV_HOSPITAL_SURFACE = import.meta.env.VITE_APP_SURFACE === 'hospital';
const ON_HOSPITAL_PATH =
  !ENV_HOSPITAL_SURFACE &&
  (currentLocation()?.pathname === HOSPITAL_PATH_PREFIX ||
    Boolean(currentLocation()?.pathname.startsWith(`${HOSPITAL_PATH_PREFIX}/`)));

/** Préfixe de route de l'espace hôpital ('' quand il a son propre port). */
export const HOSPITAL_BASENAME = ON_HOSPITAL_PATH ? HOSPITAL_PATH_PREFIX : '';

function sameOriginUrl(path = '') {
  const location = currentLocation();
  return location ? `${location.origin}${path}` : path;
}

export const APP_CONFIG = {
  APP_NAME: 'MedIA Care',
  APP_VERSION: '2.0.0',
  API_BASE_URL: resolveApiBaseUrl(import.meta.env.VITE_API_BASE_URL),
  APP_SURFACE: ENV_HOSPITAL_SURFACE || ON_HOSPITAL_PATH ? 'hospital' : 'doctor',
  HOSPITAL_APP_URL: DUAL_PORT_DEV
    ? resolveAppUrl(import.meta.env.VITE_HOSPITAL_APP_URL, '3002')
    : sameOriginUrl(HOSPITAL_PATH_PREFIX),
  DOCTOR_APP_URL: DUAL_PORT_DEV ? resolveAppUrl(import.meta.env.VITE_DOCTOR_APP_URL, '3001') : sameOriginUrl(),
  DEFAULT_AVATAR: 'https://ui-avatars.com/api/?background=2b8c7e&color=fff',
  ITEMS_PER_PAGE: 20,
  DEBOUNCE_MS: 300,
  TOAST_DURATION: 5000,
  MOCK_API_DELAY: 500,
} as const;

export const TEST_CREDENTIALS = {
  email: 'docteur@media-care.com',
  password: 'Medecin2025!',
} as const;
