import apiClient from '@/services/api/client';

export interface PrescriptionItem {
  medication: string;
  dosage?: string;
  posology?: string;
  duration?: string;
  instructions?: string;
}

export interface Prescription {
  id: string;
  reference: string;
  appointment_id: string;
  patient_name: string;
  patient_age?: number | null;
  patient_gender?: string | null;
  patient_weight?: string | null;
  items: PrescriptionItem[];
  recommendations?: string | null;
  is_long_term_condition: boolean;
  renewals: number;
  patient_email?: string | null;
  emailed_at?: string | null;
  created_at: string;
  prescriber: {
    name: string;
    specialty?: string | null;
    license_number?: string | null;
    phone?: string | null;
    email?: string | null;
    address?: string | null;
  };
  facility?: string | null;
  sent_to_hospital: boolean;
  email_sent?: boolean | null;
}

export interface CreatePrescriptionPayload {
  appointment_id: string;
  items: PrescriptionItem[];
  recommendations?: string;
  is_long_term_condition: boolean;
  renewals: number;
  patient_weight?: string;
  patient_email?: string;
  send_email: boolean;
}

export async function createPrescription(payload: CreatePrescriptionPayload): Promise<Prescription> {
  const { data } = await apiClient.post<Prescription>('/prescriptions', payload, { timeout: 45000 });
  return data;
}

export async function fetchPrescription(id: string): Promise<Prescription> {
  const { data } = await apiClient.get<Prescription>(`/prescriptions/${id}`);
  return data;
}

export async function fetchAppointmentPrescriptions(appointmentId: string): Promise<Prescription[]> {
  const { data } = await apiClient.get<Prescription[]>('/prescriptions', { params: { appointment_id: appointmentId } });
  return data;
}

export async function emailPrescription(id: string, email: string): Promise<Prescription> {
  const { data } = await apiClient.post<Prescription>(`/prescriptions/${id}/email`, { email }, { timeout: 45000 });
  return data;
}
