import apiClient from '@/services/api/client';

export interface DoctorProfile {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  phone?: string | null;
  gender?: string | null;
  city?: string | null;
  address?: string | null;
  specialty?: string | null;
  license_number?: string | null;
  experience_years?: number | null;
  hospital?: string | null;
  bio?: string | null;
  consultation_fee?: number | null;
  languages?: string | null;
  available_days?: string | null;
  start_time?: string | null;
  end_time?: string | null;
  accepts_emergency?: boolean;
  consultation_types?: string | null;
  avatar?: string | null;
  account_role?: string;
}

/** Champs modifiables par le titulaire (identité, spécialité et n° d'ordre sont gérés par l'administration). */
export interface DoctorProfileUpdate {
  phone?: string;
  gender?: string;
  city?: string;
  address?: string;
  bio?: string;
  languages?: string;
  experience_years?: number;
  consultation_fee?: number;
  consultation_types?: string;
  accepts_emergency?: boolean;
  available_days?: string;
  start_time?: string;
  end_time?: string;
  hospital?: string;
}

export interface NotificationPreferences {
  requests: boolean;
  payments: boolean;
  messages: boolean;
}

export async function fetchDoctorProfile(): Promise<DoctorProfile> {
  const { data } = await apiClient.get<DoctorProfile>('/doctors/me');
  return data;
}

export async function updateDoctorProfile(payload: DoctorProfileUpdate): Promise<DoctorProfile> {
  const { data } = await apiClient.put<DoctorProfile>('/doctors/me', payload);
  return data;
}

export async function uploadDoctorAvatar(file: File): Promise<DoctorProfile> {
  const form = new FormData();
  form.append('file', file);
  const { data } = await apiClient.post<DoctorProfile>('/doctors/me/avatar', form, { timeout: 30000 });
  return data;
}

export async function fetchNotificationPreferences(): Promise<NotificationPreferences> {
  const { data } = await apiClient.get<NotificationPreferences>('/doctors/me/preferences');
  return data;
}

export async function updateNotificationPreferences(prefs: NotificationPreferences): Promise<NotificationPreferences> {
  const { data } = await apiClient.put<NotificationPreferences>('/doctors/me/preferences', prefs);
  return data;
}
