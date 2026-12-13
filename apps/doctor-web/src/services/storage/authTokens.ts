/**
 * Accès centralisé aux jetons et au profil de session (localStorage).
 * Toute lecture/écriture est protégée : un stockage indisponible (navigation privée
 * stricte, quota) ne doit jamais faire planter l'application.
 */
const ACCESS_KEY = 'auth_token';
const REFRESH_KEY = 'auth_refresh';
const USER_KEY = 'auth_user';

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string | null) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    /* stockage indisponible */
  }
}

export const authTokens = {
  getAccess: () => read(ACCESS_KEY),
  getRefresh: () => read(REFRESH_KEY),
  set(access: string, refresh?: string | null) {
    write(ACCESS_KEY, access);
    if (refresh) write(REFRESH_KEY, refresh);
  },
  getUserJson: () => read(USER_KEY),
  setUserJson: (json: string) => write(USER_KEY, json),
  clear() {
    write(ACCESS_KEY, null);
    write(REFRESH_KEY, null);
    write(USER_KEY, null);
  },
};
