import apiClient from '@/services/api/client';
import { APP_CONFIG } from '@/constants/config';

export interface TeleconsultationRoomResponse {
  room_id: string;
  appointment_id?: string | null;
  patient_join_url: string;
  hospital_join_url: string;
  websocket_url: string;
}

export async function createTeleconsultationRoom(
  appointmentId?: string
): Promise<TeleconsultationRoomResponse> {
  const { data } = await apiClient.post<TeleconsultationRoomResponse>(
    '/teleconsultation/rooms',
    appointmentId ? { appointment_id: appointmentId } : {}
  );
  return data;
}

export async function getAppointmentTeleconsultationRoom(
  appointmentId: string
): Promise<TeleconsultationRoomResponse> {
  const { data } = await apiClient.get<TeleconsultationRoomResponse>(
    `/teleconsultation/rooms/${appointmentId}`
  );
  return data;
}

export interface IceConfig {
  ice_servers: RTCIceServer[];
  /** true : un relais TURN est configuré (la vidéo passe même entre réseaux différents). */
  relay: boolean;
}

export async function fetchIceConfig(): Promise<IceConfig | null> {
  try {
    const { data } = await apiClient.get<IceConfig>('/teleconsultation/ice-servers', { timeout: 6000 });
    return Array.isArray(data?.ice_servers) && data.ice_servers.length ? data : null;
  } catch {
    return null;
  }
}

export function getTeleconsultationWsBaseUrl(): string {
  const apiBase = APP_CONFIG.API_BASE_URL.replace(/\/$/, '');
  if (apiBase.startsWith('/')) {
    // API relative (proxy de même origine) : le WebSocket passe par le même hôte que la page.
    const wsProtocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    return `${wsProtocol}//${window.location.host}${apiBase}`;
  }
  if (apiBase.startsWith('https://')) return apiBase.replace('https://', 'wss://');
  return apiBase.replace('http://', 'ws://');
}

export function hospitalJoinUrl(roomId: string): string {
  return `${APP_CONFIG.HOSPITAL_APP_URL.replace(/\/$/, '')}/teleconsultation/join/${roomId}`;
}

export function publicJoinUrl(roomId: string): string {
  return `${window.location.origin}/teleconsultation/join/${roomId}`;
}

export function extractRoomId(location?: string | null): string | undefined {
  if (!location) return undefined;
  const trimmed = location.trim();
  if (!trimmed) return undefined;
  if (trimmed.startsWith('room-')) return trimmed;
  return trimmed.match(/room-[a-zA-Z0-9-]+/)?.[0];
}
