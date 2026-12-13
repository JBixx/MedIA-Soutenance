import apiClient from '@/services/api/client';
import { isAxiosError } from 'axios';

export interface AdminPlatformStats {
  total_doctors: number;
  pending_doctors: number;
  validated_doctors: number;
  rejected_doctors: number;
  total_patients: number;
  total_consultations: number;
  new_doctors_this_month: number;
}

export interface AdminTeleconsultationItem {
  id: string;
  doctor_name: string;
  patient_name: string;
  date: string;
  status: string;
  type: string;
  duration?: number;
  video_room_id?: string;
}

export interface AdminTeleconsultationOverview {
  total_consultations: number;
  teleconsultations_total: number;
  teleconsultations_today: number;
  in_progress_count: number;
  completed_count: number;
  cancelled_count: number;
  avg_duration_minutes: number;
  upcoming: AdminTeleconsultationItem[];
}

export interface AdminDoctorCandidate {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  phone?: string;
  city?: string;
  specialty?: string;
  hospital?: string;
  status: 'pending' | 'validated' | 'rejected';
  has_cv: boolean;
  has_diploma: boolean;
  has_license_doc: boolean;
  cv_url?: string;
  motivation_letter_url?: string;
  diploma_url?: string;
  license_doc_url?: string;
  is_active: boolean;
  created_at: string;
  contract_status?: 'none' | 'submitted' | 'approved' | 'rejected';
  contract_submitted_at?: string | null;
  contract_reviewed_at?: string | null;
  contract_note?: string | null;
  /** Renseignés juste après une validation : résultat de l'e-mail d'identifiants. */
  approval_email_sent?: boolean | null;
  temporary_password?: string | null;
}

export interface AdminProfile {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  is_active: boolean;
}

export interface AdminProfileUpdatePayload {
  first_name?: string;
  last_name?: string;
  email?: string;
  current_password?: string;
  new_password?: string;
}

export async function fetchAdminStats(): Promise<AdminPlatformStats> {
  const { data } = await apiClient.get<AdminPlatformStats>('/admin/dashboard/stats');
  return data;
}

export async function fetchAdminTeleconsultationOverview(): Promise<AdminTeleconsultationOverview> {
  const { data } = await apiClient.get<AdminTeleconsultationOverview>('/admin/teleconsultation/overview');
  return data;
}

export async function fetchDoctorsForReview(status?: string): Promise<AdminDoctorCandidate[]> {
  const { data } = await apiClient.get<AdminDoctorCandidate[]>('/admin/doctors', {
    params: status ? { status } : undefined,
  });
  return data;
}

export async function fetchDoctorById(doctorId: string): Promise<AdminDoctorCandidate> {
  const { data } = await apiClient.get<AdminDoctorCandidate>(`/admin/doctors/${doctorId}`);
  return data;
}

export interface DoctorAccountsFilters {
  status?: 'pending' | 'validated' | 'rejected';
  is_active?: boolean;
  specialty?: string;
  search?: string;
}

export interface AdminDoctorUpdatePayload {
  first_name?: string;
  last_name?: string;
  email?: string;
  phone?: string;
  city?: string;
  specialty?: string;
  hospital?: string;
  status?: 'pending' | 'validated' | 'rejected';
  is_active?: boolean;
}

export async function fetchDoctorAccounts(
  filters?: DoctorAccountsFilters
): Promise<AdminDoctorCandidate[]> {
  try {
    const { data } = await apiClient.get<AdminDoctorCandidate[]>('/admin/doctors/accounts', {
      params: filters,
    });
    return data;
  } catch (err) {
    // Backward compatibility if backend is not restarted yet and new endpoint is unavailable.
    if (!isAxiosError(err) || err.response?.status !== 404) {
      throw err;
    }
    const { data } = await apiClient.get<AdminDoctorCandidate[]>('/admin/doctors');
    return data.filter((doctor) => {
      if (filters?.status && doctor.status !== filters.status) return false;
      if (typeof filters?.is_active === 'boolean' && doctor.is_active !== filters.is_active) return false;
      if (filters?.specialty && !(doctor.specialty ?? '').toLowerCase().includes(filters.specialty.toLowerCase())) return false;
      if (filters?.search) {
        const haystack = `${doctor.first_name} ${doctor.last_name} ${doctor.email} ${doctor.specialty ?? ''}`.toLowerCase();
        if (!haystack.includes(filters.search.toLowerCase())) return false;
      }
      return true;
    });
  }
}

export async function updateDoctorReviewStatus(
  doctorId: string,
  status: 'pending' | 'validated' | 'rejected'
): Promise<AdminDoctorCandidate> {
  const { data } = await apiClient.patch<AdminDoctorCandidate>(`/admin/doctors/${doctorId}/status`, {
    status,
  });
  return data;
}

export async function updateDoctorAccount(
  doctorId: string,
  payload: AdminDoctorUpdatePayload
): Promise<AdminDoctorCandidate> {
  const { data } = await apiClient.patch<AdminDoctorCandidate>(`/admin/doctors/${doctorId}`, payload);
  return data;
}

export async function deleteDoctorAccount(doctorId: string): Promise<void> {
  await apiClient.delete(`/admin/doctors/${doctorId}`);
}

export async function fetchAdminProfile(): Promise<AdminProfile> {
  const { data } = await apiClient.get<AdminProfile>('/admin/profile');
  return data;
}

export async function updateAdminProfile(
  payload: AdminProfileUpdatePayload
): Promise<AdminProfile> {
  const { data } = await apiClient.put<AdminProfile>('/admin/profile', payload);
  return data;
}
