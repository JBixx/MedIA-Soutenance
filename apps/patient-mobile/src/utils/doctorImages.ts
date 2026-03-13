import { ImageSourcePropType } from 'react-native';

const DOCTOR_IMAGES: Record<string, ImageSourcePropType> = {
  '1': require('../../assets/docteur1.png'),
  '2': require('../../assets/docteur3.png'),
  '3': require('../../assets/medecin7.png'),
  '4': require('../../assets/medecin8.png'),
  '5': require('../../assets/medecin9.png'),
  '6': require('../../assets/medecin12.png'),
  '7': require('../../assets/docteur5.webp'),
  '8': require('../../assets/docteur4.webp'),
};

export const CARD_BG_COLORS = [
  '#FDE8E8',
  '#E0F2FE',
  '#FDE8E8',
  '#E8F5E9',
  '#FFF3E0',
  '#E0F2FE',
  '#FCE4EC',
  '#E8EAF6',
];

export function getDoctorImage(doctorId: string): ImageSourcePropType | null {
  return DOCTOR_IMAGES[doctorId] ?? null;
}

export function getCardBgColor(index: number): string {
  return CARD_BG_COLORS[index % CARD_BG_COLORS.length];
}
