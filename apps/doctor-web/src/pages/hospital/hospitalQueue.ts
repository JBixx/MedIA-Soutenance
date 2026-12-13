import type { HospitalAppointment } from '@/services/api/hospital';
import { extractRoomId } from '@/services/api/teleconsultation';
import { isSameDay, parseISO } from 'date-fns';

/** Ordre d'affichage : la plus urgente d'abord. */
export const PRIORITY_ORDER = ['critical', 'high', 'medium', 'low'];

export const PRIORITY_LABEL: Record<string, string> = {
  low: 'Faible',
  medium: 'Modérée',
  high: 'Élevée',
  critical: 'Critique',
};

export const SPECIALTIES = [
  'Cardiologie',
  'Pédiatrie',
  'Dermatologie',
  'Neurologie',
  'Orthopédie',
  'Gynécologie',
  'Pneumologie',
  'Gastro-entérologie',
  'Endocrinologie',
  'Ophtalmologie',
  'ORL',
  'Psychiatrie',
  'Médecine interne',
  'Infectiologie',
  'Néphrologie',
  'Urologie',
  'Rhumatologie',
];

export const EXAM_TYPES = ['Biologie', 'Imagerie', 'ECG', 'Compte-rendu', 'Autre'];

export const PRIORITY_TONE: Record<string, string> = {
  low: 'bg-[var(--surface-muted)] text-[var(--text-secondary)]',
  medium: 'bg-[#FFF6DC] text-[#B45309]',
  high: 'bg-[#FFE8D6] text-[#C2410C]',
  critical: 'bg-[#FFEAF0] text-[#E05573]',
};

export function asChipList(value?: string[] | string | null): string[] {
  if (!value) return [];
  if (Array.isArray(value)) return value.filter(Boolean);
  return value.split(/[;,]/).map((part) => part.trim()).filter(Boolean);
}

export type QueueState = 'waiting' | 'ready' | 'done' | 'cancelled';

export function queueState(req: HospitalAppointment): QueueState {
  if (req.status === 'cancelled') return 'cancelled';
  if (req.status === 'completed') return 'done';
  if (extractRoomId(req.location) || req.status === 'confirmed' || req.status === 'in_progress') {
    return 'ready';
  }
  return 'waiting';
}

export function isAppointmentToday(req: HospitalAppointment): boolean {
  try {
    return isSameDay(parseISO(req.date), new Date());
  } catch {
    return false;
  }
}

export function sortHospitalQueue(items: HospitalAppointment[]): HospitalAppointment[] {
  return [...items].sort((a, b) => {
    const todayDelta = Number(isAppointmentToday(b)) - Number(isAppointmentToday(a));
    if (todayDelta) return todayDelta;
    const stateRank = { ready: 0, waiting: 1, done: 2, cancelled: 3 };
    const stateDelta = stateRank[queueState(a)] - stateRank[queueState(b)];
    if (stateDelta) return stateDelta;
    const priorityDelta = priorityRank(a.priority) - priorityRank(b.priority);
    if (priorityDelta) return priorityDelta;
    return `${a.date}${a.start_time}`.localeCompare(`${b.date}${b.start_time}`);
  });
}

function priorityRank(priority: string): number {
  const index = PRIORITY_ORDER.indexOf(priority);
  return index === -1 ? PRIORITY_ORDER.length : index;
}

export const QUEUE_LABEL: Record<QueueState, string> = {
  waiting: 'En attente',
  ready: 'Salle prête',
  done: 'Terminée',
  cancelled: 'Annulée',
};
