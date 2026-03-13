import apiClient from '@/services/api/client';

export interface EmergencyAlertApiItem {
  id: string;
  patient_name: string;
  patient_phone?: string;
  description: string;
  severity: 'critical' | 'urgent' | 'moderate' | 'medium';
  latitude?: number;
  longitude?: number;
  address?: string;
  status: 'pending' | 'assigned' | 'in_progress' | 'resolved';
  assigned_doctor_id?: string;
  created_at: string;
}

export async function fetchEmergencyAlerts(status?: string): Promise<EmergencyAlertApiItem[]> {
  const { data } = await apiClient.get<EmergencyAlertApiItem[]>('/emergency/alerts', {
    params: status ? { status } : undefined,
  });
  return data;
}

export async function assignEmergencyAlert(alertId: string): Promise<void> {
  await apiClient.put(`/emergency/alerts/${alertId}/assign`);
}

export async function resolveEmergencyAlert(alertId: string): Promise<void> {
  await apiClient.put(`/emergency/alerts/${alertId}/resolve`);
}
