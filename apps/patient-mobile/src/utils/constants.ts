import { getApiBaseUrl } from './network';

export const APP_NAME = 'MedIA Care';
export const APP_VERSION = '1.0.0';

/**
 * URL de base de l'API - détectée automatiquement en dev.
 * En dev : utilise l'IP LAN du poste (ex: http://192.168.1.42:8000/api/v1)
 * En prod : utilise l'URL de production fixe.
 * Plus besoin de modifier manuellement l'IP ! 🎉
 */
export const API_BASE_URL = getApiBaseUrl();

export const TEST_CREDENTIALS = {
  email: 'patient@test.com',
  password: 'Patient123!',
};

export const SPECIALTIES = [
  'Tous',
  'Cardiologue',
  'Neurologue',
  'Dermatologue',
  'Pédiatre',
  'Orthopédiste',
  'Ophtalmologue',
  'Généraliste',
] as const;

export const EMERGENCY_STEPS: { title: string; desc: string }[] = [
  {
    title: 'Alerte Envoyée',
    desc: 'Votre demande d\'urgence est envoyée à l\'équipe médicale la plus proche.',
  },
  {
    title: 'Équipe Dépêchée',
    desc: 'Une équipe médicale d\'urgence est envoyée à votre emplacement.',
  },
  {
    title: 'Contacts Prévenus',
    desc: 'Vos contacts d\'urgence sont immédiatement prévenus.',
  },
  {
    title: 'Médecin en Ligne',
    desc: 'Un médecin disponible vous rappellera sous 60 secondes.',
  },
];

export const ONBOARDING_SLIDES = [
  {
    id: '1',
    title: 'Des Soins Exceptionnels\nÀ Proximité.',
    subtitle: 'Consultez les meilleurs médecins depuis votre mobile',
    gradientColors: ['#1A56DB', '#2563EB', '#1E40AF'] as const,
    icon: 'video' as const,
  },
  {
    id: '2',
    title: 'Intelligence Artificielle\nÀ Votre Service',
    subtitle: 'Obtenez un résumé médical intelligent avant chaque consultation',
    gradientColors: ['#4F46E5', '#2563EB', '#1A56DB'] as const,
    icon: 'cpu' as const,
  },
  {
    id: '3',
    title: 'Urgences 24/7\nDisponibles',
    subtitle: "Assistance médicale d'urgence à tout moment",
    gradientColors: ['#DC2626', '#1A56DB', '#2563EB'] as const,
    icon: 'alert-circle' as const,
  },
];
