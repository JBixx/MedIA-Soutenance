export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: 'doctor' | 'admin' | 'hospital';
  specialty?: string;
  avatar?: string;
  phone?: string;
  hospital?: string;
  mustChangePassword?: boolean;
  /** Contrat de collaboration : none (à fournir) | submitted | approved | rejected (à renvoyer). */
  contractStatus?: 'none' | 'submitted' | 'approved' | 'rejected';
}

export interface Patient {
  id: string;
  firstName: string;
  lastName: string;
  age: number;
  gender: 'M' | 'F';
  avatar: string;
  email: string;
  phone: string;
  address: string;
  bloodGroup: string;
  allergies: string[];
  chronicConditions: string[];
  currentMedications: Medication[];
  lastVisit: string;
  nextAppointment: string | null;
  status: 'active' | 'urgent' | 'inactive';
  emergencyContact: {
    name: string;
    phone: string;
    relation: string;
  };
  vitalSigns: VitalSigns;
  insuranceNumber: string;
}

export interface VitalSigns {
  bloodPressure: string;
  heartRate: number;
  temperature: number;
  weight: number;
  oxygenSaturation: number;
}

export interface Medication {
  name: string;
  dosage: string;
  frequency: string;
  startDate: string;
  prescribedBy: string;
}

export interface Consultation {
  id: string;
  patientId: string;
  patientName: string;
  patientAvatar: string;
  doctorId: string;
  date: string;
  time: string;
  duration: number;
  type: 'general' | 'followup' | 'urgent' | 'specialist';
  status: 'scheduled' | 'confirmed' | 'in_progress' | 'completed' | 'cancelled';
  notes: string;
  prescriptions: Prescription[];
  aiSummary: string | null;
}

export interface Prescription {
  id: string;
  medication: string;
  dosage: string;
  frequency: string;
  duration: string;
  instructions: string;
}

export interface Emergency {
  id: string;
  patient: Patient;
  severity: 'critical' | 'urgent' | 'moderate';
  complaint: string;
  vitalSigns: VitalSigns;
  aiSuggestion: string | null;
  confidence: number | null;
  status: 'pending' | 'assigned' | 'in_progress' | 'resolved';
  assignedTo: string | null;
  createdAt: string;
  timeline: EmergencyEvent[];
}

export interface EmergencyEvent {
  time: string;
  action: string;
  by: string;
}

export interface Notification {
  id: string;
  type: 'consultation' | 'emergency' | 'system' | 'patient';
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export interface Doctor {
  id: string;
  firstName: string;
  lastName: string;
  specialty: string;
  avatar: string;
  rating: number;
  experience: number;
  available: boolean;
  consultations: number;
}

export interface DashboardStats {
  patientsToday: number;
  patientsTodayChange: number;
  consultationsWeek: number;
  consultationsWeekChange: number;
  emergenciesMonth: number;
  emergenciesMonthChange: number;
  satisfactionRate: number;
  satisfactionRateChange: number;
}

export interface ConsultationChartData {
  day: string;
  consultations: number;
  urgent: number;
}

export interface ActivityChartData {
  hour: string;
  count: number;
}

export interface MedicalRecord {
  id: string;
  date: string;
  type: 'consultation' | 'emergency' | 'hospitalization' | 'exam';
  title: string;
  doctor: string;
  notes: string;
}

export interface Document {
  id: string;
  name: string;
  type: 'prescription' | 'lab_result' | 'imaging' | 'other';
  date: string;
  size: string;
}

export interface LabResult {
  id: string;
  date: string;
  type: string;
  value: string;
  reference: string;
  status: 'normal' | 'abnormal';
}
