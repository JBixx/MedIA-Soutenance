import type { ReactNode } from 'react';
import { differenceInYears, format, parseISO } from 'date-fns';
import { fr } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import type { HospitalPatient } from '@/services/api/hospital';
import { asChipList } from './hospitalQueue';

export function Field({
  label,
  children,
  hint,
  className,
}: {
  label: string;
  children: ReactNode;
  hint?: string;
  className?: string;
}) {
  return (
    <label className={cn('block space-y-1.5', className)}>
      <span className="text-xs font-semibold uppercase tracking-[0.06em] text-[var(--text-muted)]">{label}</span>
      {children}
      {hint && <span className="block text-[11px] text-[var(--text-secondary)]">{hint}</span>}
    </label>
  );
}

export function initials(patient: Pick<HospitalPatient, 'first_name' | 'last_name'>) {
  return `${patient.first_name?.[0] || ''}${patient.last_name?.[0] || ''}`.toUpperCase();
}

export function formatDob(value?: string | null) {
  if (!value) return 'Date de naissance non renseignée';
  try {
    return format(parseISO(value), 'dd MMMM yyyy', { locale: fr });
  } catch {
    return value;
  }
}

export function patientAge(value?: string | null) {
  if (!value) return null;
  try {
    return differenceInYears(new Date(), parseISO(value));
  } catch {
    return null;
  }
}

export function joinMedical(value?: string[] | string | null) {
  return asChipList(value).join(', ');
}

export function toDateInput(value?: string | null) {
  if (!value) return '';
  return value.slice(0, 10);
}

export const selectClass =
  'h-10 w-full rounded-md border border-[var(--border)] bg-[var(--bg-card)] px-3 text-sm text-[var(--text-primary)] outline-none focus-visible:ring-2 focus-visible:ring-primary-500';

export const textareaClass =
  'min-h-[92px] w-full rounded-xl border border-[var(--border)] bg-[var(--bg-card)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none focus-visible:ring-2 focus-visible:ring-primary-500';
