import apiClient from '@/services/api/client';

interface TokenResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
}

interface DoctorMeResponse {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone?: string;
  specialty?: string;
  avatar?: string;
  status: string;
  must_change_password?: boolean;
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

export async function changeDoctorPassword(
  currentPassword: string,
  newPassword: string
): Promise<void> {
  await apiClient.post('/auth/change-password', {
    current_password: currentPassword,
    new_password: newPassword,
  });
}

export async function registerDoctor(payload: DoctorRegisterPayload): Promise<{ id: string }> {
  const { data } = await apiClient.post<{ id: string }>('/auth/register', payload);
  return data;
}

export async function uploadDoctorDocuments(
  doctorId: string,
  files: RegisterFilesPayload
): Promise<void> {
  const formData = new FormData();
  if (files.cv) formData.append('cv', files.cv);
  if (files.motivation_letter) formData.append('motivation_letter', files.motivation_letter);
  if (files.diploma) formData.append('diploma', files.diploma);
  if (files.license_doc) formData.append('license_doc', files.license_doc);

  await apiClient.post(`/auth/register/upload-documents/${doctorId}`, formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
}
