import { cn } from '@/lib/utils';

type Severity = 'critical' | 'urgent' | 'moderate';

interface SeverityBadgeProps {
  severity: Severity;
  className?: string;
}

const severityConfig: Record<
  Severity,
  { label: string; className: string }
> = {
  critical: {
    label: 'CRITIQUE',
    className: 'bg-danger-500 text-white animate-pulse',
  },
  urgent: {
    label: 'URGENT',
    className: 'bg-orange-500 text-white',
  },
  moderate: {
    label: 'MODÉRÉ',
    className: 'bg-warning-400 text-gray-900',
  },
};

export function SeverityBadge({ severity, className }: SeverityBadgeProps) {
  const config = severityConfig[severity];
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold uppercase',
        config.className,
        className
      )}
    >
      {config.label}
    </span>
  );
}
