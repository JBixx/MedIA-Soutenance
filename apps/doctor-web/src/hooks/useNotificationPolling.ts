import { useEffect } from 'react';
import { useNotificationStore } from '@/store/notificationStore';
import { useAuthStore } from '@/store/authStore';
import { useToast } from '@/components/ui/toast';
import type { ApiNotification } from '@/services/api/notifications';

const POLL_INTERVAL_MS = 15000;

function showBrowserNotification(notification: ApiNotification) {
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (window.Notification.permission !== 'granted' || document.visibilityState === 'visible') return;
  try {
    new window.Notification(notification.title, {
      body: notification.body ?? undefined,
      tag: notification.id,
    });
  } catch {
    /* Certains navigateurs mobiles n'autorisent pas le constructeur. */
  }
}

/**
 * Rafraîchit périodiquement les notifications et le compteur de messages non lus
 * pour l'utilisateur connecté (spécialiste ou établissement).
 */
export function useNotificationPolling() {
  const user = useAuthStore((s) => s.user);
  const refresh = useNotificationStore((s) => s.refresh);
  const refreshMessages = useNotificationStore((s) => s.refreshMessages);
  const reset = useNotificationStore((s) => s.reset);
  const { info } = useToast();

  useEffect(() => {
    // L'administration n'a pas de notifications métier.
    if (!user || user.role === 'admin') {
      reset();
      return undefined;
    }

    let cancelled = false;
    const tick = async () => {
      try {
        const fresh = await refresh();
        if (cancelled) return;
        fresh.slice(0, 3).forEach((n) => {
          info(n.body ? `${n.title} — ${n.body}` : n.title, 8000);
          showBrowserNotification(n);
        });
      } catch {
        /* réseau momentanément indisponible : on réessaiera au prochain tick */
      }
      try {
        await refreshMessages();
      } catch {
        /* idem */
      }
    };

    void tick();
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') void tick();
    }, POLL_INTERVAL_MS);
    const onFocus = () => void tick();
    window.addEventListener('focus', onFocus);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
      window.removeEventListener('focus', onFocus);
    };
  }, [user, refresh, refreshMessages, reset, info]);
}
