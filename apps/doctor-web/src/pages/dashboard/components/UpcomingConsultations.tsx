import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Calendar, Check } from 'lucide-react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { EmptyState } from '@/components/common/EmptyState';
import { ROUTES } from '@/constants/routes';
import { getInitials } from '@/lib/utils';
import type { UpcomingAppointment } from '@/services/api/dashboard';

interface UpcomingConsultationsProps {
  appointments?: UpcomingAppointment[] | null;
}

const statusConfig: Record<string, { label: string; className: string }> = {
  confirmed: { label: 'Confirmé', className: 'bg-[var(--tone-green-bg)] text-[var(--tone-green-fg)]' },
  scheduled: { label: 'En attente', className: 'bg-[var(--tone-amber-bg)] text-[var(--tone-amber-fg)]' },
  in_progress: { label: 'En cours', className: 'bg-[var(--tone-teal-bg)] text-[var(--tone-teal-fg)]' },
  completed: { label: 'Terminé', className: 'bg-[var(--tone-neutral-bg)] text-[var(--tone-neutral-fg)]' },
  cancelled: { label: 'Annulé', className: 'bg-[var(--tone-pink-bg)] text-[var(--tone-pink-fg)]' },
};

const typeLabels: Record<string, string> = {
  general: 'Général',
  consultation: 'Consultation',
  followup: 'Suivi',
  emergency: 'Urgent',
  teleconsultation: 'Téléconsultation',
  urgent: 'Urgent',
  specialist: 'Spécialiste',
};

export function UpcomingConsultations({ appointments }: UpcomingConsultationsProps) {
  const list = (appointments ?? []).slice(0, 6);

  return (
    <motion.section
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      className="preclinic-card flex h-full flex-col overflow-hidden"
    >
      <div className="flex items-center justify-between px-5 pb-3 pt-5">
        <h3 className="text-[18px] font-semibold text-[var(--text-primary)] md:text-[20px]">
          Prochaines Consultations
        </h3>
        <Link
          to={ROUTES.SCHEDULE}
          className="text-sm font-medium text-[var(--primary)] hover:underline"
        >
          Voir tout
        </Link>
      </div>

      {list.length === 0 ? (
        <div className="px-5 pb-5">
          <EmptyState
            icon={Calendar}
            title="Aucune consultation"
            description="Aucune consultation programmée pour le moment."
          />
        </div>
      ) : (
        <div className="overflow-x-auto px-2 pb-3 sm:px-5">
          <table className="w-full min-w-[560px] text-left">
            <thead>
              <tr className="text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                <th className="px-3 pb-3 font-semibold">Patient</th>
                <th className="px-3 pb-3 font-semibold">Type</th>
                <th className="px-3 pb-3 font-semibold">Heure</th>
                <th className="px-3 pb-3 font-semibold">Statut</th>
                <th className="px-3 pb-3 text-right font-semibold">Action</th>
              </tr>
            </thead>
            <tbody>
              {list.map((appointment, index) => {
                const status = statusConfig[appointment.status] ?? statusConfig.scheduled;
                const patientName = appointment.patient_name || appointment.title || 'Patient';
                const [firstName, ...lastNameParts] = patientName.split(' ');
                const lastName = lastNameParts.join(' ');
                const highlighted = index === 0;
                return (
                  <tr
                    key={appointment.id}
                    className={
                      highlighted
                        ? 'bg-[var(--primary-light)] shadow-[inset_3px_0_0_var(--primary)]'
                        : 'preclinic-row-hover'
                    }
                  >
                    <td className="rounded-l-[12px] px-3 py-3">
                      <div className="flex items-center gap-3">
                        {highlighted ? (
                          <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[var(--primary)] text-white">
                            <Check className="h-4 w-4" />
                          </span>
                        ) : (
                          <Avatar className="h-8 w-8">
                            <AvatarFallback className="bg-[var(--surface-muted)] text-xs font-semibold text-[var(--text-secondary)]">
                              {getInitials(firstName, lastName || firstName)}
                            </AvatarFallback>
                          </Avatar>
                        )}
                        <span className="text-sm font-medium text-[var(--text-primary)]">
                          {patientName}
                        </span>
                      </div>
                    </td>
                    <td className="px-3 py-3 text-sm text-[var(--text-secondary)]">
                      {typeLabels[appointment.type] ?? appointment.type}
                    </td>
                    <td className="px-3 py-3 text-sm text-[var(--text-secondary)]">
                      <span className="font-medium tabular-nums text-[var(--text-primary)]">{appointment.start_time}</span>
                    </td>
                    <td className="px-3 py-3">
                      <span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold ${status.className}`}>
                        {status.label}
                      </span>
                    </td>
                    <td className="rounded-r-[12px] px-3 py-3 text-right">
                      <Link
                        to={ROUTES.SCHEDULE}
                        className="inline-flex h-8 items-center rounded-full border border-[var(--primary)]/60 px-3 text-xs font-semibold text-[var(--primary)] transition-colors hover:bg-[var(--primary)] hover:text-white"
                      >
                        Agenda
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </motion.section>
  );
}
