import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { ClipboardList, Users, Video } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { getApiErrorMessage } from '@/services/api/auth';
import { useAuthStore } from '@/store/authStore';
import { hospitalTeleconsultationPath, ROUTES } from '@/constants/routes';
import { HeroBanner } from '@/components/ui/HeroBanner';
import { KPICard } from '@/components/ui/KPICard';
import { MiniCalendar } from '@/pages/dashboard/components/MiniCalendar';
import { Badge } from '@/components/ui/badge';
import {
  fetchHospitalRequests,
  type HospitalAppointment,
} from '@/services/api/hospital';
import { isAppointmentToday, PRIORITY_LABEL, QUEUE_LABEL, queueState, sortHospitalQueue } from './hospitalQueue';

const priorityVariant: Record<string, 'secondary' | 'default' | 'destructive' | 'outline'> = {
  low: 'outline',
  medium: 'secondary',
  high: 'default',
  critical: 'destructive',
};

export function HospitalDashboardPage() {
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const [requests, setRequests] = useState<HospitalAppointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void (async () => {
      setLoading(true);
      try {
        const data = await fetchHospitalRequests();
        if (active) setRequests(sortHospitalQueue(data));
      } catch (err) {
        if (active) setError(getApiErrorMessage(err, 'Impossible de charger les demandes.'));
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const pending = requests.filter((r) => r.status === 'scheduled' || r.status === 'confirmed').length;
  const todayQueue = requests.filter((r) => isAppointmentToday(r) && (queueState(r) === 'waiting' || queueState(r) === 'ready'));
  const readyCount = requests.filter((r) => queueState(r) === 'ready').length;

  return (
    <div className="space-y-4 2xl:space-y-5">
      <HeroBanner
        title="Espace établissement"
        subtitle={
          user
            ? `${user.firstName} ${user.lastName} — ${format(new Date(), 'EEEE dd MMMM yyyy', { locale: fr })}`
            : `Centre de santé — ${format(new Date(), 'EEEE dd MMMM yyyy', { locale: fr })}`
        }
        actionLabel="Réserver"
        actionHref={ROUTES.HOSPITAL_BOOK}
      />

      <div className="dashboard-kpi-grid">
        <KPICard
          title="Demandes actives"
          value={pending}
          trendLabel={`${pending}`}
          icon={ClipboardList}
          tone="teal"
        />
        <KPICard
          title="Total demandes"
          value={requests.length}
          trendLabel={`${requests.length}`}
          icon={Users}
          tone="pink"
          chartType="bar"
        />
        <KPICard
          title="Salles prêtes"
          value={readyCount}
          trendLabel={`${readyCount}`}
          icon={Video}
          tone="violet"
        />
        <KPICard
          title="File du jour"
          value={todayQueue.length}
          trendLabel={`${todayQueue.length}`}
          icon={Users}
          tone="yellow"
        />
      </div>

      <div className="dashboard-split-grid">
        <section className="preclinic-card overflow-hidden">
          <header className="flex items-center justify-between px-5 py-4">
            <h3 className="flex items-center gap-2 text-[18px] font-semibold text-[var(--text-primary)] md:text-[20px]">
              <ClipboardList className="h-4 w-4" />
              Dernières demandes spécialistes
            </h3>
            <Link to={ROUTES.HOSPITAL_REQUESTS} className="text-sm font-medium text-[var(--primary)] hover:underline">
              Ouvrir la file
            </Link>
          </header>
          <div className="px-5 pb-5">
            {loading && <p className="text-sm text-[var(--text-secondary)]">Chargement...</p>}
            {error && <p className="text-sm text-red-600">{error}</p>}
            {!loading && !error && requests.length === 0 && (
              <p className="text-sm text-[var(--text-secondary)]">
                Aucune demande pour le moment. Réservez une téléconsultation spécialiste.
              </p>
            )}
            <ul className="divide-y divide-[var(--border)]">
              {requests.slice(0, 5).map((req) => (
                <li key={req.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-[var(--text-primary)]">
                      {req.patient_name || req.title}
                    </p>
                    <p className="text-xs text-[var(--text-secondary)]">
                      {format(new Date(req.date), 'dd MMM yyyy', { locale: fr })} · {req.start_time}–
                      {req.end_time} · {req.status}
                    </p>
                  </div>
                  <Badge variant={priorityVariant[req.priority] || 'secondary'}>
                    {PRIORITY_LABEL[req.priority] || req.priority}
                  </Badge>
                  {queueState(req) === 'waiting' || queueState(req) === 'ready' ? (
                    <Button
                      size="sm"
                      className="h-8 shrink-0 bg-[var(--primary)] hover:bg-[var(--primary-dark)]"
                      onClick={() => navigate(hospitalTeleconsultationPath(req.id))}
                    >
                      <Video className="mr-1 h-3.5 w-3.5" />
                      Rejoindre
                    </Button>
                  ) : (
                    <span className="text-[11px] font-medium text-[var(--text-secondary)]">
                      {QUEUE_LABEL[queueState(req)]}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </section>

        <MiniCalendar
          title="Planning"
          markedDates={requests.map((req) => req.date)}
        />
      </div>
    </div>
  );
}
