import { AISummary, MedicalHistoryItem, MedicalDocument } from '../types';

export const mockAISummary: AISummary = {
  patientId: '1',
  summary:
    'Patient de 38 ans avec antécédents de diabète type 2 bien contrôlé. Dernière consultation il y a 3 mois montrait une amélioration significative. Traitement actuel bien toléré sans effets secondaires rapportés. Suivi régulier recommandé.',
  shortText: 'Diabète type 2 bien contrôlé, traitement efficace, bon suivi.',
  keyPoints: [
    'Diabète type 2 sous contrôle stable',
    'Dernière HbA1c: 6.8% (amélioration)',
    'Allergie pénicilline - ATTENTION',
    'Traitement Metformine bien toléré',
    'Activité physique régulière recommandée',
  ],
  confidence: 87,
  generatedAt: new Date(),
  preDiagnosis: {
    conditions: [
      { name: 'Diabète Type 2', probability: 0.95 },
      { name: 'Hypertension légère', probability: 0.65 },
      { name: 'Cholestérol borderline', probability: 0.42 },
    ],
    severity: 'medium',
    recommendations: [
      'Maintenir suivi régulier tous les 3 mois',
      'Contrôle glycémie quotidien',
      'Activité physique modérée 30min/jour',
      'Régime alimentaire équilibré, faible en sucres',
    ],
  },
};

export const mockMedicalHistory: MedicalHistoryItem[] = [
  {
    id: '1',
    title: 'General Consultation',
    description: 'Annual checkup - all vitals normal. HbA1c improved to 6.8%.',
    date: new Date('2026-02-10'),
    type: 'consultation',
    doctorName: 'Dr. Hemsworth',
  },
  {
    id: '2',
    title: 'Emergency Visit',
    description: 'Acute allergic reaction to medication. Treated with antihistamines.',
    date: new Date('2026-01-15'),
    type: 'emergency',
    doctorName: 'Dr. Clington',
  },
  {
    id: '3',
    title: 'Blood Work Results',
    description: 'Complete blood count, metabolic panel, lipid profile. All within normal ranges.',
    date: new Date('2025-12-20'),
    type: 'lab',
  },
  {
    id: '4',
    title: 'Metformine Prescription',
    description: 'Renewed prescription for Metformine 500mg twice daily.',
    date: new Date('2025-12-10'),
    type: 'prescription',
    doctorName: 'Dr. Hemsworth',
  },
  {
    id: '5',
    title: 'Cardiology Follow-up',
    description: 'Heart rhythm normal. ECG shows no abnormalities. Continue monitoring.',
    date: new Date('2025-11-05'),
    type: 'consultation',
    doctorName: 'Dr. Brown',
  },
  {
    id: '6',
    title: 'Ophthalmology Screening',
    description: 'Annual diabetic eye screening. No retinopathy detected.',
    date: new Date('2025-10-15'),
    type: 'consultation',
    doctorName: 'Dr. Rodriguez',
  },
];

export const mockDocuments: MedicalDocument[] = [
  {
    id: '1',
    name: 'Blood Test Results',
    type: 'lab',
    size: 245760,
    date: new Date('2026-02-01'),
    url: '',
  },
  {
    id: '2',
    name: 'Prescription Feb 2026',
    type: 'pdf',
    size: 128000,
    date: new Date('2026-02-10'),
    url: '',
  },
  {
    id: '3',
    name: 'ECG Report',
    type: 'pdf',
    size: 512000,
    date: new Date('2025-11-05'),
    url: '',
  },
  {
    id: '4',
    name: 'X-Ray Chest',
    type: 'image',
    size: 1048576,
    date: new Date('2025-09-20'),
    url: '',
  },
  {
    id: '5',
    name: 'Insurance Card',
    type: 'image',
    size: 350000,
    date: new Date('2025-01-10'),
    url: '',
  },
  {
    id: '6',
    name: 'Vaccination Record',
    type: 'pdf',
    size: 98000,
    date: new Date('2025-06-15'),
    url: '',
  },
];
