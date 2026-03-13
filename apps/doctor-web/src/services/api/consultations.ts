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
  type: 'consultation' | 'followup' | 'emergency' | 'teleconsultation';
  location?: string;
  notes?: string;
  status: string;
}

export interface CreateAppointmentPayload {
  title: string;
  patient_name?: string;
  patient_id?: string;
  date: string;
  start_time: string;
  end_time: string;
  type: 'consultation' | 'followup' | 'emergency' | 'teleconsultation';
  location?: string;
  notes?: string;
}

export interface UpdateAppointmentPayload {
  title?: string;
  patient_name?: string;
  date?: string;
  start_time?: string;
  end_time?: string;
  type?: 'consultation' | 'followup' | 'emergency' | 'teleconsultation';
  location?: string;
  notes?: string;
  status?: string;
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
