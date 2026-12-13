import apiClient from '@/services/api/client';

export interface ContactRequestPayload {
  first_name: string;
  last_name?: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
}

export async function submitContactRequest(payload: ContactRequestPayload): Promise<void> {
  await apiClient.post('/contact', payload);
}
