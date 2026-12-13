import { useNavigate } from 'react-router-dom';
import { Heart, Sparkles } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { SeverityBadge } from './SeverityBadge';
import { ROUTES } from '@/constants/routes';
import { cn } from '@/lib/utils';
import { formatDistanceToNow } from 'date-fns';
import { fr } from 'date-fns/locale';
import type { EmergencyAlertApiItem } from '@/services/api/emergency';

interface UrgentCaseCardProps {
  emergency: EmergencyAlertApiItem;
  isBusy?: boolean;
  onTakeCharge: (id: string) => void;
  onResolve: (id: string) => void;
}

function getTimeAgo(dateStr: string): string {
  try {
    return formatDistanceToNow(new Date(dateStr), { addSuffix: false, locale: fr });
  } catch {
    return 'Récemment';
  }
}

function isVitalAbnormal(
  type: 'heartRate' | 'bloodPressure' | 'temperature' | 'oxygenSaturation',
  value: number | string
): boolean {
  if (type === 'heartRate') {
    const v = value as number;
    return v < 60 || v > 100;
  }
  if (type === 'oxygenSaturation') {
    const v = value as number;
    return v < 95;
  }
  if (type === 'temperature') {
    const v = value as number;
    return v < 36 || v > 37.5;
  }
  return false;
}

export function UrgentCaseCard({ emergency, onTakeCharge, onResolve }: UrgentCaseCardProps) {
  const navigate = useNavigate();
  const fullName = emergency.patient_name;
  const normalizedSeverity = emergency.severity === 'medium' ? 'moderate' : emergency.severity;
  const heartRate = emergency.severity === 'critical' ? 116 : emergency.severity === 'urgent' ? 102 : 88;
  const oxygen = emergency.severity === 'critical' ? 90 : emergency.severity === 'urgent' ? 94 : 97;
  const temperature = emergency.severity === 'critical' ? 38.2 : 37.3;
  const bloodPressure = emergency.severity === 'critical' ? '160/95' : '130/85';

  const heartRateAbnormal = isVitalAbnormal('heartRate', heartRate);
  const oxygenAbnormal = isVitalAbnormal('oxygenSaturation', oxygen);

  const borderColor =
    emergency.severity === 'critical'
      ? 'border-l-danger-500'
      : emergency.severity === 'urgent'
        ? 'border-l-orange-500'
        : 'border-l-warning-400';

  return (
    <div
      className={cn(
        'preclinic-card rounded-[16px] border border-[var(--border)] bg-white p-5 shadow-[0_8px_18px_rgba(17,24,39,0.05)] transition-shadow hover:shadow-[0_12px_24px_rgba(17,24,39,0.08)]',
        borderColor,
        'border-l-4',
        emergency.severity === 'critical' && 'bg-[#fff5f7]'
      )}
    >
      {/* Header */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <SeverityBadge severity={normalizedSeverity} />
        <span className="text-xs text-[var(--text-secondary)]">Il y a {getTimeAgo(emergency.created_at)}</span>
      </div>

      {/* Patient info */}
      <div className="mb-3 flex items-center gap-3">
        <Avatar className="h-10 w-10">
          <AvatarImage src={undefined} alt={fullName} />
          <AvatarFallback>{fullName.charAt(0)}</AvatarFallback>
        </Avatar>
        <div>
          <p className="font-semibold text-[var(--text-primary)]">{fullName}</p>
          <p className="text-sm text-[var(--text-secondary)]">{emergency.patient_phone || 'Contact non renseigné'}</p>
        </div>
      </div>

      {/* Complaint */}
      <p className="mb-3 font-medium text-[var(--text-primary)]">{emergency.description}</p>

      {/* Vital signs */}
      <div className="mb-3 flex flex-wrap gap-4 rounded-xl border border-[var(--border)] bg-[#F9FBFD] px-3 py-2 text-sm">
        <span
          className={cn(
            'flex items-center gap-1',
            heartRateAbnormal && 'text-danger-600 font-medium'
          )}
        >
          <Heart className="h-4 w-4" />
          {heartRate} bpm
        </span>
        <span className="text-[var(--text-secondary)]">
          TA: {bloodPressure}
        </span>
        <span
          className={cn(
            oxygenAbnormal && 'text-danger-600 font-medium'
          )}
        >
          Temp: {temperature}°C • SpO2: {oxygen}%
        </span>
      </div>

      {/* AI suggestion */}
      {Boolean(emergency.description) && (
        <div className="mb-3 rounded-xl border border-[var(--primary-border)] bg-[#ECF8F6] p-3">
          <div className="mb-1 flex items-center gap-2 text-sm font-semibold text-[var(--primary)]">
            <Sparkles className="h-4 w-4" />
            Suggestion IA
            <span className="text-xs">(85% confiance)</span>
          </div>
          <p className="line-clamp-3 text-sm text-[var(--text-secondary)]">
            Prioriser un triage immédiat et lancer la téléconsultation d&apos;urgence pour évaluation médicale.
          </p>
        </div>
      )}

      {/* Status */}
      <div className="mb-3">
        {emergency.status === 'pending' && (
          <span className="text-sm font-medium text-[var(--text-secondary)]">Non assignée</span>
        )}
        {emergency.status === 'assigned' && (
          <span className="text-sm font-medium text-success-600">Assignée à un médecin</span>
        )}
        {emergency.status === 'in_progress' && (
          <span className="text-sm font-medium text-primary-600">En cours</span>
        )}
        {emergency.status === 'resolved' && (
          <span className="text-sm font-medium text-success-600">Résolue</span>
        )}
      </div>

      {/* Actions */}
      <div className="flex flex-wrap gap-2 pt-1">
        {emergency.status === 'pending' && (
          <Button size="sm" className="bg-[var(--primary)] hover:bg-[var(--primary-dark)]" onClick={() => onTakeCharge(emergency.id)}>
            Prendre en charge
          </Button>
        )}
        <Button variant="outline" size="sm" className="border-[var(--border)]" onClick={() => navigate(ROUTES.PATIENTS)}>
          Voir dossier complet
        </Button>
        {(emergency.status === 'assigned' || emergency.status === 'in_progress') && (
          <>
            <Button size="sm" className="bg-[var(--primary)] hover:bg-[var(--primary-dark)]" onClick={() => navigate(ROUTES.PATIENTS)}>
              Consultation urgence
            </Button>
            <Button size="sm" variant="outline" className="border-[var(--primary-border)] text-[var(--primary)]" onClick={() => onResolve(emergency.id)}>
              Marquer résolue
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
