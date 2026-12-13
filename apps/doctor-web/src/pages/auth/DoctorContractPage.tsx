import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { format, parseISO } from 'date-fns';
import { fr } from 'date-fns/locale';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Download,
  FileSignature,
  FileText,
  HeartPulse,
  Loader2,
  LogOut,
  Printer,
  UploadCloud,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/toast';
import { cn } from '@/lib/utils';
import { ROUTES } from '@/constants/routes';
import { ContractDocument } from '@/components/contract/ContractDocument';
import { launchConfetti } from '@/components/common/Celebration';
import { getApiErrorMessage } from '@/services/api/auth';
import {
  CONTRACT_ACCEPT,
  fetchMyContract,
  openMyContractFile,
  uploadMyContract,
  type ContractInfo,
} from '@/services/api/contracts';
import { useAuthStore } from '@/store/authStore';

const MAX_MB = 5;
const STEPS = ['Compte validé', 'Mot de passe', 'Contrat signé', 'Vérification'];

function formatSize(bytes: number) {
  return bytes > 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} Mo` : `${Math.max(1, Math.round(bytes / 1024))} Ko`;
}

function safeDate(value?: string | null) {
  if (!value) return '';
  try {
    return format(parseISO(value), "d MMMM yyyy 'à' HH:mm", { locale: fr });
  } catch {
    return value;
  }
}

export function DoctorContractPage() {
  const navigate = useNavigate();
  const { success, error } = useToast();
  const { user, logout, updateUser } = useAuthStore();
  const [info, setInfo] = useState<ContractInfo | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [replacing, setReplacing] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const load = useCallback(async () => {
    try {
      const data = await fetchMyContract();
      setInfo(data);
      setLoadError(null);
      if (user?.contractStatus !== data.status) updateUser({ contractStatus: data.status });
    } catch (err) {
      setLoadError(getApiErrorMessage(err, 'Impossible de charger votre contrat.'));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const pick = (candidate?: File | null) => {
    if (!candidate) return;
    const ext = candidate.name.split('.').pop()?.toLowerCase() ?? '';
    if (!['pdf', 'jpg', 'jpeg', 'png'].includes(ext)) {
      error('Format non supporté : déposez un PDF, JPG ou PNG.');
      return;
    }
    if (candidate.size > MAX_MB * 1024 * 1024) {
      error(`Le fichier dépasse ${MAX_MB} Mo.`);
      return;
    }
    setFile(candidate);
  };

  const submit = async () => {
    if (!file) return;
    setProgress(0);
    try {
      const data = await uploadMyContract(file, setProgress);
      setInfo(data);
      setFile(null);
      setReplacing(false);
      updateUser({ contractStatus: data.status });
      success('Contrat envoyé à l’équipe MedIA Care.');
      launchConfetti('doctor');
    } catch (err) {
      error(getApiErrorMessage(err, 'Envoi impossible. Réessayez.'));
    } finally {
      setProgress(null);
    }
  };

  const downloadMine = async () => {
    try {
      await openMyContractFile();
    } catch (err) {
      error(getApiErrorMessage(err, 'Téléchargement impossible.'));
    }
  };

  const status = info?.status ?? user?.contractStatus ?? 'none';
  const done = status === 'submitted' || status === 'approved';
  const currentStep = status === 'approved' ? 4 : status === 'submitted' ? 3 : 2;
  const showUpload = !done || replacing;

  return (
    <div className="min-h-screen bg-[var(--bg-main)]">
      {/* Barre supérieure */}
      <header className="print-hidden sticky top-0 z-20 border-b border-[var(--border)] bg-[var(--bg-card)]/95 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--primary)] text-white">
              <HeartPulse className="h-4 w-4" />
            </span>
            <span className="text-sm font-semibold text-[var(--text-primary)]">MedIA Care</span>
            <span className="hidden text-sm text-[var(--text-muted)] sm:inline">· Accueil du médecin</span>
          </div>
          <Button
            variant="ghost"
            size="sm"
            className="gap-1.5 text-[var(--text-secondary)]"
            onClick={() => {
              logout();
              navigate(ROUTES.LOGIN, { replace: true });
            }}
          >
            <LogOut className="h-4 w-4" />
            Déconnexion
          </Button>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:py-8">
        {/* Titre + étapes */}
        <div className="print-hidden">
          <h1 className="text-[22px] font-semibold text-[var(--text-primary)]">
            Bienvenue{user?.lastName ? `, Dr ${user.lastName}` : ''} 👋
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-[var(--text-secondary)]">
            Dernière étape avant de recevoir vos premières demandes : signez votre contrat de collaboration et déposez-le ici.
          </p>
          <ol className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {STEPS.map((label, index) => {
              const step = index + 1;
              const complete = step < currentStep || (step === 4 && status === 'approved');
              const active = step === currentStep && !complete;
              return (
                <li
                  key={label}
                  className={cn(
                    'flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium',
                    complete && 'border-[var(--primary-border)] bg-[var(--primary-light)] text-[var(--primary)]',
                    active && 'border-[var(--primary)] bg-[var(--bg-card)] text-[var(--text-primary)] shadow-sm',
                    !complete && !active && 'border-[var(--border)] bg-[var(--bg-card)] text-[var(--text-muted)]'
                  )}
                >
                  <span
                    className={cn(
                      'inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold',
                      complete ? 'bg-[var(--primary)] text-white' : active ? 'bg-[var(--primary)] text-white' : 'bg-[var(--surface-muted)]'
                    )}
                  >
                    {complete ? <Check className="h-3.5 w-3.5" /> : step}
                  </span>
                  <span className="truncate">{label}</span>
                </li>
              );
            })}
          </ol>
        </div>

        {loadError && (
          <div className="print-hidden mt-5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            <span>{loadError}</span>
            <Button size="sm" variant="outline" onClick={() => void load()}>
              Réessayer
            </Button>
          </div>
        )}

        <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
          {/* Contrat */}
          <section className="min-w-0">
            <div className="print-hidden mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
                <FileText className="h-4 w-4 text-[var(--primary)]" />
                Votre contrat pré-rempli
              </h2>
              <Button size="sm" variant="outline" className="gap-1.5" onClick={() => window.print()} disabled={!info}>
                <Printer className="h-4 w-4" />
                Imprimer / enregistrer en PDF
              </Button>
            </div>
            <div className="print-root overflow-hidden rounded-2xl border border-[var(--border)] bg-[#e9edf3] p-2 sm:p-6 print:border-0 print:bg-transparent print:p-0">
              {info ? (
                <ContractDocument info={info} />
              ) : (
                <div className="flex h-[480px] items-center justify-center text-sm text-[var(--text-secondary)]">
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Préparation du contrat…
                </div>
              )}
            </div>
          </section>

          {/* Dépôt */}
          <aside className="print-hidden space-y-4 lg:sticky lg:top-20 lg:self-start">
            {status === 'rejected' && info?.note && (
              <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-900/40 dark:bg-amber-950/30 dark:text-amber-100">
                <p className="flex items-center gap-2 font-semibold">
                  <AlertTriangle className="h-4 w-4" />
                  Nouveau dépôt demandé
                </p>
                <p className="mt-1">{info.note}</p>
              </div>
            )}

            {done && !replacing && info && (
              <div className="preclinic-card p-5">
                <span
                  className={cn(
                    'inline-flex h-11 w-11 items-center justify-center rounded-2xl',
                    status === 'approved' ? 'bg-[var(--tone-green-bg)] text-[var(--tone-green-fg)]' : 'bg-[var(--primary-light)] text-[var(--primary)]'
                  )}
                >
                  {status === 'approved' ? <CheckCircle2 className="h-5 w-5" /> : <Clock className="h-5 w-5" />}
                </span>
                <h2 className="mt-3 text-base font-semibold text-[var(--text-primary)]">
                  {status === 'approved' ? 'Contrat validé' : 'Contrat bien reçu'}
                </h2>
                <p className="mt-1 text-sm text-[var(--text-secondary)]">
                  {status === 'approved'
                    ? 'Votre compte est entièrement actif. Bonnes téléconsultations !'
                    : `Envoyé le ${safeDate(info.submitted_at)}. L’équipe MedIA Care le vérifie sous 48 h ; vous serez prévenu par e-mail. Vous pouvez dès maintenant découvrir votre espace.`}
                </p>
                <div className="mt-4 flex flex-col gap-2">
                  <Button className="gap-1.5 bg-[var(--primary)] hover:bg-[var(--primary-dark)]" onClick={() => navigate(ROUTES.DASHBOARD, { replace: true })}>
                    Accéder à mon espace
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                  <Button variant="outline" className="gap-1.5" onClick={() => void downloadMine()}>
                    <Download className="h-4 w-4" />
                    Télécharger mon contrat déposé
                  </Button>
                  {status === 'submitted' && (
                    <button type="button" className="text-xs font-medium text-[var(--primary)] hover:underline" onClick={() => setReplacing(true)}>
                      Remplacer le fichier envoyé
                    </button>
                  )}
                </div>
              </div>
            )}

            {showUpload && (
              <div className="preclinic-card p-5">
                <div className="flex items-center justify-between">
                  <h2 className="flex items-center gap-2 text-base font-semibold text-[var(--text-primary)]">
                    <FileSignature className="h-4 w-4 text-[var(--primary)]" />
                    Déposer le contrat signé
                  </h2>
                  {replacing && (
                    <button type="button" aria-label="Annuler" onClick={() => setReplacing(false)} className="rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--surface-muted)]">
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>
                <ol className="mt-3 space-y-1.5 text-xs text-[var(--text-secondary)]">
                  {[
                    'Imprimez le contrat (ou enregistrez-le en PDF).',
                    'Paraphez chaque page, datez et signez avec la mention « Lu et approuvé ».',
                    'Scannez-le ou prenez-le en photo, bien lisible.',
                    'Déposez le fichier ci-dessous.',
                  ].map((line, i) => (
                    <li key={line} className="flex gap-2">
                      <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[var(--primary-light)] text-[10px] font-semibold text-[var(--primary)]">
                        {i + 1}
                      </span>
                      {line}
                    </li>
                  ))}
                </ol>

                <button
                  type="button"
                  onClick={() => inputRef.current?.click()}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragging(true);
                  }}
                  onDragLeave={() => setDragging(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragging(false);
                    pick(e.dataTransfer.files?.[0]);
                  }}
                  className={cn(
                    'mt-4 flex w-full flex-col items-center rounded-2xl border-2 border-dashed px-4 py-7 text-center transition-colors',
                    dragging
                      ? 'border-[var(--primary)] bg-[var(--primary-light)]'
                      : 'border-[var(--border)] hover:border-[var(--primary-border)] hover:bg-[var(--surface-muted)]'
                  )}
                >
                  <UploadCloud className="h-8 w-8 text-[var(--primary)]" />
                  <span className="mt-2 text-sm font-medium text-[var(--text-primary)]">Glissez votre fichier ici</span>
                  <span className="text-xs text-[var(--text-secondary)]">ou cliquez pour parcourir · PDF, JPG, PNG · {MAX_MB} Mo max.</span>
                </button>
                <input
                  ref={inputRef}
                  type="file"
                  accept={CONTRACT_ACCEPT}
                  className="hidden"
                  onChange={(e) => {
                    pick(e.target.files?.[0]);
                    e.target.value = '';
                  }}
                />

                {file && (
                  <div className="mt-3 flex items-center gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2.5">
                    <FileText className="h-5 w-5 shrink-0 text-[var(--primary)]" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-[var(--text-primary)]">{file.name}</p>
                      <p className="text-xs text-[var(--text-secondary)]">{formatSize(file.size)}</p>
                    </div>
                    {progress === null && (
                      <button type="button" aria-label="Retirer le fichier" onClick={() => setFile(null)} className="rounded-lg p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)]">
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                )}
                {progress !== null && (
                  <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[var(--surface-muted)]">
                    <div className="h-full rounded-full bg-[var(--primary)] transition-[width]" style={{ width: `${progress}%` }} />
                  </div>
                )}

                <Button
                  className="mt-4 w-full gap-1.5 bg-[var(--primary)] hover:bg-[var(--primary-dark)]"
                  disabled={!file || progress !== null}
                  onClick={() => void submit()}
                >
                  {progress !== null ? <Loader2 className="h-4 w-4 animate-spin" /> : <UploadCloud className="h-4 w-4" />}
                  {progress !== null ? `Envoi… ${progress} %` : 'Envoyer mon contrat signé'}
                </Button>
                <p className="mt-2 text-center text-[11px] text-[var(--text-muted)]">
                  Document transmis de façon sécurisée, consultable uniquement par l’administration.
                </p>
              </div>
            )}
          </aside>
        </div>
      </main>
    </div>
  );
}

export default DoctorContractPage;
