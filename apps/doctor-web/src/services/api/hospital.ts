import apiClient from '@/services/api/client';
import type { PaymentInput } from '@/services/api/billing';
import type { AIPrediction } from '@/services/api/ai';

export interface HospitalSpecialist {
  id: string;
  first_name: string;
  last_name: string;
  specialty?: string;
  hospital?: string;
  city?: string;
  avatar?: string;
  consultation_fee?: number;
  available_days?: string | null;
  start_time?: string | null;
  end_time?: string | null;
  /** Présents quand la liste est demandée pour un créneau précis. */
  busy?: boolean;
  in_hours?: boolean;
  availability?: 'available' | 'busy' | 'off';
}

export interface HospitalEmergencyContact {
  name?: string;
  phone?: string;
  relation?: string;
}

export interface HospitalVitalSigns {
  blood_pressure?: string;
  heart_rate?: string;
  temperature?: string;
  oxygen_saturation?: string;
  weight?: string;
  height?: string;
}

export interface HospitalPatient {
  id: string;
  first_name: string;
  last_name: string;
  phone?: string;
  gender?: string;
  date_of_birth?: string | null;
  blood_group?: string;
  allergies?: string[] | string | null;
  chronic_conditions?: string[] | string | null;
  current_medications?: string[] | string | null;
  address?: string;
  insurance_number?: string;
  emergency_contact?: HospitalEmergencyContact | null;
  vital_signs?: HospitalVitalSigns | null;
  status: string;
  last_visit?: string | null;
  created_at?: string | null;
}

export interface HospitalAppointment {
  id: string;
  doctor_id: string;
  patient_id?: string | null;
  title: string;
  patient_name?: string | null;
  date: string;
  start_time: string;
  end_time: string;
  type: string;
  notes?: string | null;
  status: string;
  priority: string;
  requesting_facility?: string | null;
  requesting_doctor_id?: string | null;
  ai_summary?: string | null;
  ai_prediagnosis?: string | null;
  ai_prediction?: AIPrediction | null;
  exams_notes?: string | null;
  location?: string | null;
}

export interface HospitalPatientDetail {
  patient: HospitalPatient;
  appointments: HospitalAppointment[];
}

export interface CreateHospitalPatientPayload {
  first_name: string;
  last_name: string;
  phone?: string;
  gender?: string;
  date_of_birth?: string;
  blood_group?: string;
  allergies?: string;
  chronic_conditions?: string;
  current_medications?: string;
  address?: string;
  insurance_number?: string;
  emergency_contact?: HospitalEmergencyContact;
  vital_signs?: HospitalVitalSigns;
}

export type UpdateHospitalPatientPayload = Partial<CreateHospitalPatientPayload> & {
  status?: string;
};

export interface HospitalExamItem {
  exam_type: string;
  exam_date?: string;
  comment?: string;
}

export interface BookTeleconsultPayload {
  specialist_id?: string;
  specialty?: string;
  assignment_mode: 'auto' | 'manual';
  patient_id?: string;
  patient_name: string;
  date: string;
  start_time: string;
  end_time: string;
  priority: 'low' | 'medium' | 'high' | 'critical';
  notes?: string;
  gp_observations?: string;
  exams_notes?: string;
  exams?: HospitalExamItem[];
  requesting_facility?: string;
  payment?: PaymentInput;
}

export interface HospitalPatientSearchParams {
  search?: string;
  first_name?: string;
  last_name?: string;
  phone?: string;
  insurance_number?: string;
  date_of_birth?: string;
}

export async function fetchHospitalSpecialists(
  search?: string,
  specialty?: string,
  slot?: { start: string; start_time: string; end_time: string }
): Promise<HospitalSpecialist[]> {
  const { data } = await apiClient.get<HospitalSpecialist[]>('/hospital/specialists', {
    params: {
      search: search || undefined,
      specialty: specialty || undefined,
      ...(slot ?? {}),
    },
  });
  return data;
}

