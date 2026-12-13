import { useState } from 'react';
import { format, parseISO } from 'date-fns';
import { fr } from 'date-fns/locale';
import { CheckCircle2, Copy, Download, FileSignature, KeyRound, Loader2, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/toast';
import { cn } from '@/lib/utils';
import { getApiErrorMessage } from '@/services/api/auth';
import type { AdminDoctorCandidate } from '@/services/api/admin';
import {
  CONTRACT_STATUS_LABEL,
  openDoctorContractFile,
  reviewDoctorContract,
  type ContractStatus,
} from '@/services/api/contracts';

const TONE: Record<ContractStatus, string> = {
  none: 'bg-[var(--surface-muted)] text-[var(--text-secondary)]',
  submitted: 'bg-[#FFF6DC] text-[#B45309] dark:bg-[#3a3420] dark:text-[#F9C846]',
  approved: 'bg-[var(--tone-green-bg)] text-[var(--tone-green-fg)]',
  rejected: 'bg-[#FDECEC] text-[#C0392B] dark:bg-[#3a2020] dark:text-[#F19A9A]',
};

function when(value?: string | null) {
  if (!value) return '';
  try {
    return format(parseISO(value), "d MMM yyyy 'à' HH:mm", { locale: fr });
  } catch {
    return value;
  }
}

/** Identifiants à transmettre quand l'e-mail de validation n'a pas pu partir. */
export function CredentialsNotice({ doctor }: { doctor: AdminDoctorCandidate }) {
  const { success } = useToast();
  if (doctor.approval_email_sent !== false || !doctor.temporary_password) return null;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`Identifiant : ${doctor.email}\nMot de passe temporaire : ${doctor.temporary_password}`);
      success('Identifiants copiés');
    } catch {
      /* copie refusée par le navigateur */
    }
  };
  return (
    <section className="rounded-2xl border border-amber-300 bg-amber-50 p-5 text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-100">
      <p className="flex items-center gap-2 text-sm font-semibold">
        <KeyRound className="h-4 w-4" />
        L’e-mail d’identifiants n’a pas pu être envoyé
      </p>
      <p className="mt-1 text-sm">
        Transmettez ces identifiants au médecin par un canal sûr (ils ne seront plus affichés après avoir quitté cette page).
        Vérifiez aussi la configuration SMTP du serveur.
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-3 rounded-xl bg-white/70 px-3 py-2 font-mono text-sm dark:bg-black/20">
        <span>{doctor.email}</span>
        <span className="font-semibold">{doctor.temporary_password}</span>
        <Button size="sm" variant="outline" className="ml-auto gap-1" onClick={() => void copy()}>
          <Copy className="h-3.5 w-3.5" />
          Copier
        </Button>
      </div>
    </section>
  );
}

export function AdminContractPanel({
  doctor,
  onChange,
}: {
  doctor: AdminDoctorCandidate;
  onChange: (patch: Partial<AdminDoctorCandidate>) => void;
}) {
  const { success, error } = useToast();
  const [busy, setBusy] = useState<'download' | 'approve' | 'reject' | null>(null);
  const [rejecting, setRejecting] = useState(false);
  const [note, setNote] = useState('');
  const status = (doctor.contract_status ?? 'approved') as ContractStatus;
  const hasFile = status === 'submitted' || status === 'rejected' || (status === 'approved' && Boolean(doctor.contract_submitted_at));

  if (doctor.status !== 'validated') return null;

  const download = async () => {
    setBusy('download');
    try {
      await openDoctorContractFile(doctor.id);
    } catch (err) {
      error(getApiErrorMessage(err, 'Téléchargement impossible.'));
    } finally {
      setBusy(null);
    }
  };

  const review = async (decision: 'approved' | 'rejected') => {
    if (decision === 'rejected' && !note.trim()) {
      error('Précisez au médecin ce qui doit être corrigé.');
      return;
    }
    setBusy(decision === 'approved' ? 'approve' : 'reject');
    try {
      const info = await reviewDoctorContract(doctor.id, decision, note.trim() || undefined);
      onChange({ contract_status: info.status, contract_note: info.note, contract_reviewed_at: info.reviewed_at });
      setRejecting(false);
      setNote('');
      success(decision === 'approved' ? 'Contrat validé — le médecin est prévenu.' : 'Nouveau dépôt demandé au médecin.');
    } catch (err) {
      error(getApiErrorMessage(err, 'Action impossible.'));
    } finally {
      setBusy(null);
    }
  };

  return (
    <section className="preclinic-card rounded-[16px] p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--primary-light)] text-[var(--primary)]">
            <FileSignature className="h-5 w-5" />
          </span>
          <div>
            <h3 className="text-lg font-semibold tracking-tight text-[var(--text-primary)]">Contrat de collaboration</h3>
            <p className="text-sm text-[var(--text-secondary)]">
              {status === 'none' && 'En attente du dépôt par le médecin (après son changement de mot de passe).'}
              {status === 'submitted' && `Reçu le ${when(doctor.contract_submitted_at)} — à vérifier.`}
              {status === 'approved' && (doctor.contract_reviewed_at ? `Validé le ${when(doctor.contract_reviewed_at)}.` : 'Compte antérieur à la signature en ligne.')}
              {status === 'rejected' && `Nouveau dépôt demandé${doctor.contract_note ? ` : « ${doctor.contract_note} »` : '.'}`}
            </p>
          </div>
        </div>
        <span className={cn('rounded-full px-3 py-1 text-xs font-semibold', TONE[status])}>{CONTRACT_STATUS_LABEL[status]}</span>
      </div>

      {hasFile && (
        <div className="mt-4 flex flex-wrap gap-2">
          <Button variant="outline" className="gap-1.5" disabled={busy !== null} onClick={() => void download()}>
            {busy === 'download' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
            Télécharger le contrat signé
          </Button>
          {status === 'submitted' && !rejecting && (
            <>
              <Button className="gap-1.5 bg-[var(--primary)] hover:bg-[var(--primary-dark)]" disabled={busy !== null} onClick={() => void review('approved')}>
                {busy === 'approve' ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                Valider le contrat
              </Button>
              <Button variant="outline" className="gap-1.5 text-[#C0392B]" disabled={busy !== null} onClick={() => setRejecting(true)}>
                <RotateCcw className="h-4 w-4" />
                Demander un nouveau dépôt
              </Button>
            </>
          )}
        </div>
      )}

      {rejecting && (
        <div className="mt-4 space-y-2">
          <label htmlFor="contract-note" className="text-xs font-semibold text-[var(--text-secondary)]">
            Motif communiqué au médecin
          </label>
          <textarea
            id="contract-note"
            rows={3}
            value={note}
            maxLength={1000}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Ex. : signature manquante en page 2, document illisible…"
            className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg-card)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--primary)]"
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setRejecting(false)}>
              Annuler
            </Button>
            <Button className="gap-1.5 bg-[#C0392B] hover:bg-[#a93226]" disabled={busy !== null} onClick={() => void review('rejected')}>
              {busy === 'reject' && <Loader2 className="h-4 w-4 animate-spin" />}
              Envoyer la demande
            </Button>
          </div>
        </div>
      )}
    </section>
  );
}
