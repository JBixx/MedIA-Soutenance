export interface User {
  id: string;
  firstName: string;
  lastName: string;
  fullName: string;
  email: string;
  phone: string;
  dateOfBirth: Date;
  gender: 'Male' | 'Female' | 'Other';
  bloodGroup: string;
  avatar: string;
  address: Address;
  emergencyContact: EmergencyContact;
  stats: UserStats;
}

export interface Address {
  street: string;
  city: string;
  state: string;
  zipCode: string;
  country: string;
}

export interface EmergencyContact {
  name: string;
  relation: string;
  phone: string;
  avatar?: string;
}

export interface UserStats {
  consultations: number;
  doctors: number;
  documents: number;
}

export interface Doctor {
  id: string;
  firstName: string;
  lastName: string;
  fullName: string;
  specialty: string;
  rating: number;
  yearsExperience: number;
  patientsCount: number;
  avatar: string;
  coverPhoto: string;
  isAvailable: boolean;
  bio: string;
  schedule: DaySchedule[];
  reviewsCount: number;
  price: number;
}

export interface DaySchedule {
  day: string;
  hours: string;
}

export interface Appointment {
  id: string;
  doctor: Doctor;
  date: Date;
  time: string;
  type: string;
  status: 'upcoming' | 'completed' | 'cancelled';
  requestStatus?: 'pending' | 'accepted' | 'rejected';
  roomId?: string;
  startsInMinutes: number | null;
  duration: number;
  notes: string;
}

export interface AISummary {
  patientId: string;
  summary: string;
  shortText: string;
  keyPoints: string[];
  confidence: number;
  generatedAt: Date;
  preDiagnosis: PreDiagnosis;
}

export interface PreDiagnosis {
  conditions: DiagnosisCondition[];
  severity: 'low' | 'medium' | 'high' | 'critical';
  recommendations: string[];
}

export interface DiagnosisCondition {
  name: string;
  probability: number;
}

export interface MedicalHistoryItem {
  id: string;
  title: string;
  description: string;
  date: Date;
  type: 'consultation' | 'emergency' | 'lab' | 'prescription';
  doctorName?: string;
}

export interface MedicalDocument {
  id: string;
  name: string;
  type: 'pdf' | 'image' | 'lab';
  size: number;
  date: Date;
  url: string;
}

export interface EmergencyStep {
  title: string;
  desc: string;
}

export interface Notification {
  id: string;
  title: string;
  message: string;
  date: Date;
  read: boolean;
  type: 'appointment' | 'emergency' | 'general';
}
