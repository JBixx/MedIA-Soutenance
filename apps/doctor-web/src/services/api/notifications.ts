import apiClient from '@/services/api/client';

export type NotificationType =
  | 'request_new'
  | 'request_accepted'
  | 'request_refused'
  | 'request_rescheduled'
  | 'message'
  | string;

export interface ApiNotification {
  id: string;
  type: NotificationType;
  title: string;
  body?: string | null;
  link?: string | null;
  appointment_id?: string | null;
  is_read: boolean;
  created_at: string;
}

export interface NotificationListResponse {
  items: ApiNotification[];
  unread_count: number;
}

export async function fetchNotifications(limit = 30): Promise<NotificationListResponse> {
  const { data } = await apiClient.get<NotificationListResponse>('/notifications', { params: { limit } });
  return data;
}

export async function markNotificationRead(id: string): Promise<ApiNotification> {
  const { data } = await apiClient.patch<ApiNotification>(`/notifications/${id}/read`);
  return data;
}

export async function markAllNotificationsRead(): Promise<void> {
  await apiClient.post('/notifications/read-all');
}
