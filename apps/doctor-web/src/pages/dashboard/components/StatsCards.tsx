import { motion } from 'framer-motion';
import {
  Users,
  Video,
  AlertCircle,
  ThumbsUp,
  ArrowUpRight,
  ArrowDownRight,
} from 'lucide-react';
import { mockDashboardStats } from '@/mocks/stats.mock';
import { cn } from '@/lib/utils';

const stats = [
  {
    key: 'patientsToday',
    title: 'Patients aujourd\'hui',
    value: mockDashboardStats.patientsToday,
    change: mockDashboardStats.patientsTodayChange,
    icon: Users,
    iconBg: 'bg-primary-100',
    iconColor: 'text-primary-600',
  },
  {
    key: 'consultationsWeek',
    title: 'Consultations cette semaine',
    value: mockDashboardStats.consultationsWeek,
    change: mockDashboardStats.consultationsWeekChange,
    icon: Video,
    iconBg: 'bg-success-100',
    iconColor: 'text-success-600',
  },
  {
    key: 'emergenciesMonth',
    title: 'Urgences ce mois',
    value: mockDashboardStats.emergenciesMonth,
    change: mockDashboardStats.emergenciesMonthChange,
    icon: AlertCircle,
    iconBg: 'bg-danger-100',
    iconColor: 'text-danger-600',
  },
  {
    key: 'satisfactionRate',
    title: 'Taux de satisfaction',
    value: mockDashboardStats.satisfactionRate,
    change: mockDashboardStats.satisfactionRateChange,
    icon: ThumbsUp,
    iconBg: 'bg-warning-100',
    iconColor: 'text-warning-600',
  },
];

const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.08 },
  },
};

const item = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0 },
};

export function StatsCards() {
  return (
    <motion.div
      variants={container}
      initial="hidden"
      animate="show"
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
    >
      {stats.map((stat) => {
        const isPositive = stat.change >= 0;
        const Icon = stat.icon;
        return (
          <motion.div
            key={stat.key}
            variants={item}
            className="rounded-lg bg-white p-6 shadow-card transition-shadow duration-200 hover:shadow-lg"
          >
            <div className="flex items-start justify-between">
              <div className={cn('rounded-full p-2.5', stat.iconBg)}>
                <Icon className={cn('h-5 w-5', stat.iconColor)} />
              </div>
              <div className="flex items-center gap-1 text-sm">
                {isPositive ? (
                  <ArrowUpRight className="h-4 w-4 text-success-500" />
                ) : (
                  <ArrowDownRight className="h-4 w-4 text-danger-500" />
                )}
                <span
                  className={cn(
                    'font-medium',
                    isPositive ? 'text-success-600' : 'text-danger-600'
                  )}
                >
                  {isPositive ? '+' : ''}
                  {stat.change}%
                </span>
              </div>
            </div>
            <p className="mt-4 text-3xl font-bold text-gray-900">{stat.value}</p>
            <p className="mt-1 text-sm text-gray-500">
              vs. période précédente
            </p>
          </motion.div>
        );
      })}
    </motion.div>
  );
}
