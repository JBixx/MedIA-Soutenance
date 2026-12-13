import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  Check,
  HeartPulse,
  Loader2,
  Phone,
  ShieldAlert,
  UserRound,
  X,
} from 'lucide-react';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useToast } from '@/components/ui/toast';
import { getApiErrorMessage } from '@/services/api/auth';
import {
  createHospitalPatient,
  type CreateHospitalPatientPayload,
  type HospitalPatient,
} from '@/services/api/hospital';
import { selectClass, textareaClass } from './hospitalUi';

export interface NewPatientPrefill {
  first_name?: string;
  last_name?: string;
  date_of_birth?: string;
  phone?: string;
  insurance_number?: string;
}

interface Props {
  prefill?: NewPatientPrefill;
  onClose: () => void;
  onCreated: (patient: HospitalPatient) => void;
}

const STEPS = [
  { title: 'Identité', hint: 'Nom, naissance, sexe', icon: UserRound },
  { title: 'Coordonnées', hint: 'Téléphone & proche', icon: Phone },
  { title: 'Antécédents', hint: 'Allergies & traitements', icon: HeartPulse },
  { title: 'Constantes', hint: 'Mesures du jour', icon: Activity },
  { title: 'Vérification', hint: 'Confirmation', icon: Check },
] as const;

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

const inputClass =
  'h-11 w-full rounded-lg border border-[var(--border)] bg-[var(--bg-card)] px-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none transition focus:border-[var(--primary)] focus:ring-2 focus:ring-[var(--primary)]/15';
const areaClass = cn(textareaClass, 'min-h-[76px] rounded-lg');

const emptyForm = {
  first_name: '',
  last_name: '',
  date_of_birth: '',
  gender: '',
  insurance_number: '',
  blood_group: '',
  phone: '',
  address: '',
  emergency_name: '',
  emergency_phone: '',
  emergency_relation: '',
  allergies: '',
  chronic_conditions: '',
  current_medications: '',
  blood_pressure: '',
  heart_rate: '',
  temperature: '',
  oxygen_saturation: '',
  weight: '',
  height: '',
};

type FormState = typeof emptyForm;

function FieldLabel({ label, children, className, hint }: { label: string; children: ReactNode; className?: string; hint?: string }) {
  return (
    <label className={cn('block space-y-1.5', className)}>
      <span className="text-sm font-medium text-[var(--text-primary)]">{label}</span>
      {children}
      {hint && <span className="block text-xs text-[var(--text-secondary)]">{hint}</span>}
    </label>
  );
}

function Section({ icon, title, children }: { icon: ReactNode; title: string; children: ReactNode }) {
  return (
    <section className="rounded-xl border border-[var(--border)] bg-[var(--bg-card)] p-4 sm:p-5">
      <header className="mb-4 flex items-center gap-2">
        <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--primary-light)] text-[var(--primary)]">{icon}</span>
        <h3 className="text-base font-semibold text-[var(--primary)]">{title}</h3>
      </header>
      {children}
    </section>
  );
}

function ageFrom(dob: string) {
  if (!dob) return null;
  const birth = new Date(`${dob}T00:00:00`);
  const now = new Date();
  let age = now.getFullYear() - birth.getFullYear();
  if (now < new Date(now.getFullYear(), birth.getMonth(), birth.getDate())) age -= 1;
  return age;
}

