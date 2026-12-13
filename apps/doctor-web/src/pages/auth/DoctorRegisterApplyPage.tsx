import { useState, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  User,
  Mail,
  Lock,
  Eye,
  EyeOff,
  Phone,
  Briefcase,
  GraduationCap,
  MapPin,
  FileText,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  Stethoscope,
  Upload,
  X,
  File,
  HeartPulse,
} from 'lucide-react';
import { ROUTES } from '@/constants/routes';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/toast';
import { registerDoctor, uploadDoctorDocuments, getApiErrorMessage } from '@/services/api/auth';

const ALLOWED_FILE_EXTS = ['.pdf', '.jpg', '.jpeg', '.png'];
const MAX_FILE_BYTES = 5 * 1024 * 1024;

function validateSelectedFile(file: File): string | null {
  const ext = `.${file.name.split('.').pop()?.toLowerCase() ?? ''}`;
  if (!ALLOWED_FILE_EXTS.includes(ext)) {
    return 'Format non accepté. Utilisez PDF, JPG ou PNG uniquement.';
  }
  if (file.size <= 0) return 'Fichier vide.';
  if (file.size > MAX_FILE_BYTES) return 'Fichier trop volumineux (5 Mo max).';
  return null;
}

const stepsMeta = [
  { number: '01', title: 'Informations personnelles', hint: 'Renseignez vos informations de base pour commencer.' },
  { number: '02', title: 'Profil professionnel', hint: 'Complétez votre profil médical professionnel.' },
  { number: '03', title: 'Sécurité du compte', hint: 'Sécurisez votre compte et acceptez les conditions.' },
  { number: '04', title: 'Documents & pièces', hint: 'Téléchargez les documents nécessaires à la vérification de votre profil.' },
];

interface FormState {
  firstName: string; lastName: string; email: string; phone: string; birthDate: string;
  specialty: string; licenseNumber: string; hospital: string; city: string; experience: string; bio: string;
  password: string; confirmPassword: string; acceptTerms: boolean;
}

interface FileState {
  cv: File | null;
  motivation: File | null;
  diploma: File | null;
  license: File | null;
}

const initial: FormState = {
  firstName: '', lastName: '', email: '', phone: '', birthDate: '',
  specialty: '', licenseNumber: '', hospital: '', city: '', experience: '', bio: '',
  password: '', confirmPassword: '', acceptTerms: false,
};

const initialFiles: FileState = {
  cv: null,
  motivation: null,
  diploma: null,
  license: null,
};

