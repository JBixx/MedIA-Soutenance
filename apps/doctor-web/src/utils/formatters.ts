import { format, formatDistanceToNow, parseISO } from 'date-fns';
import { fr } from 'date-fns/locale';

export function formatDate(date: string): string {
  return format(parseISO(date), 'dd MMM yyyy', { locale: fr });
}

export function formatDateTime(date: string): string {
  return format(parseISO(date), 'dd MMM yyyy à HH:mm', { locale: fr });
}

export function formatTime(date: string): string {
  return format(parseISO(date), 'HH:mm', { locale: fr });
}

export function formatRelative(date: string): string {
  return formatDistanceToNow(parseISO(date), { addSuffix: true, locale: fr });
}

export function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m} min`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}min`;
}

export function formatPercentChange(value: number): string {
  const sign = value >= 0 ? '+' : '';
  return `${sign}${value}%`;
}
