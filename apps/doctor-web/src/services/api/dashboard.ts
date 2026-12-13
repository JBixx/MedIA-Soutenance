import apiClient from '@/services/api/client';

export interface DashboardStats {
  total_patients: number;
  active_patients: number;
  urgent_patients: number;
  new_patients_this_month: number;
  total_consultations: number;
  completed_consultations: number;
  upcoming_consultations: number;
  cancelled_consultations: number;
  avg_consultation_duration: number;
  completion_rate: number;
  recurring_patient_rate: number;
  total_revenue: number;
  revenue_this_month: number;
  pending_appointments: number;
}

export interface ActivityByDay {
  day: string;
  consultations: number;
  patients: number;
}

export interface ConsultationsByMonth {
  month: string;
  count: number;
  revenue: number;
}

export interface RevenueByMonth {
  month: string;
  amount: number;
}

export interface RecentPatient {
  id: string;
  first_name: string;
  last_name: string;
  avatar?: string | null;
  status: string;
  last_visit?: string | null;
}

export interface UpcomingAppointment {
  id: string;
  title: string;
  patient_name?: string | null;
  date: string;
  start_time: string;
  end_time: string;
  type: string;
  status: string;
}

export interface DashboardChartsData {
  consultations_by_month: ConsultationsByMonth[];
  activity_by_day: ActivityByDay[];
  revenue_by_month: RevenueByMonth[];
}

export interface DashboardOverview {
  stats: DashboardStats;
  recent_patients: RecentPatient[];
  recent_consultations: unknown[];
  upcoming_appointments: UpcomingAppointment[];
  charts: DashboardChartsData;
}

export interface DoctorPaymentItem {
  id: string;
  date: string;
  patient_name: string;
  ref?: string | null;
  method: string;
  amount: number;
  currency: string;
  status: string;
}

export interface DoctorPaymentsOverview {
  total_paid: number;
  pending_amount: number;
  count: number;
  items: DoctorPaymentItem[];
}

export async function fetchDashboardOverview(): Promise<DashboardOverview> {
  const { data } = await apiClient.get<DashboardOverview>('/dashboard/overview');
  return data;
}

export async function fetchDoctorPayments(): Promise<DoctorPaymentsOverview> {
  const { data } = await apiClient.get<DoctorPaymentsOverview>('/dashboard/payments');
  return data;
}
