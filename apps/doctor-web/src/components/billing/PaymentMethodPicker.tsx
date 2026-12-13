import { CreditCard, FileText, Lock, Smartphone } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { PaymentInput, PaymentMethod } from '@/services/api/billing';

const METHODS: Array<{
  id: PaymentMethod;
  title: string;
  description: string;
  icon: LucideIcon;
  tone: string;
}> = [
  { id: 'mtn_momo', title: 'MTN Mobile Money', description: 'Confirmation sur votre téléphone', icon: Smartphone, tone: 'bg-[#FFCC00] text-[#1F2937]' },
  { id: 'airtel_money', title: 'Airtel Money', description: 'Confirmation sur votre téléphone', icon: Smartphone, tone: 'bg-[#E40000] text-white' },
  { id: 'card', title: 'Carte bancaire', description: 'Visa, Mastercard', icon: CreditCard, tone: 'bg-[#1A73E8] text-white' },
  { id: 'invoice', title: 'Facturation mensuelle', description: 'Réglé en fin de mois', icon: FileText, tone: 'bg-[var(--primary-light)] text-[var(--primary)]' },
];

interface Props {
  value: PaymentInput;
  onChange: (value: PaymentInput) => void;
  /** Masque la facturation mensuelle (ex. règlement d'une facture déjà en attente). */
  instantOnly?: boolean;
}

export function PaymentMethodPicker({ value, onChange, instantOnly }: Props) {
  const methods = instantOnly ? METHODS.filter((m) => m.id !== 'invoice') : METHODS;
  const needsPhone = value.method === 'mtn_momo' || value.method === 'airtel_money';

  return (
    <div className="space-y-4">
      <div role="radiogroup" aria-label="Moyen de paiement" className="grid gap-2.5 sm:grid-cols-2">
        {methods.map((method) => {
          const Icon = method.icon;
          const active = value.method === method.id;
          return (
            <button
              key={method.id}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => onChange({ method: method.id, phone: value.phone })}
              className={cn(
                'flex items-center gap-3 rounded-xl border p-3 text-left transition-all',
                active
                  ? 'border-[var(--primary)] bg-[var(--primary-light)] shadow-[0_0_0_1px_var(--primary)]'
                  : 'border-[var(--border)] bg-[var(--bg-card)] hover:border-[var(--primary)]/50'
              )}
            >
              <span className={cn('inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg', method.tone)}>
                <Icon className="h-5 w-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-[var(--text-primary)]">{method.title}</span>
                <span className="block text-xs text-[var(--text-secondary)]">{method.description}</span>
              </span>
              <span
                className={cn(
                  'h-4 w-4 shrink-0 rounded-full border-2',
                  active ? 'border-[var(--primary)] bg-[var(--primary)] shadow-[inset_0_0_0_2px_white]' : 'border-[#CBD5E1]'
                )}
              />
            </button>
          );
        })}
      </div>

      {needsPhone && (
        <label className="block space-y-1.5">
          <span className="text-sm font-medium text-[var(--text-primary)]">Numéro Mobile Money à débiter</span>
          <div className="flex h-11 items-center overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--bg-card)] focus-within:border-[var(--primary)] focus-within:ring-2 focus-within:ring-[var(--primary)]/15">
            <span className="border-r border-[var(--border)] px-3 text-sm text-[var(--text-secondary)]">+242</span>
            <input
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              placeholder="06 123 45 67"
              value={value.phone || ''}
              onChange={(e) => onChange({ ...value, phone: e.target.value })}
              className="h-full min-w-0 flex-1 bg-transparent px-3 text-sm text-[var(--text-primary)] outline-none"
            />
          </div>
        </label>
      )}

      {value.method === 'card' && (
        <p className="rounded-lg bg-[var(--surface-muted)] px-3 py-2 text-xs text-[var(--text-secondary)]">
          Vous serez redirigé vers la page sécurisée de la banque. Aucune donnée de carte n’est saisie ni conservée par
          MedIA Care.
        </p>
      )}

      <p className="flex items-start gap-2 text-[11px] text-[var(--text-muted)]">
        <Lock className="mt-0.5 h-3 w-3 shrink-0" />
        Mode démonstration : le paiement est simulé, aucun montant n’est réellement débité.
      </p>
    </div>
  );
}
