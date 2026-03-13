import apiClient from '@/services/api/client';
import { APP_CONFIG } from '@/constants/config';

export interface TeleconsultationRoomResponse {
  room_id: string;
  patient_join_url: string;
  websocket_url: string;
}

export async function createTeleconsultationRoom(): Promise<TeleconsultationRoomResponse> {
  const { data } = await apiClient.post<TeleconsultationRoomResponse>('/teleconsultation/rooms');
  return data;
}

export function getTeleconsultationWsBaseUrl(): string {
  const apiBase = APP_CONFIG.API_BASE_URL.replace(/\/api\/v1\/?$/, '');
  if (apiBase.startsWith('https://')) return apiBase.replace('https://', 'wss://');
  return apiBase.replace('http://', 'ws://');
}
