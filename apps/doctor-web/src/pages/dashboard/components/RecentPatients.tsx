import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { EmptyState } from '@/components/common/EmptyState';
import { ROUTES } from '@/constants/routes';
import { getInitials } from '@/lib/utils';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { Users } from 'lucide-react';
import type { RecentPatient } from '@/services/api/dashboard';

interface RecentPatientsProps {
  patients?: RecentPatient[] | null;
}

const statusConfig: Record<string, { className: string; label: string }> = {
  active: { className: 'bg-[var(--tone-green-bg)] text-[var(--tone-green-fg)]', label: 'Actif' },
  urgent: { className: 'bg-[var(--tone-pink-bg)] text-[var(--tone-pink-fg)]', label: 'Urgent' },
  inactive: { className: 'bg-[var(--tone-neutral-bg)] text-[var(--tone-neutral-fg)]', label: 'Inactif' },
};

export function RecentPatients({ patients }: RecentPatientsProps) {
  const list = patients ?? [];

  return (
    <motion.section
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      className="preclinic-card h-full p-5"
    >
      <div className="flex items-center justify-between">
        <h3 className="text-[18px] font-semibold text-[var(--text-primary)] md:text-[20px]">Patients Récents</h3>
        <Link to={ROUTES.PATIENTS} className="text-sm font-medium text-[var(--primary)] hover:underline">
          Voir tout
        </Link>
      </div>
      {list.length === 0 ? (
        <div className="mt-4">
          <EmptyState
            icon={Users}
            title="Aucun patient récent"
            description="Les patients liés à vos consultations apparaîtront ici."
          />
        </div>
      ) : (
        <ul className="mt-3 divide-y divide-[var(--border)]">
          {list.map((patient) => {
            const status = statusConfig[patient.status] ?? statusConfig.active;
            return (
              <li key={patient.id}>
                <Link
                  to={`${ROUTES.PATIENT_DETAIL.replace(':id', patient.id)}`}
                  className="-mx-2 flex items-center gap-3 rounded-[12px] px-2 py-2.5 transition-colors hover:bg-[var(--row-hover)]"
                >
                  <Avatar className="h-9 w-9 ring-2 ring-[var(--bg-card)]">
                    <AvatarImage
                      src={patient.avatar || undefined}
                      alt={`${patient.first_name} ${patient.last_name}`}
                    />
                    <AvatarFallback className="bg-[var(--primary-light)] text-xs font-semibold text-[var(--primary)]">
                      {getInitials(patient.first_name, patient.last_name)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-[var(--text-primary)]">
                      {patient.first_name} {patient.last_name}
                    </p>
                    <p className="text-xs text-[var(--text-secondary)]">
                      Dernière visite:{' '}
                      {patient.last_visit
                        ? format(new Date(patient.last_visit), 'dd MMM yyyy', { locale: fr })
                        : '—'}
                    </p>
                  </div>
                  <span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold ${status.className}`}>
                    {status.label}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </motion.section>
  );
}
