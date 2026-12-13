import { create } from 'zustand';
import {
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  type ApiNotification,
} from '@/services/api/notifications';
import { fetchUnreadMessagesCount } from '@/services/api/messages';

interface NotificationState {
  notifications: ApiNotification[];
  unreadCount: number;
  unreadMessages: number;
  loaded: boolean;
  /** Notifications apparues depuis le dernier rafraîchissement (pour les alertes). */
  refresh: () => Promise<ApiNotification[]>;
  refreshMessages: () => Promise<void>;
  setUnreadMessages: (count: number) => void;
  markAsRead: (id: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  reset: () => void;
}

export const useNotificationStore = create<NotificationState>((set, get) => ({
  notifications: [],
  unreadCount: 0,
  unreadMessages: 0,
  loaded: false,

  refresh: async () => {
    const { items, unread_count } = await fetchNotifications();
    const { notifications: previous, loaded } = get();
    const knownIds = new Set(previous.map((n) => n.id));
    // Au premier chargement, rien n'est « nouveau » : on n'alerte pas sur l'historique.
    const fresh = loaded ? items.filter((n) => !n.is_read && !knownIds.has(n.id)) : [];
    set({ notifications: items, unreadCount: unread_count, loaded: true });
    return fresh;
  },

  refreshMessages: async () => {
    const count = await fetchUnreadMessagesCount();
    set({ unreadMessages: count });
  },

  setUnreadMessages: (count) => set({ unreadMessages: count }),

  markAsRead: async (id) => {
    const target = get().notifications.find((n) => n.id === id);
    if (!target || target.is_read) return;
    // Mise à jour optimiste, annulée si l'API échoue.
    set((state) => ({
      notifications: state.notifications.map((n) => (n.id === id ? { ...n, is_read: true } : n)),
      unreadCount: Math.max(0, state.unreadCount - 1),
    }));
    try {
      await markNotificationRead(id);
    } catch {
      set((state) => ({
        notifications: state.notifications.map((n) => (n.id === id ? { ...n, is_read: false } : n)),
        unreadCount: state.unreadCount + 1,
      }));
    }
  },

  markAllAsRead: async () => {
    const snapshot = get();
    set((state) => ({
      notifications: state.notifications.map((n) => ({ ...n, is_read: true })),
      unreadCount: 0,
    }));
    try {
      await markAllNotificationsRead();
    } catch {
      set({ notifications: snapshot.notifications, unreadCount: snapshot.unreadCount });
    }
  },

  reset: () => set({ notifications: [], unreadCount: 0, unreadMessages: 0, loaded: false }),
}));
