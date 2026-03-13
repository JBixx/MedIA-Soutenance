import { useEffect, useMemo, useState, type ComponentType } from 'react';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { Activity, Clock3, FileText, UserRoundCheck, Users, XCircle } from 'lucide-react';
import { isAxiosError } from 'axios';
import { HeroBanner } from '@/components/ui/HeroBanner';
import { KPICard } from '@/components/ui/KPICard';
import { StatChart } from '@/components/ui/StatChart';
import { useToast } from '@/components/ui/toast';
import { fetchAdminStats, type AdminPlatformStats } from '@/services/api/admin';

export function AdminStatsPage() {
  const [stats, setStats] = useState<AdminPlatformStats | null>(null);
  const [loading, setLoading] = useState(true);
  const { error } = useToast();

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const response = await fetchAdminStats();
        setStats(response);
      } catch (err) {
        const message = isAxiosError(err)
          ? err.response?.data?.detail ?? "Impossible de charger les statistiques d'administration"
          : "Impossible de charger les statistiques d'administration";
        error(message);
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, [error]);

  const statsTrendData = useMemo(
    () => [
      { label: 'Jan', value: 35 },
      { label: 'Fév', value: 48 },
      { label: 'Mar', value: 43 },
      { label: 'Avr', value: 52 },
      { label: 'Mai', value: 61 },
      { label: 'Jun', value: 66 },
      { label: 'Jul', value: 70 },
      { label: 'Aoû', value: 75 },
      { label: 'Sep', value: 73 },
      { label: 'Oct', value: 78 },
      { label: 'Nov', value: 81 },
      { label: 'Déc', value: 84 },
    ],
    []
  );

  if (loading) {
    return <p className="text-sm text-[var(--text-secondary)]">Chargement des statistiques...</p>;
  }

  if (!stats) {
    return <p className="text-sm text-[var(--text-secondary)]">Aucune donnée statistique disponible.</p>;
  }

  return (
    <div className="space-y-5">
      <HeroBanner
        title="Statistiques plateforme"
        subtitle={`Vue consolidée des indicateurs - ${format(new Date(), "EEEE dd MMMM yyyy", { locale: fr })}`}
        actionLabel="Exporter le rapport"
        imageSrc="/images/medecin12.png"
        imageAlt="Illustration statistiques"
      />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        <KPICard title="Médecins total" value={stats.total_doctors} icon={Users} trendLabel="+8%" tone="teal" />
        <KPICard title="En attente" value={stats.pending_doctors} icon={Clock3} trendLabel="-4%" trendPositive={false} tone="yellow" />
        <KPICard title="Validés" value={stats.validated_doctors} icon={UserRoundCheck} trendLabel="+11%" tone="pink" />
        <KPICard title="Consultations" value={stats.total_consultations} icon={FileText} trendLabel="+15%" tone="violet" />
      </div>

      <div className="grid gap-4 xl:grid-cols-[58%_40%]">
        <StatChart
          title="Performance globale"
          value={stats.total_patients}
          subtitle={`${stats.new_doctors_this_month} nouveaux médecins ce mois`}
          data={statsTrendData}
        />
        <section className="preclinic-card p-6">
          <h3 className="text-[17px] font-semibold text-[var(--text-primary)]">Répartition rapide</h3>
          <div className="mt-5 space-y-4">
            <QuickStat label="Médecins rejetés" value={stats.rejected_doctors} icon={XCircle} color="text-[#ff6b8a]" />
            <QuickStat label="Patients inscrits" value={stats.total_patients} icon={Users} color="text-[#2b8c7e]" />
            <QuickStat label="Activité mensuelle" value={stats.new_doctors_this_month} icon={Activity} color="text-[#f9c846]" />
          </div>
        </section>
      </div>
    </div>
  );
}

function QuickStat({
  label,
  value,
  icon: Icon,
  color,
}: {
  label: string;
  value: number;
  icon: ComponentType<{ className?: string }>;
  color: string;
}) {
  return (
    <div className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[#fbfcfd] px-4 py-3">
      <div>
        <p className="text-xs text-[var(--text-secondary)]">{label}</p>
        <p className="text-2xl font-bold text-[var(--text-primary)]">{value}</p>
      </div>
      <Icon className={`h-5 w-5 ${color}`} />
    </div>
  );
}
