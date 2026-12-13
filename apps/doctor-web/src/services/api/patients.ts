import apiClient from '@/services/api/client';
import type { Patient } from '@/types';

export interface ApiPatient {
  id: string;
  first_name: string;
  last_name: string;
  email?: string | null;
  phone?: string | null;
  gender?: string | null;
  age?: number | null;
  avatar?: string | null;
  address?: string | null;
  blood_group?: string | null;
  allergies?: string[] | null;
  chronic_conditions?: string[] | null;
  status: string;
  last_visit?: string | null;
  next_appointment?: string | null;
}

export interface PatientListResponse {
  patients: ApiPatient[];
  total: number;
  page: number;
  per_page: number;
}

export function mapApiPatient(api: ApiPatient): Patient {
  const gender = api.gender === 'F' || api.gender === 'female' ? 'F' : 'M';
  const status = api.status === 'urgent' || api.status === 'inactive' ? api.status : 'active';
  return {
    id: api.id,
    firstName: api.first_name,
    lastName: api.last_name,
    age: api.age ?? 0,
    gender,
    avatar: api.avatar || '',
    email: api.email || '',
    phone: api.phone || '',
    address: api.address || '',
    bloodGroup: api.blood_group || '',
    allergies: api.allergies || [],
    chronicConditions: api.chronic_conditions || [],
    currentMedications: [],
    lastVisit: api.last_visit || new Date().toISOString(),
    nextAppointment: api.next_appointment ?? null,
    status,
    emergencyContact: { name: '', phone: '', relation: '' },
    vitalSigns: {
      bloodPressure: '',
      heartRate: 0,
      temperature: 0,
      weight: 0,
      oxygenSaturation: 0,
    },
    insuranceNumber: '',
  };
}

export async function fetchDoctorPatients(search?: string, status?: string): Promise<Patient[]> {
  const { data } = await apiClient.get<PatientListResponse>('/patients', {
    params: {
      per_page: 100,
      search: search || undefined,
      status: status && status !== 'all' ? status : undefined,
    },
  });
  return (data.patients || []).map(mapApiPatient);
}

export async function fetchDoctorPatient(id: string): Promise<Patient> {
  const { data } = await apiClient.get<ApiPatient>(`/patients/${id}`);
  return mapApiPatient(data);
}