export function DoctorRegisterApplyPage() {
  const [step, setStep] = useState(0);
  const [form, setForm] = useState<FormState>(initial);
  const [files, setFiles] = useState<FileState>(initialFiles);
  const [showPw, setShowPw] = useState(false);
  const [showPw2, setShowPw2] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const navigate = useNavigate();
  const { error: toastError } = useToast();

  const set = (f: keyof FormState, v: string | boolean) => {
    setForm((p) => ({ ...p, [f]: v }));
    setErrors((p) => {
      if (!p[f]) return p;
      const next = { ...p };
      delete next[f];
      return next;
    });
  };
  const setFile = (f: keyof FileState, v: File | null) => setFiles((p) => ({ ...p, [f]: v }));

  const applyFile = (key: keyof FileState, file: File | null) => {
    if (!file) {
      setFile(key, null);
      return;
    }
    const fileError = validateSelectedFile(file);
    if (fileError) {
      setFile(key, null);
      setErrors((p) => ({ ...p, [key]: fileError }));
      toastError(fileError);
      return;
    }
    setFile(key, file);
    setErrors((p) => {
      if (!p[key]) return p;
      const next = { ...p };
      delete next[key];
      return next;
    });
  };

  const fieldErrorsFor = (s: number): Record<string, string> => {
    const e: Record<string, string> = {};
    if (s === 0) {
      if (form.firstName.trim().length < 2) e.firstName = '2 caractères minimum';
      if (form.lastName.trim().length < 2) e.lastName = '2 caractères minimum';
      if (!form.email.trim()) e.email = 'Requis';
      else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = 'Email invalide';
      if (!form.phone.trim()) e.phone = 'Requis';
      else if (form.phone.replace(/\D/g, '').length < 8) e.phone = 'Numéro incomplet';
    }
    if (s === 1) {
      if (!form.specialty) e.specialty = 'Requis';
      if (!form.licenseNumber.trim()) e.licenseNumber = 'Requis';
      if (!form.city.trim()) e.city = 'Requis';
      if (!form.experience) e.experience = 'Requis';
    }
    if (s === 2) {
      if (!form.password) e.password = 'Requis';
      else if (form.password.length < 8) e.password = '8 caractères min.';
      else if (!/[A-Za-z]/.test(form.password) || !/\d/.test(form.password)) {
        e.password = 'Lettres et chiffres requis';
      }
      if (!form.confirmPassword) e.confirmPassword = 'Requis';
      else if (form.password !== form.confirmPassword) e.confirmPassword = 'Ne correspond pas';
      if (!form.acceptTerms) e.acceptTerms = 'Veuillez accepter les conditions';
    }
    if (s === 3) {
      if (!files.cv) e.cv = 'Veuillez joindre votre CV (PDF, JPG ou PNG)';
      else {
        const cvErr = validateSelectedFile(files.cv);
        if (cvErr) e.cv = cvErr;
      }
      if (!files.diploma) e.diploma = 'Veuillez joindre votre diplôme (PDF, JPG ou PNG)';
      else {
        const dipErr = validateSelectedFile(files.diploma);
        if (dipErr) e.diploma = dipErr;
      }
      if (files.motivation) {
        const motErr = validateSelectedFile(files.motivation);
        if (motErr) e.motivation = motErr;
      }
      if (files.license) {
        const licErr = validateSelectedFile(files.license);
        if (licErr) e.license = licErr;
      }
    }
    return e;
  };

  const validate = (s: number) => {
    const e = fieldErrorsFor(s);
    setErrors(e);
    return !Object.keys(e).length;
  };

  const LAST_STEP = 3;
  const next = () => { if (validate(step)) setStep((s) => Math.min(s + 1, LAST_STEP)); };
  const prev = () => { setErrors({}); setStep((s) => Math.max(s - 1, 0)); };
  const parseExperience = (value: string): number => {
    if (!value) return 0;
    if (value === '20+') return 20;
    const parsed = Number.parseInt(value.split('-')[0], 10);
    return Number.isNaN(parsed) ? 0 : parsed;
  };

  const submit = async () => {
    for (let s = 0; s <= LAST_STEP; s += 1) {
      const stepErrors = fieldErrorsFor(s);
      if (Object.keys(stepErrors).length) {
        setErrors(stepErrors);
        setStep(s);
        toastError('Corrigez les champs indiqués avant d’envoyer le dossier.');
        return;
      }
    }

    setIsSubmitting(true);
    try {
      const doctor = await registerDoctor({
        first_name: form.firstName.trim(),
        last_name: form.lastName.trim(),
        email: form.email.trim(),
        password: form.password,
        phone: form.phone.trim() || undefined,
        city: form.city.trim() || undefined,
        specialty: form.specialty || undefined,
        license_number: form.licenseNumber.trim() || undefined,
        experience_years: parseExperience(form.experience),
        hospital: form.hospital.trim() || undefined,
        bio: form.bio.trim() || undefined,
      });

      await uploadDoctorDocuments(doctor.id, {
        cv: files.cv,
        motivation_letter: files.motivation,
        diploma: files.diploma,
        license_doc: files.license,
      });

      navigate(ROUTES.REGISTER_SUCCESS, {
        replace: true,
        state: { firstName: form.firstName.trim(), email: form.email.trim(), specialty: form.specialty || undefined },
      });
    } catch (err) {
      toastError(getApiErrorMessage(err, "Impossible d'envoyer la candidature. Veuillez réessayer."));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-dvh flex-col overflow-y-auto bg-[#f7f6f3] lg:h-dvh lg:overflow-hidden">
      <ApplyTopBar step={step} total={LAST_STEP + 1} />

      <div className="relative h-40 shrink-0 overflow-hidden bg-[#0c3c7c] lg:hidden">
        <img
          src="/images/medecin7.png"
          alt=""
          className="absolute bottom-0 right-[-8%] h-[130%] object-contain"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0c3c7c] via-[#0c3c7c]/80 to-transparent" />
        <div className="relative z-10 flex h-full flex-col justify-center px-5 py-4 text-white">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-white/75">
            Dossier médical
          </p>
          <h1 className="mt-1 max-w-[16rem] font-display text-xl font-extrabold leading-tight">
            Renseignez votre dossier avec précision
          </h1>
        </div>
      </div>

      <div className="grid min-h-0 flex-1 lg:grid-cols-[minmax(360px,46%)_minmax(0,1fr)] xl:grid-cols-[minmax(420px,48%)_minmax(0,1fr)] 2xl:grid-cols-[minmax(520px,50%)_minmax(0,1fr)] lg:overflow-hidden">
        <aside className="relative hidden overflow-hidden bg-[#0c3c7c] lg:block">
          <div className="absolute inset-0 bg-gradient-to-br from-[#0c3c7c] via-[#1a5bb5] to-[#071a38]" />
          <img
            src="/images/medecin7.png"
            alt="Médecin en train de renseigner un dossier"
            className="absolute bottom-0 right-0 h-[78%] max-w-[92%] object-contain object-bottom drop-shadow-2xl xl:h-[86%] 2xl:h-[92%]"
          />
          <div className="relative z-10 flex h-full flex-col p-8 xl:p-12 2xl:p-16">
            <span className="inline-flex w-fit items-center gap-2 rounded-full bg-white/12 px-3.5 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-white/90 ring-1 ring-white/20">
              Dossier médical
            </span>
            <h1 className="mt-6 max-w-md font-display text-3xl font-extrabold leading-tight text-white xl:max-w-lg xl:text-4xl 2xl:text-[2.6rem]">
              Renseignez votre dossier avec précision
            </h1>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-white/80 xl:max-w-lg xl:text-base">
              Comme ce médecin sur son compte-rendu, chaque information compte.
              Votre profil est vérifié avant l’accès à l’espace spécialiste.
            </p>

            <ol className="mt-10 max-w-md space-y-4 xl:max-w-lg">
              {stepsMeta.map((s, i) => {
                const done = step > i;
                const active = step === i;
                return (
                  <li key={s.number} className="flex items-center gap-3">
                    <div
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[11px] font-extrabold ${
                        done || active
                          ? 'bg-white text-[#0c3c7c]'
                          : 'bg-white/10 text-white/45 ring-1 ring-white/15'
                      }`}
                    >
                      {done ? <CheckCircle2 className="h-4 w-4" /> : s.number}
                    </div>
                    <p className={`text-sm font-semibold ${active || done ? 'text-white' : 'text-white/45'}`}>
                      {s.title}
                    </p>
                  </li>
                );
              })}
            </ol>
          </div>
        </aside>

        <section className="flex min-h-0 flex-1 flex-col bg-[#faf9f7] px-4 py-5 sm:px-8 lg:overflow-y-auto lg:px-12 xl:px-16 2xl:px-24">
          <div className="mx-auto flex min-h-0 w-full max-w-3xl flex-1 flex-col justify-center xl:max-w-4xl 2xl:max-w-6xl">
            <div className="flex min-h-0 w-full flex-1 flex-col rounded-2xl bg-white p-5 shadow-xl shadow-gray-200/50 ring-1 ring-gray-100 sm:p-8 lg:min-h-[34rem] lg:flex-none xl:p-10 2xl:p-12">
              <motion.div key={`t-${step}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mb-4 shrink-0">
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#0c3c7c]">
                  Étape {stepsMeta[step].number} / 04
                </p>
                <h3 className="mt-0.5 text-lg font-bold text-gray-900">{stepsMeta[step].title}</h3>
                <p className="mt-0.5 text-sm text-gray-500">{stepsMeta[step].hint}</p>
              </motion.div>

              <div className="min-h-0 flex-1 overflow-y-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
              <AnimatePresence mode="wait">
                {step === 0 && (
                  <Step key="s0">
                    <div className="grid gap-5 sm:grid-cols-2">
                      <Field label="Prénom" icon={User} value={form.firstName} onChange={(v) => set('firstName', v)} placeholder="Serge" error={errors.firstName} required />
                      <Field label="Nom" icon={User} value={form.lastName} onChange={(v) => set('lastName', v)} placeholder="Malonga" error={errors.lastName} required />
                    </div>
                    <Field label="Adresse email" icon={Mail} type="email" value={form.email} onChange={(v) => set('email', v)} placeholder="dr.malonga@email.cg" error={errors.email} required />
                    <div className="grid gap-5 sm:grid-cols-2">
                      <Field label="Téléphone" icon={Phone} type="tel" value={form.phone} onChange={(v) => set('phone', v)} placeholder="+242 06 123 45 67" error={errors.phone} required />
                      <Field label="Date de naissance" icon={FileText} type="date" value={form.birthDate} onChange={(v) => set('birthDate', v)} />
                    </div>
                  </Step>
                )}

                {step === 1 && (
                  <Step key="s1">
                    <div className="grid gap-5 sm:grid-cols-2">
                      <SelectField
                        label="Spécialité"
                        icon={Stethoscope}
                        value={form.specialty}
                        onChange={(v) => set('specialty', v)}
                        error={errors.specialty}
                        required
                        options={[
                          { value: '', label: 'Sélectionner' },
                          { value: 'generaliste', label: 'Médecin généraliste' },
                          { value: 'cardiologue', label: 'Cardiologue' },
                          { value: 'dermatologue', label: 'Dermatologue' },
                          { value: 'pediatre', label: 'Pédiatre' },
                          { value: 'ophtalmologue', label: 'Ophtalmologue' },
                          { value: 'psychiatre', label: 'Psychiatre' },
                          { value: 'gynecologue', label: 'Gynécologue' },
                          { value: 'neurologue', label: 'Neurologue' },
                          { value: 'chirurgien', label: 'Chirurgien' },
                          { value: 'autre', label: 'Autre' },
                        ]}
                      />
                      <Field label="N° Ordre National des Médecins" icon={FileText} value={form.licenseNumber} onChange={(v) => set('licenseNumber', v)} placeholder="XXXXXXXXX" error={errors.licenseNumber} required />
                    </div>
                    <div className="grid gap-5 sm:grid-cols-2">
                      <Field label="Établissement" icon={Briefcase} value={form.hospital} onChange={(v) => set('hospital', v)} placeholder="CHU-B / Clinique / Cabinet" />
                      <Field label="Ville" icon={MapPin} value={form.city} onChange={(v) => set('city', v)} placeholder="Brazzaville" error={errors.city} required />
                    </div>
                    <SelectField
                      label="Années d'expérience"
                      icon={GraduationCap}
                      value={form.experience}
                      onChange={(v) => set('experience', v)}
                      error={errors.experience}
                      required
                      options={[
                        { value: '', label: 'Sélectionner' },
                        { value: '0-2', label: '0 - 2 ans' },
                        { value: '3-5', label: '3 - 5 ans' },
                        { value: '6-10', label: '6 - 10 ans' },
                        { value: '11-20', label: '11 - 20 ans' },
                        { value: '20+', label: '20+ ans' },
                      ]}
                    />
                    <div>
                      <label className="mb-1.5 block text-[13px] font-semibold text-gray-700">Bio / Présentation</label>
                      <textarea
                        value={form.bio}
                        onChange={(e) => set('bio', e.target.value)}
                        rows={3}
                        placeholder="Décrivez votre parcours et domaines d'expertise..."
                        className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-900 placeholder:text-gray-400 transition-all focus:border-[#0c3c7c] focus:outline-none focus:ring-2 focus:ring-[#0c3c7c]/10"
                      />
                    </div>
                  </Step>
                )}

                {step === 2 && (
                  <Step key="s2">
                    <PasswordField label="Mot de passe" value={form.password} onChange={(v) => set('password', v)} show={showPw} toggle={() => setShowPw(!showPw)} error={errors.password} required />
                    {form.password && (
                      <div className="-mt-2 flex gap-1">
                        {[1, 2, 3, 4].map((b) => (
                          <div key={b} className={`h-1 flex-1 rounded-full transition-colors ${form.password.length >= b * 3 ? (form.password.length >= 12 ? 'bg-emerald-500' : form.password.length >= 8 ? 'bg-amber-500' : 'bg-red-400') : 'bg-gray-100'}`} />
                        ))}
                      </div>
                    )}
                    <PasswordField label="Confirmer le mot de passe" value={form.confirmPassword} onChange={(v) => set('confirmPassword', v)} show={showPw2} toggle={() => setShowPw2(!showPw2)} error={errors.confirmPassword} required />

                    <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-gray-100 bg-gray-50/60 p-4 transition-colors hover:bg-gray-50">
                      <input type="checkbox" checked={form.acceptTerms} onChange={(e) => set('acceptTerms', e.target.checked)} className="mt-0.5 h-4 w-4 rounded border-gray-300 text-[#0c3c7c] focus:ring-[#0c3c7c]" />
                      <span className="text-xs leading-relaxed text-gray-500">
                        J'accepte les <a href="#" className="font-semibold text-[#0c3c7c] hover:underline">conditions d'utilisation</a> et la <a href="#" className="font-semibold text-[#0c3c7c] hover:underline">politique de confidentialité</a> de MedIA Care.
                      </span>
                    </label>
                    {errors.acceptTerms && <p className="text-xs text-red-500">{errors.acceptTerms}</p>}
                  </Step>
                )}

                {step === 3 && (
                  <Step key="s3">
                    <div className="mb-2 rounded-xl border border-blue-100 bg-blue-50/50 p-4">
                      <p className="text-xs leading-relaxed text-blue-700">
                        <strong>Formats acceptés :</strong> PDF, JPG, PNG — Taille maximale : 5 Mo par fichier.
                        Vos documents seront traités de manière confidentielle.
                      </p>
                    </div>

                    <div className="grid gap-5 sm:grid-cols-2">
                      <FileUpload
                        label="Curriculum Vitae (CV)"
                        file={files.cv}
                        onChange={(f) => applyFile('cv', f)}
                        error={errors.cv}
                        required
                        hint="Votre CV médical à jour"
                      />
                      <FileUpload
                        label="Lettre de motivation"
                        file={files.motivation}
                        onChange={(f) => applyFile('motivation', f)}
                        error={errors.motivation}
                        hint="Expliquez pourquoi rejoindre MedIA Care"
                      />
                    </div>
                    <div className="grid gap-5 sm:grid-cols-2">
                      <FileUpload
                        label="Diplôme de médecine"
                        file={files.diploma}
                        onChange={(f) => applyFile('diploma', f)}
                        error={errors.diploma}
                        required
                        hint="Copie de votre diplôme principal"
                      />
                      <FileUpload
                        label="Attestation Ordre des Médecins"
                        file={files.license}
                        onChange={(f) => applyFile('license', f)}
                        error={errors.license}
                        hint="Preuve d'inscription à l'Ordre"
                      />
                    </div>
                  </Step>
                )}
              </AnimatePresence>
              </div>

              <div className="mt-5 flex shrink-0 items-center justify-between border-t border-gray-100 pt-4">
                {step > 0 ? (
                  <button type="button" onClick={prev} className="flex items-center gap-1.5 text-sm font-medium text-gray-500 transition-colors hover:text-gray-900">
                    <ArrowLeft className="h-4 w-4" /> Retour
                  </button>
                ) : (
                  <Link to={ROUTES.REGISTER} className="text-sm text-gray-400 hover:text-gray-600">
                    Retour à la présentation
                  </Link>
                )}
                <Button
                  type="button"
                  onClick={step < LAST_STEP ? next : submit}
                  disabled={isSubmitting}
                  className="h-11 gap-2 rounded-xl bg-[#0c3c7c] px-10 text-sm font-semibold text-white shadow-md shadow-[#0c3c7c]/15 hover:bg-[#0a3268]"
                >
                  {step < LAST_STEP ? 'Continuer' : isSubmitting ? 'Envoi en cours...' : 'Soumettre ma candidature'}
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

function ApplyTopBar({ step, total }: { step?: number; total?: number }) {
  const progress = typeof step === 'number' && typeof total === 'number'
    ? ((step + 1) / total) * 100
    : 0;

  return (
    <header className="z-40 shrink-0 border-b border-gray-100 bg-white">
      <div className="flex h-[72px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link to={ROUTES.HOME} className="flex shrink-0 items-center gap-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0c3c7c] shadow-md shadow-[#0c3c7c]/20">
            <HeartPulse className="h-5 w-5 text-white" />
          </div>
          <span className="font-display text-lg font-bold text-[#0c1e3a]">
            MedIA <span className="text-[#0c3c7c]">Care</span>
          </span>
        </Link>

        {typeof step === 'number' && typeof total === 'number' && (
          <div className="hidden min-w-0 flex-1 justify-center px-10 md:flex">
            <div className="h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-gray-100">
              <div
                className="h-full rounded-full bg-[#0c3c7c] transition-all duration-500"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        )}

        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <Button
            asChild
            variant="outline"
            className="h-10 rounded-xl border-gray-200 px-4 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            <Link to={ROUTES.LOGIN}>Connexion</Link>
          </Button>
          <Button
            asChild
            className="h-10 rounded-xl bg-[#0c3c7c] px-4 text-sm font-semibold text-white shadow-md shadow-[#0c3c7c]/15 hover:bg-[#0a3268]"
          >
            <Link to={ROUTES.REGISTER}>Quitter</Link>
          </Button>
        </div>
      </div>
    </header>
  );
}

function Step({ children }: { children: React.ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      className="space-y-4"
    >
      {children}
    </motion.div>
  );
}

const fieldCls =
  'h-12 w-full rounded-xl border border-gray-200 bg-white px-4 pl-12 text-sm text-gray-900 placeholder:text-gray-400 transition-all focus:border-[#0c3c7c] focus:outline-none focus:ring-2 focus:ring-[#0c3c7c]/10';

function Field({ label, icon: Icon, type = 'text', value, onChange, placeholder, error, required }: {
  label: string; icon: React.ComponentType<{ className?: string }>; type?: string; value: string;
  onChange: (v: string) => void; placeholder?: string; error?: string; required?: boolean;
}) {
  return (
    <div>
      <label className="mb-1.5 block text-[13px] font-semibold text-gray-700">{label}{required && ' *'}</label>
      <div className="relative">
        <div className="pointer-events-none absolute left-0 top-0 flex h-12 w-12 items-center justify-center">
          <Icon className="h-[18px] w-[18px] text-gray-400" />
        </div>
        <input type={type} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className={fieldCls} />
      </div>
      {error && <p className="mt-1 text-xs font-medium text-red-500">{error}</p>}
    </div>
  );
}

function SelectField({ label, icon: Icon, value, onChange, options, error, required }: {
  label: string; icon: React.ComponentType<{ className?: string }>; value: string;
  onChange: (v: string) => void; options: { value: string; label: string }[]; error?: string; required?: boolean;
}) {
  return (
    <div>
      <label className="mb-1.5 block text-[13px] font-semibold text-gray-700">{label}{required && ' *'}</label>
      <div className="relative">
        <div className="pointer-events-none absolute left-0 top-0 flex h-12 w-12 items-center justify-center">
          <Icon className="h-[18px] w-[18px] text-gray-400" />
        </div>
        <select value={value} onChange={(e) => onChange(e.target.value)} className={`${fieldCls} appearance-none`}>
          {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      </div>
      {error && <p className="mt-1 text-xs font-medium text-red-500">{error}</p>}
    </div>
  );
}

function PasswordField({ label, value, onChange, show, toggle, error, required }: {
  label: string; value: string; onChange: (v: string) => void; show: boolean; toggle: () => void; error?: string; required?: boolean;
}) {
  return (
    <div>
      <label className="mb-1.5 block text-[13px] font-semibold text-gray-700">{label}{required && ' *'}</label>
      <div className="relative">
        <div className="pointer-events-none absolute left-0 top-0 flex h-12 w-12 items-center justify-center">
          <Lock className="h-[18px] w-[18px] text-gray-400" />
        </div>
        <input type={show ? 'text' : 'password'} value={value} onChange={(e) => onChange(e.target.value)} placeholder={label === 'Mot de passe' ? '8 caractères minimum' : 'Retapez le mot de passe'} className={`${fieldCls} pr-12`} />
        <button type="button" onClick={toggle} className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
          {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>
      {error && <p className="mt-1 text-xs font-medium text-red-500">{error}</p>}
    </div>
  );
}

function FileUpload({ label, file, onChange, error, required, hint }: {
  label: string; file: File | null; onChange: (f: File | null) => void; error?: string; required?: boolean; hint?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0] ?? null;
    onChange(f);
    e.target.value = '';
  };

  return (
    <div>
      <label className="mb-1.5 block text-[13px] font-semibold text-gray-700">
        {label}{required && ' *'}
      </label>
      {hint && <p className="mb-2 text-[11px] text-gray-400">{hint}</p>}

      <input
        ref={inputRef}
        type="file"
        accept=".pdf,.jpg,.jpeg,.png"
        onChange={handleChange}
        className="hidden"
      />

      {!file ? (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="flex w-full flex-col items-center gap-2 rounded-xl border-2 border-dashed border-gray-200 bg-gray-50/50 px-4 py-4 text-center transition-all hover:border-[#0c3c7c]/30 hover:bg-[#0c3c7c]/[0.02]"
        >
          <Upload className="h-6 w-6 text-gray-300" />
          <span className="text-xs font-medium text-gray-500">
            Cliquez pour sélectionner un fichier
          </span>
          <span className="text-[10px] text-gray-400">PDF, JPG ou PNG — 5 Mo max</span>
        </button>
      ) : (
        <div className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50/50 px-4 py-3">
          <File className="h-5 w-5 shrink-0 text-emerald-600" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-gray-900">{file.name}</p>
            <p className="text-[10px] text-gray-500">{(file.size / 1024).toFixed(0)} Ko</p>
          </div>
          <button
            type="button"
            onClick={() => { onChange(null); if (inputRef.current) inputRef.current.value = ''; }}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-gray-400 transition-colors hover:bg-red-50 hover:text-red-500"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}
      {error && <p className="mt-1 text-xs font-medium text-red-500">{error}</p>}
    </div>
  );
}
