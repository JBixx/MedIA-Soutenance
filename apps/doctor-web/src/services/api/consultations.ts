import apiClient from '@/services/api/client';

export interface ApiAppointment {
  id: string;
  doctor_id: string;
  patient_id?: string;
  title: string;
  patient_name?: string;
  date: string;
  start_time: string;
  end_time: string;
  type: 'consultation' | 'followup' | 'emergency' | 'teleconsultation' | 'availability' | string;
  location?: string;
  notes?: string;
  status: string;
  priority?: string;
  requesting_facility?: string | null;
}

export interface CreateAppointmentPayload {
  title: string;
  patient_name?: string;
  patient_id?: string;
  date: string;
  start_time: string;
  end_time: string;
  type: 'consultation' | 'followup' | 'emergency' | 'teleconsultation' | 'availability' | string;
  location?: string;
  notes?: string;
  priority?: string;
}

export interface UpdateAppointmentPayload {
  title?: string;
  patient_name?: string;
  date?: string;
  start_time?: string;
  end_time?: string;
  type?: 'consultation' | 'followup' | 'emergency' | 'teleconsultation' | 'availability' | string;
  location?: string;
  notes?: string;
  status?: string;
  priority?: string;
}

export async function fetchAppointments(date_from?: string, date_to?: string): Promise<ApiAppointment[]> {
  const { data } = await apiClient.get<ApiAppointment[]>('/appointments', {
    params: { date_from, date_to },
  });
  return data;
}

export async function createAppointment(payload: CreateAppointmentPayload): Promise<ApiAppointment> {
  const { data } = await apiClient.post<ApiAppointment>('/appointments', payload);
  return data;
}

export async function updateAppointment(appointmentId: string, payload: UpdateAppointmentPayload): Promise<ApiAppointment> {
  const { data } = await apiClient.put<ApiAppointment>(`/appointments/${appointmentId}`, payload);
  return data;
}

export async function deleteAppointment(appointmentId: string): Promise<void> {
  await apiClient.delete(`/appointments/${appointmentId}`);
}

export interface ApiConsultation {
  id: string;
  doctor_id: string;
  patient_id: string;
  date: string;
  duration?: number | null;
  type: string;
  status: string;
  notes?: string | null;
  diagnosis?: string | null;
  ai_summary?: string | null;
}

export interface ConsultationListResponse {
  consultations: ApiConsultation[];
  total: number;
  page: number;
  per_page: number;
}

export async function fetchConsultations(params?: {
  page?: number;
  per_page?: number;
  status?: string;
  type?: string;
  search?: string;
  date_from?: string;
  date_to?: string;
}): Promise<ConsultationListResponse> {
  const { data } = await apiClient.get<ConsultationListResponse>('/consultations', { params });
  return data;
}
