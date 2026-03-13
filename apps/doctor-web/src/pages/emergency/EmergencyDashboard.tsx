import { useEffect, useMemo, useState } from 'react';
import { EmergencyAlertBanner } from './components/EmergencyAlertBanner';
import { UrgentCaseCard } from './components/UrgentCaseCard';
import { cn } from '@/lib/utils';
import { useToast } from '@/components/ui/toast';
import { HeroBanner } from '@/components/ui/HeroBanner';
import {
  assignEmergencyAlert,
  fetchEmergencyAlerts,
  resolveEmergencyAlert,
  type EmergencyAlertApiItem,
} from '@/services/api/emergency';

type FilterType = 'all' | 'critical' | 'urgent' | 'in_progress' | 'resolved';

export function EmergencyDashboard() {
  const [emergencies, setEmergencies] = useState<EmergencyAlertApiItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<FilterType>('all');
  const { error, success } = useToast();

  const loadAlerts = async () => {
    setLoading(true);
    try {
      setEmergencies(await fetchEmergencyAlerts());
    } catch {
      error("Impossible de charger les urgences depuis l'API");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAlerts();
  }, []);

  const criticalCount = emergencies.filter((e) => e.severity === 'critical').length;
  const urgentCount = emergencies.filter((e) => e.severity === 'urgent').length;
  const inProgressCount = emergencies.filter(
    (e) => e.status === 'in_progress' || e.status === 'assigned'
  ).length;
  const resolvedCount = emergencies.filter((e) => e.status === 'resolved').length;
  const pendingCount = emergencies.filter((e) => e.status === 'pending').length;

  const filteredEmergencies: EmergencyAlertApiItem[] = emergencies.filter((e) => {
    if (filter === 'all') return true;
    if (filter === 'critical') return e.severity === 'critical';
    if (filter === 'urgent') return e.severity === 'urgent' || e.severity === 'medium';
    if (filter === 'in_progress')
      return e.status === 'in_progress' || e.status === 'assigned';
    if (filter === 'resolved') return e.status === 'resolved';
    return true;
  });

  const filterPills: { key: FilterType; label: string; count: number }[] = useMemo(() => [
    { key: 'all', label: 'Toutes', count: emergencies.length },
    { key: 'critical', label: 'Critiques', count: criticalCount },
    { key: 'urgent', label: 'Urgentes', count: urgentCount },
    { key: 'in_progress', label: 'En cours', count: inProgressCount },
    { key: 'resolved', label: 'Résolues', count: resolvedCount },
  ], [emergencies, criticalCount, urgentCount, inProgressCount, resolvedCount]);

  const handleTakeCharge = async (alertId: string) => {
    try {
      await assignEmergencyAlert(alertId);
      success('Urgence prise en charge');
      await loadAlerts();
    } catch {
      error("Impossible d'assigner cette urgence");
    }
  };

  const handleResolve = async (alertId: string) => {
    try {
      await resolveEmergencyAlert(alertId);
      success('Urgence marquée résolue');
      await loadAlerts();
    } catch {
      error('Impossible de clôturer cette urgence');
    }
  };

  return (
    <div className="space-y-6">
      <HeroBanner
        title="Centre d'urgences"
        subtitle="Gestion en temps réel des alertes critiques, priorisation médicale et suivi des prises en charge."
        imageSrc="/images/medecin12.png"
        imageAlt="Urgence médicale"
      />

      <EmergencyAlertBanner count={pendingCount} onViewUrgencies={() => setFilter('all')} />

      {loading && (
        <div className="rounded-xl border border-[var(--border)] bg-[#FBFCFD] px-4 py-2 text-xs text-[var(--text-secondary)]">
          Chargement des alertes...
        </div>
      )}

      <section className="preclinic-card rounded-[16px] p-4">
        <div className="flex flex-wrap gap-2">
          {filterPills.map((pill) => (
            <button
              key={pill.key}
              onClick={() => setFilter(pill.key)}
              className={cn(
                'rounded-full border px-4 py-2 text-sm font-medium transition-colors',
                filter === pill.key
                  ? 'border-[var(--primary)] bg-[var(--primary)] text-white shadow-[0_8px_18px_rgba(43,140,126,0.2)]'
                  : 'border-[var(--border)] bg-[#F7F9FB] text-[var(--text-secondary)] hover:bg-[#EFF3F6]'
              )}
            >
              {pill.label} ({pill.count})
            </button>
          ))}
        </div>
      </section>

      {/* Grid */}
      {filteredEmergencies.length === 0 ? (
        <div className="preclinic-card flex flex-col items-center justify-center rounded-[16px] border-2 border-dashed border-[var(--border)] bg-[#FBFCFD] py-16">
          <p className="text-[var(--text-secondary)]">
            Aucune urgence ne correspond à ce filtre.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          {filteredEmergencies.map((emergency) => (
            <UrgentCaseCard
              key={emergency.id}
              emergency={emergency}
              onTakeCharge={handleTakeCharge}
              onResolve={handleResolve}
            />
          ))}
        </div>
      )}
    </div>
  );
}
