import { motion } from 'framer-motion';
import {
  Users,
  Video,
  AlertCircle,
  ThumbsUp,
} from 'lucide-react';
import { KPICard } from '@/components/ui/KPICard';
import type { DashboardStats } from '@/services/api/dashboard';

interface StatsCardsProps {
  stats?: DashboardStats | null;
}

export function StatsCards({ stats }: StatsCardsProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="dashboard-kpi-grid"
    >
      <KPICard
        title="Patients actifs"
        value={stats?.active_patients ?? 0}
        caption={`${stats?.total_patients ?? 0} au total`}
        trendLabel={`${stats?.new_patients_this_month ?? 0} ce mois`}
        icon={Users}
        tone="teal"
      />
      <KPICard
        title="Consultations à venir"
        value={stats?.upcoming_consultations ?? 0}
        caption={`${stats?.pending_appointments ?? 0} RDV en attente`}
        trendLabel={`${stats?.pending_appointments ?? 0}`}
        icon={Video}
        tone="pink"
        chartType="bar"
      />
      <KPICard
        title="Patients urgents"
        value={stats?.urgent_patients ?? 0}
        caption={`${stats?.new_patients_this_month ?? 0} nouveaux ce mois`}
        trendLabel={`${stats?.urgent_patients ?? 0}`}
        trendPositive={(stats?.urgent_patients ?? 0) === 0}
        icon={AlertCircle}
        tone="yellow"
      />
      <KPICard
        title="Taux de complétion"
        value={Math.round(stats?.completion_rate ?? 0)}
        unit="%"
        caption={`${stats?.completed_consultations ?? 0} terminées`}
        trendLabel={`${Math.round(stats?.completion_rate ?? 0)}%`}
        icon={ThumbsUp}
        tone="violet"
      />
    </motion.div>
  );
}