/** Création d'un dossier patient en plusieurs étapes courtes (même ergonomie que « Nouvelle demande »). */
export function NewPatientWizard({ prefill, onClose, onCreated }: Props) {
  const { success, error: toastError } = useToast();
  const [step, setStep] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<FormState>({ ...emptyForm, ...prefill });
  const firstFieldRef = useRef<HTMLInputElement | null>(null);

  const set = (key: keyof FormState) => (value: string) => setForm((f) => ({ ...f, [key]: value }));
  const today = format(new Date(), 'yyyy-MM-dd');
  const age = ageFrom(form.date_of_birth);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  useEffect(() => {
    if (step === 0) firstFieldRef.current?.focus();
  }, [step]);

  const validationError = useMemo(() => {
    if (step === 0) {
      if (!form.first_name.trim() || !form.last_name.trim()) return 'Le prénom et le nom sont obligatoires.';
      if (form.date_of_birth && form.date_of_birth > today) return 'La date de naissance ne peut pas être dans le futur.';
    }
    if (step === 1) {
      const phoneOk = (v: string) => !v.trim() || /^[+\d][\d\s.-]{5,}$/.test(v.trim());
      if (!phoneOk(form.phone) || !phoneOk(form.emergency_phone)) return 'Numéro de téléphone invalide.';
    }
    if (step === 3) {
      const numberOk = (v: string, min: number, max: number) => !v.trim() || (Number(v.replace(',', '.')) >= min && Number(v.replace(',', '.')) <= max);
      if (!numberOk(form.temperature, 30, 45)) return 'Température hors plage (30–45 °C).';
      if (!numberOk(form.oxygen_saturation, 50, 100)) return 'SpO2 hors plage (50–100 %).';
      if (!numberOk(form.heart_rate, 20, 250)) return 'Fréquence cardiaque hors plage.';
      if (form.blood_pressure.trim() && !/^\d{2,3}\s*\/\s*\d{2,3}$/.test(form.blood_pressure.trim())) return 'Tension au format 120/80.';
    }
    return null;
  }, [step, form, today]);

  const go = (target: number) => {
    setDirection(target > step ? 1 : -1);
    setStep(target);
  };

  const next = () => {
    if (validationError) {
      toastError(validationError);
      return;
    }
    go(Math.min(step + 1, STEPS.length - 1));
  };

  const submit = async () => {
    setSaving(true);
    try {
      const vitals = {
        blood_pressure: form.blood_pressure.trim() || undefined,
        heart_rate: form.heart_rate.trim() || undefined,
        temperature: form.temperature.trim() || undefined,
        oxygen_saturation: form.oxygen_saturation.trim() || undefined,
        weight: form.weight.trim() || undefined,
        height: form.height.trim() || undefined,
      };
      const hasVitals = Object.values(vitals).some(Boolean);
      const payload: CreateHospitalPatientPayload = {
        first_name: form.first_name.trim(),
        last_name: form.last_name.trim(),
        phone: form.phone.trim() || undefined,
        gender: form.gender || undefined,
        date_of_birth: form.date_of_birth ? `${form.date_of_birth}T00:00:00` : undefined,
        blood_group: form.blood_group || undefined,
        allergies: form.allergies.trim() || undefined,
        chronic_conditions: form.chronic_conditions.trim() || undefined,
        current_medications: form.current_medications.trim() || undefined,
        address: form.address.trim() || undefined,
        insurance_number: form.insurance_number.trim() || undefined,
        emergency_contact: form.emergency_name.trim()
          ? {
              name: form.emergency_name.trim(),
              phone: form.emergency_phone.trim() || undefined,
              relation: form.emergency_relation.trim() || undefined,
            }
          : undefined,
        vital_signs: hasVitals ? vitals : undefined,
      };
      const created = await createHospitalPatient(payload);
      success('Dossier patient créé.');
      onCreated(created);
    } catch (err) {
      toastError(getApiErrorMessage(err, "Échec de l'enregistrement du dossier."));
    } finally {
      setSaving(false);
    }
  };

  const progress = ((step + 1) / STEPS.length) * 100;
  const isLast = step === STEPS.length - 1;

  const renderStep = () => {
    if (step === 0) {
      return (
        <Section icon={<UserRound className="h-4 w-4" />} title="Identité du patient">
          <div className="grid gap-4 sm:grid-cols-2">
            <FieldLabel label="Prénom *">
              <input ref={firstFieldRef} className={inputClass} value={form.first_name} maxLength={100} autoComplete="off" onChange={(e) => set('first_name')(e.target.value)} />
            </FieldLabel>
            <FieldLabel label="Nom *">
              <input className={inputClass} value={form.last_name} maxLength={100} autoComplete="off" onChange={(e) => set('last_name')(e.target.value)} />
            </FieldLabel>
            <FieldLabel label="Date de naissance" hint={age != null && age >= 0 ? `${age} an${age > 1 ? 's' : ''}` : undefined}>
              <input className={inputClass} type="date" max={today} value={form.date_of_birth} onChange={(e) => set('date_of_birth')(e.target.value)} />
            </FieldLabel>
            <div className="space-y-1.5">
              <span className="text-sm font-medium text-[var(--text-primary)]">Sexe</span>
              <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Sexe">
                {[
                  { id: 'F', label: 'Femme' },
                  { id: 'M', label: 'Homme' },
                  { id: '', label: 'Non précisé' },
                ].map((option) => (
                  <button
                    key={option.label}
                    type="button"
                    role="radio"
                    aria-checked={form.gender === option.id}
                    onClick={() => set('gender')(option.id)}
                    className={cn(
                      'h-11 rounded-lg border text-sm font-medium transition-colors',
                      form.gender === option.id
                        ? 'border-[var(--primary)] bg-[var(--primary-light)] text-[var(--primary)]'
                        : 'border-[var(--border)] text-[var(--text-secondary)] hover:border-[var(--primary)]/40'
                    )}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>
            <FieldLabel label="N° de dossier interne" hint="Laisser vide si l’établissement n’en attribue pas.">
              <input className={inputClass} value={form.insurance_number} maxLength={100} placeholder="HOP-2041" onChange={(e) => set('insurance_number')(e.target.value)} />
            </FieldLabel>
            <FieldLabel label="Groupe sanguin">
              <select className={cn(selectClass, 'h-11 rounded-lg')} value={form.blood_group} onChange={(e) => set('blood_group')(e.target.value)}>
                <option value="">Inconnu</option>
                {BLOOD_GROUPS.map((group) => (
                  <option key={group}>{group}</option>
                ))}
              </select>
            </FieldLabel>
          </div>
        </Section>
      );
    }
    if (step === 1) {
      return (
        <div className="space-y-4">
          <Section icon={<Phone className="h-4 w-4" />} title="Coordonnées">
            <div className="grid gap-4 sm:grid-cols-2">
              <FieldLabel label="Téléphone">
                <input className={inputClass} type="tel" value={form.phone} maxLength={30} placeholder="06 123 45 67" onChange={(e) => set('phone')(e.target.value)} />
              </FieldLabel>
              <FieldLabel label="Adresse">
                <input className={inputClass} value={form.address} maxLength={500} placeholder="Quartier, ville" onChange={(e) => set('address')(e.target.value)} />
              </FieldLabel>
            </div>
          </Section>
          <Section icon={<ShieldAlert className="h-4 w-4" />} title="Personne à prévenir">
            <div className="grid gap-4 sm:grid-cols-3">
              <FieldLabel label="Nom">
                <input className={inputClass} value={form.emergency_name} maxLength={100} onChange={(e) => set('emergency_name')(e.target.value)} />
              </FieldLabel>
              <FieldLabel label="Téléphone">
                <input className={inputClass} type="tel" value={form.emergency_phone} maxLength={30} onChange={(e) => set('emergency_phone')(e.target.value)} />
              </FieldLabel>
              <FieldLabel label="Lien">
                <input className={inputClass} value={form.emergency_relation} maxLength={50} placeholder="Parent, conjoint…" onChange={(e) => set('emergency_relation')(e.target.value)} />
              </FieldLabel>
            </div>
          </Section>
        </div>
      );
    }
    if (step === 2) {
      return (
        <Section icon={<HeartPulse className="h-4 w-4" />} title="Antécédents & traitements">
          <div className="grid gap-4 sm:grid-cols-2">
            <FieldLabel label="Allergies connues" hint="Séparées par des virgules.">
              <textarea className={areaClass} value={form.allergies} maxLength={1000} placeholder="Pénicilline, arachides…" onChange={(e) => set('allergies')(e.target.value)} />
            </FieldLabel>
            <FieldLabel label="Maladies chroniques / antécédents">
              <textarea className={areaClass} value={form.chronic_conditions} maxLength={1000} placeholder="HTA, diabète…" onChange={(e) => set('chronic_conditions')(e.target.value)} />
            </FieldLabel>
            <FieldLabel label="Traitements en cours" className="sm:col-span-2">
              <textarea className={areaClass} value={form.current_medications} maxLength={1000} placeholder="Médicaments et posologies" onChange={(e) => set('current_medications')(e.target.value)} />
            </FieldLabel>
          </div>
        </Section>
      );
    }
    if (step === 3) {
      return (
        <Section icon={<Activity className="h-4 w-4" />} title="Constantes du jour (optionnel)">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {(
              [
                ['blood_pressure', 'TA (mmHg)', '120/80'],
                ['heart_rate', 'FC (bpm)', '72'],
                ['temperature', 'T° (°C)', '37.2'],
                ['oxygen_saturation', 'SpO2 (%)', '98'],
                ['weight', 'Poids (kg)', '70'],
                ['height', 'Taille (cm)', '172'],
              ] as Array<[keyof FormState, string, string]>
            ).map(([key, label, placeholder]) => (
              <FieldLabel key={key} label={label}>
                <input className={inputClass} inputMode="decimal" value={form[key]} placeholder={placeholder} maxLength={10} onChange={(e) => set(key)(e.target.value)} />
              </FieldLabel>
            ))}
          </div>
        </Section>
      );
    }
    const rows: Array<[string, string, number]> = [
      ['Patient', `${form.first_name} ${form.last_name}`.trim(), 0],
      ['Naissance', form.date_of_birth ? `${format(new Date(`${form.date_of_birth}T12:00:00`), 'dd MMMM yyyy', { locale: fr })}${age != null ? ` · ${age} ans` : ''}` : '—', 0],
      ['Sexe / groupe', `${form.gender === 'F' ? 'Femme' : form.gender === 'M' ? 'Homme' : 'Non précisé'} · ${form.blood_group || 'groupe inconnu'}`, 0],
      ['Téléphone', form.phone || '—', 1],
      ['Personne à prévenir', form.emergency_name ? `${form.emergency_name}${form.emergency_relation ? ` (${form.emergency_relation})` : ''}` : '—', 1],
      ['Allergies', form.allergies || 'Aucune déclarée', 2],
      ['Traitements', form.current_medications || '—', 2],
      ['Constantes', [form.blood_pressure && `TA ${form.blood_pressure}`, form.heart_rate && `FC ${form.heart_rate}`, form.temperature && `T° ${form.temperature}`, form.oxygen_saturation && `SpO2 ${form.oxygen_saturation}%`].filter(Boolean).join(' · ') || 'Non prises', 3],
    ];
    return (
      <Section icon={<Check className="h-4 w-4" />} title="Vérifiez le dossier">
        <dl className="divide-y divide-[var(--border)]">
          {rows.map(([label, value, target]) => (
            <div key={label} className="flex items-start justify-between gap-4 py-2.5">
              <dt className="w-36 shrink-0 text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)]">{label}</dt>
              <dd className="min-w-0 flex-1 break-words text-sm text-[var(--text-primary)]">{value}</dd>
              <button type="button" onClick={() => go(target)} className="shrink-0 text-xs font-medium text-[var(--primary)] hover:underline">
                Modifier
              </button>
            </div>
          ))}
        </dl>
      </Section>
    );
  };

  const initialsPreview = `${form.first_name.trim()[0] ?? ''}${form.last_name.trim()[0] ?? ''}`.toUpperCase();
  const fullName = `${form.first_name} ${form.last_name}`.trim();

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="fixed inset-0 z-[60] flex items-stretch justify-center bg-[#0B1220]/50 backdrop-blur-sm sm:items-start sm:overflow-y-auto sm:p-6 lg:p-10"
      onClick={onClose}
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby="new-patient-title"
        initial={{ opacity: 0, y: 28, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: 'spring', stiffness: 260, damping: 26 }}
        className="flex h-dvh w-full flex-col overflow-hidden bg-[var(--bg-card)] shadow-2xl sm:h-auto sm:max-w-3xl sm:rounded-[24px] sm:border sm:border-[var(--border)] lg:max-w-5xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* En-tête : dégradé de l'espace, aperçu du dossier en cours de création */}
        <header className="relative shrink-0 overflow-hidden bg-gradient-to-br from-[var(--primary)] via-[var(--primary-dark)] to-[var(--primary-deep)] px-5 pb-5 pt-4 text-white sm:px-7 sm:pt-6">
          <div className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-white/10 blur-2xl" />
          <div className="pointer-events-none absolute -bottom-24 left-1/3 h-48 w-48 rounded-full bg-white/10 blur-2xl" />
          <div className="relative flex items-start justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3 sm:gap-4">
              <motion.span
                key={initialsPreview || 'empty'}
                initial={{ scale: 0.7, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/15 text-lg font-bold ring-1 ring-white/30 backdrop-blur sm:h-14 sm:w-14"
              >
                {initialsPreview || <UserRound className="h-6 w-6" />}
              </motion.span>
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-white/70">Nouveau dossier patient</p>
                <h2 id="new-patient-title" className="truncate text-lg font-bold sm:text-xl">
                  {fullName || 'Patient sans nom'}
                </h2>
                <p className="text-xs text-white/75">
                  {age != null && age >= 0 ? `${age} an${age > 1 ? 's' : ''} · ` : ''}Étape {step + 1}/{STEPS.length} · {STEPS[step].title}
                </p>
              </div>
            </div>
            <button type="button" aria-label="Fermer" onClick={onClose} className="rounded-xl p-2 text-white/80 transition-colors hover:bg-white/15 hover:text-white">
              <X className="h-5 w-5" />
            </button>
          </div>
          <div className="relative mt-4 h-1.5 w-full overflow-hidden rounded-full bg-white/20">
            <motion.div className="h-full rounded-full bg-white" initial={false} animate={{ width: `${progress}%` }} transition={{ duration: 0.35 }} />
          </div>
        </header>

        {/* Étapes en pastilles (mobile et tablette) */}
        <nav aria-label="Étapes" className="flex shrink-0 gap-2 overflow-x-auto border-b border-[var(--border)] px-4 py-3 lg:hidden">
          {STEPS.map((item, i) => {
            const Icon = item.icon;
            const done = i < step;
            const active = i === step;
            return (
              <button
                key={item.title}
                type="button"
                disabled={!done}
                onClick={() => go(i)}
                aria-current={active ? 'step' : undefined}
                className={cn(
                  'inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors disabled:cursor-default',
                  active && 'border-[var(--primary)] bg-[var(--primary)] text-white shadow-[0_6px_16px_-6px_rgb(var(--primary-rgb)/0.7)]',
                  done && 'border-[var(--primary-border)] bg-[var(--primary-light)] text-[var(--primary)]',
                  !done && !active && 'border-[var(--border)] text-[var(--text-muted)]'
                )}
              >
                {done ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : <Icon className="h-3.5 w-3.5" />}
                {item.title}
              </button>
            );
          })}
        </nav>

        <div className="grid min-h-0 flex-1 lg:grid-cols-[230px_minmax(0,1fr)]">
          {/* Stepper vertical (grand écran) */}
          <aside className="hidden border-r border-[var(--border)] bg-[var(--surface-muted)]/50 p-5 lg:block">
            <ol>
              {STEPS.map((item, i) => {
                const Icon = item.icon;
                const done = i < step;
                const active = i === step;
                return (
                  <li key={item.title} className="relative flex gap-3 pb-6 last:pb-0">
                    {i < STEPS.length - 1 && (
                      <span className={cn('absolute left-[17px] top-10 h-[calc(100%-30px)] w-0.5 rounded-full transition-colors', done ? 'bg-[var(--primary)]' : 'bg-[var(--border)]')} />
                    )}
                    <button
                      type="button"
                      disabled={!done}
                      onClick={() => go(i)}
                      className="relative z-[1] flex items-start gap-3 text-left disabled:cursor-default"
                    >
                      <span
                        className={cn(
                          'inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-all',
                          done && 'bg-[var(--primary)] text-white',
                          active && 'bg-[var(--bg-card)] text-[var(--primary)] shadow-[0_0_0_2px_var(--primary),0_8px_18px_-8px_rgb(var(--primary-rgb)/0.6)]',
                          !done && !active && 'bg-[var(--bg-card)] text-[var(--text-muted)] ring-1 ring-[var(--border)]'
                        )}
                      >
                        {done ? <Check className="h-4 w-4" strokeWidth={3} /> : <Icon className="h-4 w-4" />}
                      </span>
                      <span className="pt-0.5">
                        <span className={cn('block text-sm font-semibold', active || done ? 'text-[var(--text-primary)]' : 'text-[var(--text-muted)]')}>{item.title}</span>
                        <span className="block text-[11px] text-[var(--text-muted)]">{item.hint}</span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
            <div className="mt-8 rounded-xl bg-[var(--primary-light)] p-3 text-xs leading-relaxed text-[var(--text-secondary)]">
              Seuls le nom et le prénom sont obligatoires. Le dossier pourra être complété plus tard.
            </div>
          </aside>

          <div className="flex min-h-0 flex-col">
            <div className="relative flex-1 overflow-y-auto overflow-x-hidden p-4 sm:p-6 lg:min-h-[440px] lg:p-7">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={step}
                  initial={{ opacity: 0, x: direction * 28 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: direction * -28 }}
                  transition={{ duration: 0.2, ease: 'easeOut' }}
                >
                  {renderStep()}
                </motion.div>
              </AnimatePresence>
            </div>
            {/* Actions : toujours visibles, collées en bas sur mobile */}
            <div className="flex shrink-0 items-center justify-between gap-3 border-t border-[var(--border)] bg-[var(--bg-card)] px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6 sm:py-4 lg:px-7">
              <Button type="button" variant="outline" onClick={step === 0 ? onClose : () => go(step - 1)} className="h-11 rounded-xl">
                {step === 0 ? (
                  'Annuler'
                ) : (
                  <>
                    <ArrowLeft className="mr-1.5 h-4 w-4" />
                    <span className="hidden sm:inline">Précédent</span>
                  </>
                )}
              </Button>
              {isLast ? (
                <Button
                  type="button"
                  disabled={saving}
                  onClick={() => void submit()}
                  className="h-11 flex-1 rounded-xl bg-[var(--primary)] px-6 font-semibold shadow-[0_10px_24px_-10px_rgb(var(--primary-rgb)/0.8)] hover:bg-[var(--primary-dark)] sm:flex-none"
                >
                  {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Check className="mr-2 h-4 w-4" />}
                  Créer le dossier
                </Button>
              ) : (
                <Button
                  type="button"
                  onClick={next}
                  className="h-11 flex-1 rounded-xl bg-[var(--primary)] px-5 font-semibold shadow-[0_10px_24px_-10px_rgb(var(--primary-rgb)/0.8)] hover:bg-[var(--primary-dark)] sm:flex-none"
                >
                  Suivant<span className="hidden sm:inline"> : {STEPS[step + 1].title}</span>
                  <ArrowRight className="ml-1.5 h-4 w-4" />
                </Button>
              )}
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
