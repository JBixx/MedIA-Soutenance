import { type FormEvent, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Eye, FilePlus2, Loader2, Pill, Plus, Send, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/store/authStore';
import { useToast } from '@/components/ui/toast';
import { getApiErrorMessage } from '@/services/api/auth';
import { createPrescription, type Prescription, type PrescriptionItem } from '@/services/api/prescriptions';
import { PrescriptionDocument } from './PrescriptionDocument';
import { PrescriptionViewer } from './PrescriptionViewer';

const POSOLOGIES = ['1 comprimé matin et soir', '1 comprimé 3 fois par jour', '1 gélule le soir', '1 sachet par jour', 'Si douleur, max 3/jour'];
const DURATIONS = ['3 jours', '5 jours', '7 jours', '10 jours', '1 mois'];

const emptyItem = (): PrescriptionItem => ({ medication: '', dosage: '', posology: '', duration: '', instructions: '' });

const fieldClass =
  'h-10 w-full rounded-lg border border-[var(--border)] bg-[var(--bg-card)] px-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none transition focus:border-[var(--primary)] focus:ring-2 focus:ring-[rgb(var(--primary-rgb)/0.15)]';

interface Props {
  appointmentId: string;
  patientName: string;
  defaultEmail?: string | null;
  /** Mise en page étroite (panneau latéral de la visio). */
  compact?: boolean;
  onCreated?: (prescription: Prescription) => void;
}

/** Rédaction d'une ordonnance : envoyée à l'établissement (messagerie) et au patient (e-mail). */
export function PrescriptionComposer({ appointmentId, patientName, defaultEmail, compact, onCreated }: Props) {
  const { user } = useAuthStore();
  const { success, error: toastError, warning } = useToast();
  const [items, setItems] = useState<PrescriptionItem[]>([emptyItem()]);
  const [recommendations, setRecommendations] = useState('');
  const [ald, setAld] = useState(false);
  const [renewals, setRenewals] = useState(0);
  const [weight, setWeight] = useState('');
  const [email, setEmail] = useState(defaultEmail ?? '');
  const [sending, setSending] = useState(false);
  const [preview, setPreview] = useState(false);
  const [created, setCreated] = useState<Prescription | null>(null);

  const update = (index: number, patch: Partial<PrescriptionItem>) =>
    setItems((list) => list.map((item, i) => (i === index ? { ...item, ...patch } : item)));

  const filled = items.filter((item) => item.medication.trim().length >= 2);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!filled.length) {
      toastError('Ajoutez au moins un médicament.');
      return;
    }
    setSending(true);
    try {
      const prescription = await createPrescription({
        appointment_id: appointmentId,
        items: filled.map((item) => ({
          medication: item.medication.trim(),
          dosage: item.dosage?.trim() || undefined,
          posology: item.posology?.trim() || undefined,
          duration: item.duration?.trim() || undefined,
          instructions: item.instructions?.trim() || undefined,
        })),
        recommendations: recommendations.trim() || undefined,
        is_long_term_condition: ald,
        renewals,
        patient_weight: weight.trim() || undefined,
        patient_email: email.trim() || undefined,
        send_email: Boolean(email.trim()),
      });
      setCreated(prescription);
      setItems([emptyItem()]);
      setRecommendations('');
      setAld(false);
      setRenewals(0);
      success(`Ordonnance ${prescription.reference} envoyée à l’établissement.`);
      if (email.trim() && prescription.email_sent === false) {
        warning('L’e-mail au patient n’a pas pu partir : vous pourrez le renvoyer depuis l’ordonnance.', 8000);
      }
      onCreated?.(prescription);
    } catch (err) {
      toastError(getApiErrorMessage(err, 'L’ordonnance n’a pas pu être envoyée.'));
    } finally {
      setSending(false);
    }
  };

  const previewData = {
    prescriber: {
      name: user ? `Dr. ${user.firstName} ${user.lastName}` : 'Médecin',
      specialty: user?.specialty,
    },
    patient: { name: patientName, weight: weight || undefined },
    items: filled,
    recommendations: recommendations || undefined,
    isLongTermCondition: ald,
    renewals,
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className={cn('grid gap-3', !compact && 'sm:grid-cols-2')}>
        <label className="block space-y-1">
          <span className="text-xs font-semibold text-[var(--text-secondary)]">Patient</span>
          <input className={cn(fieldClass, 'bg-[var(--surface-muted)]')} value={patientName} disabled />
        </label>
        <label className="block space-y-1">
          <span className="text-xs font-semibold text-[var(--text-secondary)]">Poids (optionnel)</span>
          <input className={fieldClass} value={weight} maxLength={20} placeholder="72 kg" onChange={(e) => setWeight(e.target.value)} />
        </label>
      </div>

      <div className="space-y-3">
        <AnimatePresence initial={false}>
          {items.map((item, index) => (
            <motion.div
              key={index}
              layout
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, height: 0 }}
              className="space-y-2 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)]/40 p-3"
            >
              <div className="flex items-center justify-between">
                <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[var(--primary)]">
                  <Pill className="h-3.5 w-3.5" /> Médicament {index + 1}
                </p>
                {items.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setItems((list) => list.filter((_, i) => i !== index))}
                    aria-label={`Retirer le médicament ${index + 1}`}
                    className="rounded-md p-1 text-[var(--text-muted)] hover:bg-[var(--bg-card)] hover:text-red-500"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
              <div className={cn('grid gap-2', compact ? 'grid-cols-[1.6fr_1fr]' : 'sm:grid-cols-[1.6fr_1fr]')}>
                <input
                  className={fieldClass}
                  value={item.medication}
                  maxLength={200}
                  placeholder="Nom du médicament *"
                  aria-label="Nom du médicament"
                  onChange={(e) => update(index, { medication: e.target.value })}
                />
                <input className={fieldClass} value={item.dosage} maxLength={100} placeholder="Dosage (500 mg)" aria-label="Dosage" onChange={(e) => update(index, { dosage: e.target.value })} />
              </div>
              <div className={cn('grid gap-2', compact ? 'grid-cols-[1.6fr_1fr]' : 'sm:grid-cols-[1.6fr_1fr]')}>
                <input
                  className={fieldClass}
                  value={item.posology}
                  maxLength={300}
                  placeholder="Posologie"
                  aria-label="Posologie"
                  list="rx-posologies"
                  onChange={(e) => update(index, { posology: e.target.value })}
                />
                <input
                  className={fieldClass}
                  value={item.duration}
                  maxLength={100}
                  placeholder="Durée"
                  aria-label="Durée"
                  list="rx-durations"
                  onChange={(e) => update(index, { duration: e.target.value })}
                />
              </div>
              <input
                className={fieldClass}
                value={item.instructions}
                maxLength={300}
                placeholder="Consignes (au cours du repas…)"
                aria-label="Consignes"
                onChange={(e) => update(index, { instructions: e.target.value })}
              />
            </motion.div>
          ))}
        </AnimatePresence>
        {items.length < 20 && (
          <button
            type="button"
            onClick={() => setItems((list) => [...list, emptyItem()])}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-[var(--primary)]/50 py-2 text-sm font-medium text-[var(--primary)] transition-colors hover:bg-[var(--primary-light)]"
          >
            <Plus className="h-4 w-4" /> Ajouter un médicament
          </button>
        )}
        <datalist id="rx-posologies">
          {POSOLOGIES.map((value) => (
            <option key={value} value={value} />
          ))}
        </datalist>
        <datalist id="rx-durations">
          {DURATIONS.map((value) => (
            <option key={value} value={value} />
          ))}
        </datalist>
      </div>

      <label className="block space-y-1">
        <span className="text-xs font-semibold text-[var(--text-secondary)]">Recommandations</span>
        <textarea
          className={cn(fieldClass, 'h-auto min-h-[72px] py-2')}
          value={recommendations}
          maxLength={3000}
          placeholder="Repos, hydratation, contrôle dans 7 jours…"
          onChange={(e) => setRecommendations(e.target.value)}
        />
      </label>

      <div className={cn('grid gap-3', !compact && 'sm:grid-cols-2')}>
        <label className="flex items-center gap-2 text-sm text-[var(--text-primary)]">
          <input type="checkbox" checked={ald} onChange={(e) => setAld(e.target.checked)} className="h-4 w-4 accent-[var(--primary)]" />
          Affection de Longue Durée (ALD)
        </label>
        <label className="flex items-center gap-2 text-sm text-[var(--text-primary)]">
          Renouvellements
          <input
            type="number"
            min={0}
            max={12}
            value={renewals}
            onChange={(e) => setRenewals(Math.max(0, Math.min(12, Number(e.target.value) || 0)))}
            className={cn(fieldClass, 'h-9 w-20')}
          />
        </label>
      </div>

      <label className="block space-y-1">
        <span className="text-xs font-semibold text-[var(--text-secondary)]">E-mail du patient (envoi de l’ordonnance)</span>
        <input type="email" className={fieldClass} value={email} placeholder="patient@exemple.cg" onChange={(e) => setEmail(e.target.value)} />
      </label>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setPreview(true)}
          className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl border border-[var(--border)] px-3 text-sm font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--surface-muted)]"
        >
          <Eye className="h-4 w-4" /> Aperçu
        </button>
        <button
          type="submit"
          disabled={sending || !filled.length}
          className="inline-flex h-10 flex-[2] items-center justify-center gap-1.5 rounded-xl bg-[var(--primary)] px-4 text-sm font-semibold text-white shadow-[0_8px_20px_-8px_rgb(var(--primary-rgb)/0.7)] transition-colors hover:bg-[var(--primary-dark)] disabled:opacity-50"
        >
          {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          Signer et envoyer
        </button>
      </div>
      <p className="text-[11px] text-[var(--text-muted)]">
        L’ordonnance est transmise à l’établissement dans la messagerie MedIA Care
        {email.trim() ? ' et envoyée au patient par e-mail' : ''}.
      </p>

      {created && (
        <button
          type="button"
          onClick={() => setPreview(true)}
          className="flex w-full items-center gap-2 rounded-xl bg-[var(--primary-light)] px-3 py-2 text-left text-sm text-[var(--primary)]"
        >
          <FilePlus2 className="h-4 w-4 shrink-0" /> Dernière ordonnance : {created.reference} — voir / imprimer
        </button>
      )}

      {preview &&
        (created && !filled.length ? (
          <PrescriptionViewer prescription={created} onClose={() => setPreview(false)} />
        ) : (
          <div className="fixed inset-0 z-[130] flex items-start justify-center overflow-y-auto bg-[#0B1220]/60 p-3 backdrop-blur-sm sm:p-8" onClick={() => setPreview(false)}>
            <div className="w-full max-w-3xl" onClick={(e) => e.stopPropagation()}>
              <p className="mb-3 text-center text-sm font-medium text-white">Aperçu — l’ordonnance n’est pas encore envoyée</p>
              <PrescriptionDocument data={previewData} />
            </div>
          </div>
        ))}
    </form>
  );
}
