import { create } from 'zustand';
import { User } from '@/types';
import { APP_CONFIG } from '@/constants/config';
import {
  fetchAdminMe,
  fetchDoctorMe,
  getApiErrorMessage,
  loginSession,
} from '@/services/api/auth';
import { authTokens } from '@/services/storage/authTokens';

class WrongSurfaceError extends Error {
  constructor(
    message: string,
    public redirectUrl?: string
  ) {
    super(message);
    this.name = 'WrongSurfaceError';
  }
}

export { WrongSurfaceError };

interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  checkAuth: () => Promise<void>;
  markDoctorPasswordChanged: () => void;
  /** Met à jour le profil en mémoire et en stockage (ex. après modification dans Paramètres). */
  updateUser: (patch: Partial<User>) => void;
}

function homeForRole(role: User['role']): string {
  if (role === 'admin') return '/admin/dashboard';
  if (role === 'hospital') return '/hospital';
  return '/dashboard';
}

export { homeForRole };

/** Mémorise la page visée par un visiteur non connecté, pour l'y ramener après connexion. */
export function rememberAuthRedirect(path: string) {
  try {
    if (path.startsWith('/') && path !== '/' && !path.startsWith('/login')) sessionStorage.setItem('auth_redirect', path);
  } catch {
    /* stockage indisponible */
  }
}

/** Page demandée avant une reconnexion forcée (session expirée), consommée une seule fois. */
export function consumeAuthRedirect(): string | null {
  try {
    const value = sessionStorage.getItem('auth_redirect');
    sessionStorage.removeItem('auth_redirect');
    return value && value.startsWith('/') ? value : null;
  } catch {
    return null;
  }
}

/**
 * Lecture synchrone de la session persistée : le store est déjà « connecté » au tout premier
 * rendu. Sans cela, un rafraîchissement de page redirigeait vers /login avant que la session
 * ne soit relue (impression de déconnexion intempestive).
 */
function readPersistedSession(): Pick<AuthState, 'user' | 'token' | 'isAuthenticated'> {
  const token = authTokens.getAccess();
  const userJson = authTokens.getUserJson();
  if (!token || !userJson) return { user: null, token: null, isAuthenticated: false };
  try {
    return { user: JSON.parse(userJson) as User, token, isAuthenticated: true };
  } catch {
    return { user: null, token: null, isAuthenticated: false };
  }
}

export const useAuthStore = create<AuthState>((set) => ({
  ...readPersistedSession(),
  isLoading: false,
  error: null,

  login: async (email: string, password: string) => {
    set({ isLoading: true, error: null });
    try {
      const session = await loginSession(email, password);
      const appSurface = APP_CONFIG.APP_SURFACE;

      if (appSurface === 'hospital' && session.surface !== 'hospital') {
        authTokens.clear();
        const msg =
          'Ce compte n’appartient pas à un établissement. Utilisez l’espace médecin.';
        set({ error: msg, isLoading: false, isAuthenticated: false, user: null, token: null });
        throw new WrongSurfaceError(msg, APP_CONFIG.DOCTOR_APP_URL);
      }

      if (appSurface !== 'hospital' && session.surface === 'hospital') {
        authTokens.clear();
        const msg =
          'Ce compte est un établissement. Ouvrez l’espace hôpital pour vous connecter.';
        set({ error: msg, isLoading: false, isAuthenticated: false, user: null, token: null });
        throw new WrongSurfaceError(msg, APP_CONFIG.HOSPITAL_APP_URL);
      }

      authTokens.set(session.access_token, session.refresh_token);

      let user: User;
      if (session.surface === 'admin') {
        const profile = await fetchAdminMe();
        user = {
          id: profile.id,
          email: profile.email,
          firstName: profile.first_name,
          lastName: profile.last_name,
          role: 'admin',
        };
      } else {
        const profile = await fetchDoctorMe();
        user = {
          id: profile.id,
          email: profile.email,
          firstName: profile.first_name,
          lastName: profile.last_name,
          role: session.surface === 'hospital' ? 'hospital' : 'doctor',
          specialty: profile.specialty,
          hospital: profile.hospital,
          avatar: profile.avatar,
          phone: profile.phone,
          mustChangePassword: profile.must_change_password ?? false,
          contractStatus: profile.contract_status ?? 'approved',
        };
      }
      authTokens.setUserJson(JSON.stringify(user));
      set({ user, token: session.access_token, isAuthenticated: true, isLoading: false, error: null });
    } catch (err) {
      if (err instanceof WrongSurfaceError) {
        throw err;
      }
      // Un échec réseau (API injoignable, mauvaise URL depuis un autre appareil…) ne doit
      // jamais être présenté comme un mauvais mot de passe.
      authTokens.clear();
      const message = getApiErrorMessage(err, 'Email ou mot de passe incorrect');
      set({ error: message, isLoading: false, isAuthenticated: false, user: null, token: null });
      throw new Error(message);
    }
  },

  logout: () => {
    authTokens.clear();
    set({ user: null, token: null, isAuthenticated: false });
  },

  checkAuth: async () => {
    set(readPersistedSession());
  },

  markDoctorPasswordChanged: () => {
    set((state) => {
      if (!state.user || state.user.role !== 'doctor') return state;
      const updatedUser: User = { ...state.user, mustChangePassword: false };
      authTokens.setUserJson(JSON.stringify(updatedUser));
      return { ...state, user: updatedUser };
    });
  },

  updateUser: (patch) => {
    set((state) => {
      if (!state.user) return state;
      const updatedUser: User = { ...state.user, ...patch };
      authTokens.setUserJson(JSON.stringify(updatedUser));
      return { ...state, user: updatedUser };
    });
  },
}));

// Session fermée dans un autre onglet (déconnexion, expiration) : on se resynchronise.
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key === 'auth_token' || event.key === 'auth_user') {
      useAuthStore.setState(readPersistedSession());
    }
  });
}
