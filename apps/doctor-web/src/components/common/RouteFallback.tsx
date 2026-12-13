import { HeartPulse } from 'lucide-react';
import { cn } from '@/lib/utils';

/** Mini loader pour les transitions de routes — pas un splash plein écran. */
export function RouteFallback({ className }: { className?: string }) {
  return (
    <div className={cn('flex min-h-[40vh] items-center justify-center', className)}>
      <div className="flex items-center gap-3 text-[var(--text-secondary)]">
        <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[var(--primary-light)]">
          <HeartPulse className="h-4 w-4 animate-pulse text-[var(--primary)]" />
        </span>
        <span className="text-sm">Chargement…</span>
      </div>
    </div>
  );
}
