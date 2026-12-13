import apiClient from '@/services/api/client';
import { APP_CONFIG } from '@/constants/config';
import { authTokens } from '@/services/storage/authTokens';

interface TokenResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
}

export interface SessionLoginResponse extends TokenResponse {
  surface: 'doctor' | 'hospital' | 'admin';
  account_role: string;
}

interface DoctorMeResponse {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone?: string;
  specialty?: string;
  hospital?: string;
  avatar?: string;
  status: string;
  must_change_password?: boolean;
  account_role?: string;
  contract_status?: 'none' | 'submitted' | 'approved' | 'rejected';
}

interface AdminMeResponse {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
}

export interface DoctorRegisterPayload {
  first_name: string;
  last_name: string;
  email: string;
  password: string;
  phone?: string;
  city?: string;
  specialty?: string;
  license_number?: string;
  experience_years?: number;
  hospital?: string;
  bio?: string;
}

export interface RegisterFilesPayload {
  cv?: File | null;
  motivation_letter?: File | null;
  diploma?: File | null;
  license_doc?: File | null;
}

export async function loginSession(email: string, password: string): Promise<SessionLoginResponse> {
  const { data } = await apiClient.post<SessionLoginResponse>('/auth/session', { email, password });
  return data;
}

export async function doctorLogin(email: string, password: string): Promise<TokenResponse> {
  const { data } = await apiClient.post<TokenResponse>('/auth/login', { email, password });
  return data;
}

export async function adminLogin(email: string, password: string): Promise<TokenResponse> {
  const { data } = await apiClient.post<TokenResponse>('/auth/admin/login', { email, password });
  return data;
}

export async function fetchDoctorMe(): Promise<DoctorMeResponse> {
  const { data } = await apiClient.get<DoctorMeResponse>('/auth/me');
  return data;
}

export async function fetchAdminMe(): Promise<AdminMeResponse> {
  const { data } = await apiClient.get<AdminMeResponse>('/auth/admin/me');
  return data;
}

/** Change le mot de passe. Les autres appareils sont déconnectés ; celui-ci reçoit une nouvelle session. */
export async function changeDoctorPassword(
  currentPassword: string,
  newPassword: string
): Promise<void> {
  const { data } = await apiClient.post<Partial<TokenResponse>>('/auth/change-password', {
    current_password: currentPassword,
    new_password: newPassword,
  });
  if (data?.access_token) authTokens.set(data.access_token, data.refresh_token);
}

/** Déconnecte tous les autres appareils (l'appareil courant reste connecté). */
export async function logoutAllDevices(): Promise<void> {
  const { data } = await apiClient.post<TokenResponse>('/auth/logout-all');
  authTokens.set(data.access_token, data.refresh_token);
}

export async function registerDoctor(payload: DoctorRegisterPayload): Promise<{ id: string }> {
  const { data } = await apiClient.post<{ id: string }>('/auth/register', payload, { timeout: 30000 });
  if (!data?.id) {
    throw new Error("L'inscription n'a pas renvoyé d'identifiant médecin.");
  }
  return { id: String(data.id) };
}

export async function uploadDoctorDocuments(
  doctorId: string,
  files: RegisterFilesPayload
): Promise<void> {
  if (!files.cv || !files.diploma) {
    throw new Error('Le CV et le diplôme sont obligatoires.');
  }

  const formData = new FormData();
  formData.append('cv', files.cv);
  if (files.motivation_letter) formData.append('motivation_letter', files.motivation_letter);
  formData.append('diploma', files.diploma);
  if (files.license_doc) formData.append('license_doc', files.license_doc);

  await apiClient.post(`/auth/register/upload-documents/${doctorId}`, formData, {
    timeout: 60000,
  });
}

export async function requestPasswordReset(email: string): Promise<void> {
  await apiClient.post('/auth/forgot-password', { email }, { timeout: 30000 });
}

export async function resetPasswordWithToken(
  token: string,
  newPassword: string,
  confirmPassword: string
): Promise<void> {
  await apiClient.post('/auth/reset-password', {
    token,
    new_password: newPassword,
    confirm_password: confirmPassword,
  });
}

export function getApiErrorMessage(err: unknown, fallback: string): string {
  if (!err || typeof err !== 'object') return fallback;
  const response = 'response' in err ? (err as { response?: { data?: { detail?: unknown }; status?: number } }).response : undefined;
  const detail = response?.data?.detail;
  if (typeof detail === 'string' && detail.trim()) return detail;
  // Erreur structurée {message, …} (ex. spécialiste indisponible).
  if (detail && typeof detail === 'object' && !Array.isArray(detail)) {
    const message = (detail as { message?: unknown }).message;
    if (typeof message === 'string' && message.trim()) return message;
  }
  if (Array.isArray(detail)) {
    const parts = detail.map((item) => {
      if (typeof item === 'string') return item;
      const loc = Array.isArray((item as { loc?: unknown[] }).loc)
        ? (item as { loc: unknown[] }).loc.filter((p) => p !== 'body').join('.')
        : '';
      const msg = (item as { msg?: string }).msg || '';
      return loc ? `${loc}: ${msg}` : msg;
    }).filter(Boolean);
    if (parts.length) return parts.join(' · ');
  }
  if (!response && isAxiosError(err)) {
    if ((err as { code?: string }).code === 'ECONNABORTED') {
      return 'Le serveur met trop de temps à répondre. Réessayez dans un instant.';
    }
    return `Le serveur est injoignable (${APP_CONFIG.API_BASE_URL}). Vérifiez que l’API est lancée et accessible depuis cet appareil.`;
  }
  return fallback;
}

/** Vrai uniquement pour une erreur HTTP/réseau Axios — pas pour un bug JavaScript. */
function isAxiosError(err: object): boolean {
  return (err as { isAxiosError?: boolean }).isAxiosError === true;
}
