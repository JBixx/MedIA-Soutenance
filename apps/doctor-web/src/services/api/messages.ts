import apiClient from '@/services/api/client';

export interface MessageContact {
  id: string;
  name: string;
  role: 'hospital' | 'specialist' | string;
  subtitle?: string | null;
  avatar?: string | null;
}

export interface MessageAttachment {
  name: string;
  mime?: string | null;
  size?: number | null;
}

export interface ChatMessage {
  id: string;
  conversation_id: string;
  sender_id: string;
  body?: string | null;
  attachment?: MessageAttachment | null;
  prescription_id?: string | null;
  created_at: string;
  read_at?: string | null;
}

export interface Conversation {
  id: string;
  contact: MessageContact;
  last_message?: {
    body?: string | null;
    has_attachment: boolean;
    sender_id: string;
    created_at: string;
  } | null;
  unread_count: number;
  last_message_at?: string | null;
}

export async function fetchMessageContacts(): Promise<MessageContact[]> {
  const { data } = await apiClient.get<MessageContact[]>('/messages/contacts');
  return data;
}

export async function fetchConversations(): Promise<Conversation[]> {
  const { data } = await apiClient.get<Conversation[]>('/messages/conversations');
  return data;
}

export async function openConversation(contactId: string): Promise<Conversation> {
  const { data } = await apiClient.post<Conversation>('/messages/conversations', { contact_id: contactId });
  return data;
}

export async function fetchConversationMessages(conversationId: string, after?: string): Promise<ChatMessage[]> {
  const { data } = await apiClient.get<ChatMessage[]>(`/messages/conversations/${conversationId}/messages`, {
    params: after ? { after } : undefined,
  });
  return data;
}

export async function sendTextMessage(conversationId: string, body: string): Promise<ChatMessage> {
  const { data } = await apiClient.post<ChatMessage>(`/messages/conversations/${conversationId}/messages`, { body });
  return data;
}

export async function sendAttachmentMessage(
  conversationId: string,
  file: File,
  body?: string
): Promise<ChatMessage> {
  const form = new FormData();
  form.append('file', file);
  if (body) form.append('body', body);
  const { data } = await apiClient.post<ChatMessage>(`/messages/conversations/${conversationId}/attachments`, form, {
    timeout: 60000,
  });
  return data;
}

/** Les pièces jointes sont protégées : on les télécharge avec le jeton, puis on crée une URL locale. */
export async function fetchAttachmentBlob(messageId: string): Promise<Blob> {
  const { data } = await apiClient.get<Blob>(`/messages/attachments/${messageId}`, {
    responseType: 'blob',
    timeout: 60000,
  });
  return data;
}

export async function markConversationRead(conversationId: string): Promise<number> {
  const { data } = await apiClient.post<{ unread_count: number }>(`/messages/conversations/${conversationId}/read`);
  return data.unread_count;
}

export async function fetchUnreadMessagesCount(): Promise<number> {
  const { data } = await apiClient.get<{ unread_count: number }>('/messages/unread-count');
  return data.unread_count;
}
