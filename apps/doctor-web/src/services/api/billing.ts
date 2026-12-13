import apiClient from '@/services/api/client';

export type PaymentMethod = 'mtn_momo' | 'airtel_money' | 'card' | 'invoice';
export type PaymentStatus = 'pending' | 'paid' | 'refunded' | 'cancelled';

export interface PaymentInput {
  method: PaymentMethod;
  phone?: string;
}

export interface Quote {
  amount: number;
  currency: string;
  specialist_name?: string | null;
  estimated: boolean;
}

export interface TeleconsultPayment {
  id: string;
  appointment_id: string;
  amount: number;
  currency: string;
  method: PaymentMethod;
  status: PaymentStatus;
  reference: string;
  payer_phone?: string | null;
  created_at: string;
  paid_at?: string | null;
  refunded_at?: string | null;
}

export interface DoctorPaymentRow {
  id: string;
  appointment_id: string;
  facility: string;
  patient_name?: string | null;
  appointment_date: string;
  method: PaymentMethod;
  amount: number;
  currency: string;
  status: PaymentStatus;
  reference: string;
  created_at: string;
  paid_at?: string | null;
}

export interface DoctorBillingOverview {
  total_paid: number;
  pending_amount: number;
  refunded_amount: number;
  this_month: number;
  last_month: number;
  paid_count: number;
  pending_count: number;
  consultation_fee: number;
  monthly: Array<{ month: string; paid: number; pending: number }>;
  items: DoctorPaymentRow[];
}

export const METHOD_LABEL: Record<PaymentMethod, string> = {
  mtn_momo: 'MTN Mobile Money',
  airtel_money: 'Airtel Money',
  card: 'Carte bancaire',
  invoice: 'Facturation mensuelle',
};

export const STATUS_LABEL: Record<PaymentStatus, string> = {
  pending: 'En attente',
  paid: 'Payé',
  refunded: 'Remboursé',
  cancelled: 'Annulé',
};

export function formatXaf(amount: number) {
  return `${new Intl.NumberFormat('fr-FR').format(amount)} FCFA`;
}

export async function fetchQuote(params: { specialistId?: string; specialty?: string }): Promise<Quote> {
  const { data } = await apiClient.get<Quote>('/billing/quote', {
    params: { specialist_id: params.specialistId || undefined, specialty: params.specialty || undefined },
  });
  return data;
}

export async function fetchHospitalPayments(): Promise<TeleconsultPayment[]> {
  const { data } = await apiClient.get<TeleconsultPayment[]>('/billing/hospital');
  return data;
}

export async function payPendingPayment(id: string, input: PaymentInput): Promise<TeleconsultPayment> {
  const { data } = await apiClient.post<TeleconsultPayment>(`/billing/${id}/pay`, input);
  return data;
}

export async function fetchDoctorBilling(status?: PaymentStatus | 'all'): Promise<DoctorBillingOverview> {
  const { data } = await apiClient.get<DoctorBillingOverview>('/billing/doctor', {
    params: status && status !== 'all' ? { status } : undefined,
  });
  return data;
}

export async function remindPayment(id: string): Promise<void> {
  await apiClient.post(`/billing/${id}/remind`);
}