export async function fetchHospitalPatients(params?: HospitalPatientSearchParams): Promise<HospitalPatient[]> {
  const { data } = await apiClient.get<HospitalPatient[]>('/hospital/patients', {
    params: {
      search: params?.search || undefined,
      first_name: params?.first_name || undefined,
      last_name: params?.last_name || undefined,
      phone: params?.phone || undefined,
      insurance_number: params?.insurance_number || undefined,
      date_of_birth: params?.date_of_birth || undefined,
    },
  });
  return data;
}

export async function fetchHospitalPatient(id: string): Promise<HospitalPatientDetail> {
  const { data } = await apiClient.get<HospitalPatientDetail>(`/hospital/patients/${id}`);
  return data;
}

export async function createHospitalPatient(
  payload: CreateHospitalPatientPayload
): Promise<HospitalPatient> {
  const { data } = await apiClient.post<HospitalPatient>('/hospital/patients', payload);
  return data;
}

export async function updateHospitalPatient(
  id: string,
  payload: UpdateHospitalPatientPayload
): Promise<HospitalPatient> {
  const { data } = await apiClient.patch<HospitalPatient>(`/hospital/patients/${id}`, payload);
  return data;
}

export async function bookHospitalTeleconsult(
  payload: BookTeleconsultPayload
): Promise<HospitalAppointment> {
  const { data } = await apiClient.post<HospitalAppointment>('/hospital/teleconsultations', payload);
  return data;
}

export async function fetchHospitalRequests(): Promise<HospitalAppointment[]> {
  const { data } = await apiClient.get<HospitalAppointment[]>('/hospital/teleconsultations');
  return data;
}

export async function fetchSpecialistIncoming(
  priority?: string
): Promise<HospitalAppointment[]> {
  const { data } = await apiClient.get<HospitalAppointment[]>('/hospital/incoming', {
    params: priority ? { priority } : undefined,
  });
  return data;
}

export interface SlotSuggestion {
  /** Instant de début (ISO, UTC). */
  date: string;
  /** Jour local « AAAA-MM-JJ » (heure de Brazzaville). */
  local_date: string;
  start_time: string;
  end_time: string;
  available_count: number;
  specialists: Array<{ id: string; name: string }>;
}

export interface SlotAvailability {
  available_count: number;
  available: Array<{ id: string; name: string; specialty?: string | null }>;
  /** Statut du spécialiste choisi : available | busy (déjà pris) | off (hors de son planning). */
  specialist: { id: string; status: 'available' | 'busy' | 'off' } | null;
  suggestions: SlotSuggestion[];
}

export async function fetchSlotAvailability(params: {
  start: string;
  start_time: string;
  end_time: string;
  specialty?: string;
  specialist_id?: string;
}): Promise<SlotAvailability> {
  const { data } = await apiClient.get<SlotAvailability>('/hospital/availability', {
    params: {
      ...params,
      specialty: params.specialty || undefined,
      specialist_id: params.specialist_id || undefined,
    },
  });
  return data;
}

export interface UnavailableDetail {
  code: 'specialist_unavailable' | 'no_specialist_available' | string;
  message: string;
  suggestions: SlotSuggestion[];
  alternatives: Array<{ id: string; name: string; specialty?: string | null }>;
}

/** Refus de réservation « spécialiste indisponible » renvoyé par l'API (409 structuré), sinon null. */
export function getUnavailableDetail(err: unknown): UnavailableDetail | null {
  const detail = (err as { response?: { status?: number; data?: { detail?: unknown } } })?.response;
  if (detail?.status !== 409) return null;
  const body = detail.data?.detail as Partial<UnavailableDetail> | undefined;
  return body && typeof body === 'object' && typeof body.message === 'string'
    ? { code: body.code ?? '', message: body.message, suggestions: body.suggestions ?? [], alternatives: body.alternatives ?? [] }
    : null;
}
