import apiClient from './client';
import { API_BASE_URL } from '../../utils/constants';

export interface MobileDoctor {
  id: string;
  first_name: string;
  last_name: string;
  specialty?: string | null;
  rating: number;
  review_count: number;
  experience_years?: number | null;
  avatar?: string | null;
  bio?: string | null;
  consultation_fee?: number | null;
  hospital?: string | null;
}

export interface MobileDoctorsResponse {
  doctors: MobileDoctor[];
  total: number;
  page: number;
  per_page: number;
}

export interface CreateMobileAppointmentPayload {
  doctor_id: string;
  date: string;
  start_time: string;
  end_time: string;
  type: string;
  notes?: string;
}

export interface MobileAppointment {
  id: string;
  doctor_id: string;
  doctor_first_name: string;
  doctor_last_name: string;
  doctor_specialty?: string | null;
  doctor_avatar?: string | null;
  doctor_hospital?: string | null;
  date: string;
  start_time: string;
  end_time: string;
  type: string;
  location?: string | null;
  status: string;
  notes?: string | null;
  created_at: string;
}

export interface TeleconsultationRoomResponse {
  room_id: string;
  patient_join_url: string;
  websocket_url: string;
}

export async function fetchMobileDoctors(params?: {
  page?: number;
  per_page?: number;
  specialty?: string;
  city?: string;
  search?: string;
}): Promise<MobileDoctorsResponse> {
  const { data } = await apiClient.get<MobileDoctorsResponse>('/mobile/doctors', { params });
  return data;
}

export async function createMobileAppointment(
  payload: CreateMobileAppointmentPayload
): Promise<MobileAppointment> {
  const { data } = await apiClient.post<MobileAppointment>('/mobile/appointments', payload);
  return data;
}

export async function fetchMobileAppointments(status?: string): Promise<MobileAppointment[]> {
  const { data } = await apiClient.get<MobileAppointment[]>('/mobile/appointments', {
    params: { status },
  });
  return data;
}

export async function fetchMobileAppointmentById(appointmentId: string): Promise<MobileAppointment> {
  const { data } = await apiClient.get<MobileAppointment>(`/mobile/appointments/${appointmentId}`);
  return data;
}

export async function createTeleconsultationRoom(): Promise<TeleconsultationRoomResponse> {
  const { data } = await apiClient.post<TeleconsultationRoomResponse>('/teleconsultation/rooms');
  return data;
}

export function getTeleconsultationWsBaseUrl(): string {
  const apiBase = API_BASE_URL.replace(/\/api\/v1\/?$/, '');
  if (apiBase.startsWith('https://')) return apiBase.replace('https://', 'wss://');
  return apiBase.replace('http://', 'ws://');
}
