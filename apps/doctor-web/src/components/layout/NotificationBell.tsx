import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { formatDistanceToNow } from 'date-fns';
import { fr } from 'date-fns/locale';
import { Bell, BellRing, CalendarClock, CheckCheck, CheckCircle2, ClipboardList, FileText, Wallet, XCircle } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import { useNotificationStore } from '@/store/notificationStore';
import type { ApiNotification } from '@/services/api/notifications';

const TYPE_ICON: Record<string, { icon: LucideIcon; tone: string }> = {
  request_new: { icon: ClipboardList, tone: 'bg-[#FFF6DC] text-[#B45309]' },
  request_accepted: { icon: CheckCircle2, tone: 'bg-[var(--primary-light)] text-[var(--primary)]' },
  request_refused: { icon: XCircle, tone: 'bg-[#FFEAF0] text-[#E05573]' },
  request_rescheduled: { icon: CalendarClock, tone: 'bg-[#EEF2FF] text-[#4F46E5]' },
  prescription: { icon: FileText, tone: 'bg-[var(--primary-light)] text-[var(--primary)]' },
  payment_received: { icon: Wallet, tone: 'bg-[var(--primary-light)] text-[var(--primary)]' },
  payment_reminder: { icon: Wallet, tone: 'bg-[#FFF6DC] text-[#B45309]' },
};

function timeAgo(value: string) {
  try {
    return formatDistanceToNow(new Date(value), { addSuffix: true, locale: fr });
  } catch {
    return '';
  }
}

export function NotificationBell() {
  const navigate = useNavigate();
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useNotificationStore();
  const [permission, setPermission] = useState<NotificationPermission | 'unsupported'>(() =>
    typeof window !== 'undefined' && 'Notification' in window ? window.Notification.permission : 'unsupported'
  );

  const openNotification = (notification: ApiNotification) => {
    void markAsRead(notification.id);
    if (notification.link?.startsWith('/')) navigate(notification.link);
  };

  const enableBrowserAlerts = async () => {
    if (permission === 'unsupported') return;
    try {
      setPermission(await window.Notification.requestPermission());
    } catch {
      /* refus ou navigateur non compatible */
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="relative flex h-10 w-10 items-center justify-center rounded-full text-[var(--text-secondary)] transition-colors hover:bg-[var(--primary-light)] hover:text-[var(--primary)]"
          aria-label={unreadCount > 0 ? `Notifications (${unreadCount} non lues)` : 'Notifications'}
        >
          <Bell className="h-5 w-5" />
          {unreadCount > 0 && (
            <span className="badge-notification absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#ff5f7a] px-1 text-[10px] font-medium text-white">
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          )}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-[min(92vw,380px)] p-0">
        <div className="flex items-center justify-between border-b border-[var(--border)] px-4 py-3">
          <div>
            <p className="text-sm font-semibold text-[var(--text-primary)]">Notifications</p>
            <p className="text-[11px] text-[var(--text-secondary)]">
              {unreadCount > 0 ? `${unreadCount} non lue(s)` : 'Tout est à jour'}
            </p>
          </div>
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={() => void markAllAsRead()}
              className="inline-flex items-center gap-1 text-xs font-medium text-[var(--primary)] hover:underline"
            >
              <CheckCheck className="h-3.5 w-3.5" />
              Tout marquer lu
            </button>
          )}
        </div>

        <ul className="max-h-[360px] overflow-y-auto">
          {notifications.length === 0 && (
            <li className="px-4 py-8 text-center text-sm text-[var(--text-secondary)]">Aucune notification.</li>
          )}
          {notifications.map((n) => {
            const meta = TYPE_ICON[n.type] ?? { icon: Bell, tone: 'bg-[var(--surface-muted)] text-[var(--text-secondary)]' };
            const Icon = meta.icon;
            return (
              <li key={n.id}>
                <button
                  type="button"
                  onClick={() => openNotification(n)}
                  className={cn(
                    'flex w-full items-start gap-3 border-b border-[var(--border)] px-4 py-3 text-left transition-colors hover:bg-[var(--primary-light)]/60',
                    !n.is_read && 'bg-[var(--primary-light)]/40'
                  )}
                >
                  <span className={cn('mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full', meta.tone)}>
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[13px] font-semibold leading-5 text-[var(--text-primary)]">{n.title}</span>
                    {n.body && (
                      <span className="mt-0.5 block line-clamp-2 text-xs text-[var(--text-secondary)]">{n.body}</span>
                    )}
                    <span className="mt-1 block text-[11px] text-[var(--text-muted)]">{timeAgo(n.created_at)}</span>
                  </span>
                  {!n.is_read && <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-[#ff5f7a]" aria-label="Non lue" />}
                </button>
              </li>
            );
          })}
        </ul>

        {permission === 'default' && (
          <button
            type="button"
            onClick={() => void enableBrowserAlerts()}
            className="flex w-full items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium text-[var(--primary)] hover:bg-[var(--primary-light)]"
          >
            <BellRing className="h-3.5 w-3.5" />
            Recevoir aussi les alertes du navigateur
          </button>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
