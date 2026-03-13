import { z } from 'zod';

export const loginSchema = z.object({
  email: z
    .string()
    .min(1, 'L\'email est requis')
    .email('Format d\'email invalide'),
  password: z
    .string()
    .min(1, 'Le mot de passe est requis')
    .min(6, 'Le mot de passe doit contenir au moins 6 caractères'),
  rememberMe: z.boolean().optional(),
});

export type LoginFormData = z.infer<typeof loginSchema>;

export const prescriptionSchema = z.object({
  medication: z.string().min(1, 'Le médicament est requis'),
  dosage: z.string().min(1, 'Le dosage est requis'),
  frequency: z.string().min(1, 'La fréquence est requise'),
  duration: z.string().min(1, 'La durée est requise'),
  instructions: z.string().optional(),
});

export type PrescriptionFormData = z.infer<typeof prescriptionSchema>;
