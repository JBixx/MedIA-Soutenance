import { useEffect, useState } from 'react';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { useAuthStore } from '@/store/authStore';
import { HeroBanner } from '@/components/ui/HeroBanner';
import { ROUTES } from '@/constants/routes';
import { StatsCards } from './components/StatsCards';
import { ConsultationsChart } from './components/ConsultationsChart';
import { ActivityChart } from './components/ActivityChart';
import { UpcomingConsultations } from './components/UpcomingConsultations';
import { RecentPatients } from './components/RecentPatients';
import { QuickActions } from './components/QuickActions';
import { MiniCalendar } from './components/MiniCalendar';
import {
  fetchDashboardOverview,
  type DashboardOverview,
} from '@/services/api/dashboard';

export function DashboardPage() {
  const { user } = useAuthStore();
  const [overview, setOverview] = useState<DashboardOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await fetchDashboardOverview();
        if (active) setOverview(data);
      } catch {
        if (active) setError('Impossible de charger le tableau de bord.');
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, []);

  const greeting = user ? `Bonjour, Dr. ${user.lastName}` : 'Bonjour';

  return (
    <div className="space-y-4 2xl:space-y-5">
      <HeroBanner
        title={greeting}
        subtitle={format(new Date(), 'EEEE dd MMMM yyyy', { locale: fr })}
        actionLabel="Nouvelle Consultation"
        actionHref={ROUTES.SCHEDULE}
      />

      {loading && (
        <div className="preclinic-card px-4 py-8 text-center text-sm text-[var(--text-secondary)]">
          Chargement des données réelles...
        </div>
      )}

      {error && (
        <div className="rounded-[18px] border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {!loading && !error && (
        <>
          <StatsCards stats={overview?.stats} />

          <div className="dashboard-split-grid">
            <ConsultationsChart charts={overview?.charts} />
            <ActivityChart activityByDay={overview?.charts?.activity_by_day} />
          </div>

          <div className="dashboard-split-grid">
            <UpcomingConsultations appointments={overview?.upcoming_appointments} />
            <MiniCalendar
              title="Planning"
              markedDates={(overview?.upcoming_appointments ?? []).map((item) => item.date)}
            />
          </div>

          <div className="dashboard-split-grid">
            <RecentPatients patients={overview?.recent_patients} />
            <QuickActions />
          </div>
        </>
      )}
    </div>
  );
}
