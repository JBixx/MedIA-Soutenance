import type { PaymentInput } from '@/services/api/billing';

const PHONE_RE = /^(?:\+?242)?0?[4-6]\d{7}$/;

/** Message d'erreur si la saisie de paiement est incomplète, sinon null. */
export function validatePaymentInput(input: PaymentInput): string | null {
  if (input.method === 'mtn_momo' || input.method === 'airtel_money') {
    const phone = (input.phone || '').replace(/[\s.()-]/g, '');
    if (!PHONE_RE.test(phone)) return 'Saisissez un numéro Mobile Money valide (ex. 06 123 45 67).';
  }
  return null;
}
