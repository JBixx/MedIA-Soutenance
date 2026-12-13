import { HeartPulse } from 'lucide-react';
import { cn } from '@/lib/utils';

interface MedicalLoadingScreenProps {
  className?: string;
  message?: string;
}

/** Splash médical — uniquement pour une connexion bloquante (ex. entrée en visio). */
export function MedicalLoadingScreen({ className, message }: MedicalLoadingScreenProps) {
  return (
    <div className={cn('flex min-h-[240px] w-full items-center justify-center bg-[var(--bg-main)]', className)}>
      <div className="preclinic-card flex w-full max-w-sm flex-col items-center px-6 py-8 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--primary-light)]">
          <HeartPulse className="h-7 w-7 animate-pulse text-[var(--primary)]" />
        </div>
        <p className="mt-4 text-base font-semibold text-[var(--text-primary)]">MedIA Care</p>
        <svg viewBox="0 0 280 48" className="mt-4 h-10 w-full text-[var(--primary)]" fill="none" aria-hidden>
          <path
            className="medical-ecg"
            d="M0 24 H36 L46 24 L54 8 L64 40 L74 24 H120 L130 24 L140 6 L150 42 L160 24 H220 L232 24 L242 12 L252 34 L262 24 H280"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <p className="mt-3 text-sm text-[var(--text-secondary)]">
          {message || 'Connexion à la téléconsultation…'}
        </p>
      </div>
    </div>
  );
}

export default MedicalLoadingScreen;
