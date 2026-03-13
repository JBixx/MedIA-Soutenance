import { motion } from 'framer-motion';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { useAuthStore } from '@/store/authStore';
import { StatsCards } from './components/StatsCards';
import { ConsultationsChart } from './components/ConsultationsChart';
import { ActivityChart } from './components/ActivityChart';
import { UpcomingConsultations } from './components/UpcomingConsultations';
import { RecentPatients } from './components/RecentPatients';
import { QuickActions } from './components/QuickActions';
import { GaugeChart } from '@/components/charts';
import { mockRecurringPatientRate } from '@/mocks/stats.mock';

export function DashboardPage() {
  const { user } = useAuthStore();

  const greeting = user
    ? `Bonjour, Dr. ${user.lastName}`
    : 'Bonjour';

  return (
    <div className="space-y-6">
      {/* Greeting */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
      >
        <h1 className="text-2xl font-bold text-gray-900 md:text-3xl">
          {greeting}
        </h1>
        <p className="mt-1 text-gray-500">
          {format(new Date(), "EEEE dd MMMM yyyy", { locale: fr })}
        </p>
      </motion.div>

      {/* Section 1: Stats */}
      <StatsCards />

      {/* Section 2: Consultations Chart */}
      <ConsultationsChart />

      {/* Section 3: Upcoming + Activity */}
      <div className="grid gap-6 lg:grid-cols-[1fr_400px]">
        <UpcomingConsultations />
        <ActivityChart />
      </div>

      {/* Section 4: Recent Patients + Quick Actions + Gauge */}
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <RecentPatients />
        <div className="flex flex-col gap-6">
          <QuickActions />
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.35 }}
            className="rounded-lg bg-white p-6 shadow-card"
          >
            <h3 className="text-sm font-semibold text-gray-900">
              Taux de patients récurrents
            </h3>
            <GaugeChart
              value={mockRecurringPatientRate}
              label="Récurrence"
              color="#2563EB"
            />
          </motion.div>
        </div>
      </div>

    </div>
  );
}
