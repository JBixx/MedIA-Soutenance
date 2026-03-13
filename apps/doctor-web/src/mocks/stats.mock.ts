import {
  DashboardStats,
  ConsultationChartData,
  ActivityChartData,
} from '@/types';

export const mockDashboardStats: DashboardStats = {
  patientsToday: 24,
  patientsTodayChange: 12,
  consultationsWeek: 156,
  consultationsWeekChange: 8.3,
  emergenciesMonth: 12,
  emergenciesMonthChange: -5,
  satisfactionRate: 98,
  satisfactionRateChange: 2,
};

export const mockConsultationChartData: ConsultationChartData[] = [
  { day: 'Lun', consultations: 28, urgent: 3 },
  { day: 'Mar', consultations: 32, urgent: 5 },
  { day: 'Mer', consultations: 24, urgent: 2 },
  { day: 'Jeu', consultations: 30, urgent: 4 },
  { day: 'Ven', consultations: 26, urgent: 3 },
  { day: 'Sam', consultations: 12, urgent: 1 },
  { day: 'Dim', consultations: 4, urgent: 0 },
];

export const mockActivityChartData: ActivityChartData[] = [
  { hour: '08h', count: 4 },
  { hour: '09h', count: 8 },
  { hour: '10h', count: 12 },
  { hour: '11h', count: 10 },
  { hour: '12h', count: 6 },
  { hour: '13h', count: 2 },
  { hour: '14h', count: 14 },
  { hour: '15h', count: 11 },
  { hour: '16h', count: 9 },
  { hour: '17h', count: 7 },
  { hour: '18h', count: 4 },
  { hour: '19h', count: 2 },
  { hour: '20h', count: 1 },
];

export const mockRecurringPatientRate = 68;
