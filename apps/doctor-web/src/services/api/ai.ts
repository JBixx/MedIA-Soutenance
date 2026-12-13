import apiClient from '@/services/api/client';

export interface AIHypothesis {
  condition: string;
  probability: number;
  rationale: string[];
  specialty?: string | null;
}

export interface AIInfluentialFactor {
  label: string;
  value: string;
  contribution: number;
  effect: 'augmente' | 'diminue';
}

export interface AIPrediction {
  triage_level: 1 | 2 | 3 | 4 | 5;
  triage_label: string;
  risk_score: number;
  suggested_priority: 'low' | 'medium' | 'high' | 'critical';
  hypotheses: AIHypothesis[];
  red_flags: string[];
  recommended_exams: string[];
  vitals_alerts: string[];
  summary: string;
  confidence: 'faible' | 'moyenne' | 'élevée';
  model: string;
  simulated: boolean;
  disclaimer: string;
  /** Champs renseignés par le modèle entraîné (absents en simulation). */
  uncertain?: boolean | null;
  model_status?: string | null;
  influential_factors?: AIInfluentialFactor[];
  input_signals?: string[];
  assumptions?: string[];
}

export interface ClinicalCaseInput {
  symptoms: string;
  observations?: string;
  specialty?: string;
  priority?: string;
  age?: number;
  gender?: string;
  allergies?: string;
  chronic_conditions?: string;
  current_medications?: string;
  vitals?: {
    blood_pressure?: string;
    heart_rate?: string;
    temperature?: string;
    oxygen_saturation?: string;
    respiratory_rate?: string;
  };
  exams?: string;
  symptom_duration_days?: number;
  zone?: 'urbaine' | 'rurale' | 'lacustre' | 'montagneuse';
}

export interface AssistantReply {
  reply: string;
  simulated: boolean;
  suggestions: string[];
}

export async function predictCase(input: ClinicalCaseInput): Promise<AIPrediction> {
  const { data } = await apiClient.post<AIPrediction>('/ai/predict', input);
  return data;
}

export async function fetchAppointmentAnalysis(appointmentId: string): Promise<AIPrediction> {
  const { data } = await apiClient.get<AIPrediction>(`/ai/appointments/${appointmentId}/analysis`);
  return data;
}

export async function reanalyseAppointment(appointmentId: string): Promise<AIPrediction> {
  const { data } = await apiClient.post<AIPrediction>(`/ai/appointments/${appointmentId}/analysis`);
  return data;
}

/** Réveille l'API du modèle IA en arrière-plan (hébergement en veille) ; sans effet si déjà active. */
export async function warmUpAI(): Promise<void> {
  try {
    await apiClient.post('/ai/warmup');
  } catch {
    // Facultatif : la pré-analyse retombe de toute façon sur la simulation si le modèle ne répond pas.
  }
}

export async function askAssistant(message: string): Promise<AssistantReply> {
  const { data } = await apiClient.post<AssistantReply>('/ai/assistant', { message });
  return data;
}
