import { type FormEvent, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { CheckCircle2, Loader2, Mail, Printer, Send, X } from 'lucide-react';
import { useToast } from '@/components/ui/toast';
import { getApiErrorMessage } from '@/services/api/auth';
import { emailPrescription, fetchPrescription, type Prescription } from '@/services/api/prescriptions';
import { PrescriptionDocument, type PrescriptionDocumentData } from './PrescriptionDocument';

export function toDocumentData(p: Prescription): PrescriptionDocumentData {
  return {
    reference: p.reference,
    createdAt: p.created_at,
    prescriber: p.prescriber,
    facility: p.facility,
    patient: { name: p.patient_name, age: p.patient_age, gender: p.patient_gender, weight: p.patient_weight },
    items: p.items,
    recommendations: p.recommendations,
    isLongTermCondition: p.is_long_term_condition,
    renewals: p.renewals,
  };
}

interface Props {
  /** Ordonnance déjà chargée, ou identifiant à charger. */
  prescription?: Prescription;
  prescriptionId?: string;
  onClose: () => void;
}

/** Affiche une ordonnance, permet de l'imprimer (ou PDF) et de l'envoyer par e-mail au patient. */
export function PrescriptionViewer({ prescription: initial, prescriptionId, onClose }: Props) {
  const { success, error: toastError } = useToast();
  const [prescription, setPrescription] = useState<Prescription | null>(initial ?? null);
  const [email, setEmail] = useState(initial?.patient_email ?? '');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (initial || !prescriptionId) return undefined;
    let active = true;
    fetchPrescription(prescriptionId)
      .then((data) => {
        if (!active) return;
        setPrescription(data);
        setEmail(data.patient_email ?? '');
      })
      .catch((err) => toastError(getApiErrorMessage(err, 'Ordonnance introuvable.')));
    return () => {
      active = false;
    };
  }, [initial, prescriptionId, toastError]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const send = async (event: FormEvent) => {
    event.preventDefault();
    if (!prescription || !email.trim()) return;
    setSending(true);
    try {
      const updated = await emailPrescription(prescription.id, email.trim());
      setPrescription(updated);
      success(`Ordonnance envoyée à ${email.trim()}.`);
    } catch (err) {
      toastError(getApiErrorMessage(err, 'Envoi impossible.'));
    } finally {
      setSending(false);
    }
  };

  // Portail : la fenêtre est rendue à la racine du document, ce qui permet d'imprimer uniquement l'ordonnance.
  return createPortal(
    <div className="fixed inset-0 z-[130] flex items-start justify-center overflow-y-auto bg-[#0B1220]/60 p-3 backdrop-blur-sm sm:p-8" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Ordonnance"
        className="w-full max-w-3xl space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="print-hidden flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[var(--bg-card)] px-4 py-3 shadow-lg">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-[var(--text-primary)]">
              Ordonnance {prescription?.reference ?? ''}
            </p>
            {prescription && (
              <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--text-secondary)]">
                <span className="inline-flex items-center gap-1">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[var(--primary)]" /> Transmise à l’établissement
                </span>
                {prescription.emailed_at && (
                  <span className="inline-flex items-center gap-1">
                    <Mail className="h-3.5 w-3.5 text-[var(--primary)]" /> Envoyée à {prescription.patient_email}
                  </span>
                )}
              </p>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              disabled={!prescription}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[var(--primary)] px-3 text-sm font-semibold text-white transition-colors hover:bg-[var(--primary-dark)] disabled:opacity-50"
            >
              <Printer className="h-4 w-4" /> Imprimer / PDF
            </button>
            <button type="button" onClick={onClose} aria-label="Fermer" className="rounded-lg p-2 text-[var(--text-secondary)] hover:bg-[var(--surface-muted)]">
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {prescription ? (
          <div className="print-root">
            <PrescriptionDocument data={toDocumentData(prescription)} />
          </div>
        ) : (
          <div className="flex h-64 items-center justify-center rounded-2xl bg-[var(--bg-card)] text-sm text-[var(--text-secondary)]">
            <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Chargement de l’ordonnance…
          </div>
        )}

        {prescription && (
          <form onSubmit={send} className="print-hidden flex flex-wrap items-center gap-2 rounded-2xl bg-[var(--bg-card)] px-4 py-3 shadow-lg">
            <Mail className="h-4 w-4 text-[var(--text-secondary)]" />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="E-mail du patient"
              aria-label="E-mail du patient"
              className="h-10 min-w-0 flex-1 rounded-lg border border-[var(--border)] bg-[var(--bg-main)] px-3 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--primary)]"
            />
            <button
              type="submit"
              disabled={sending}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[var(--primary)] px-3 text-sm font-semibold text-[var(--primary)] transition-colors hover:bg-[var(--primary)] hover:text-white disabled:opacity-50"
            >
              {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              {prescription.emailed_at ? 'Renvoyer' : 'Envoyer au patient'}
            </button>
          </form>
        )}
      </div>
    </div>,
    document.body
  );
}
