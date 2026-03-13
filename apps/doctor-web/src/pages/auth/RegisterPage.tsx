import { useState, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { isAxiosError } from 'axios';
import { LandingNavbar, Footer } from '@/components/layout';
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
  UserPlus,
  ClipboardCheck,
  ShieldCheck,
  Award,
  Upload,
  X,
  File,
  Sparkles,
} from 'lucide-react';
import { ROUTES } from '@/constants/routes';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/toast';
import { registerDoctor, uploadDoctorDocuments } from '@/services/api/auth';

/* ── Process steps (info section) ── */
const processSteps = [
  {
    icon: UserPlus,
    title: 'Inscription',
    desc: 'Remplissez le formulaire avec vos informations personnelles et professionnelles.',
  },
  {
    icon: ClipboardCheck,
    title: 'Vérification',
    desc: 'Votre numéro d\'ordre et vos qualifications sont vérifiés par notre équipe.',
  },
  {
    icon: ShieldCheck,
    title: 'Validation',
    desc: 'Un administrateur valide votre compte sous 24 à 48h ouvrées.',
  },
  {
    icon: Award,
    title: 'Accès complet',
    desc: 'Vous recevez vos accès et pouvez commencer vos téléconsultations.',
  },
];

/* ── Form steps ── */
const stepsMeta = [
  { number: '01', title: 'Informations personnelles' },
  { number: '02', title: 'Profil professionnel' },
  { number: '03', title: 'Sécurité du compte' },
  { number: '04', title: 'Documents & pièces' },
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

export function RegisterPage() {
  const [step, setStep] = useState(0);
  const [form, setForm] = useState<FormState>(initial);
  const [files, setFiles] = useState<FileState>(initialFiles);
  const [showPw, setShowPw] = useState(false);
  const [showPw2, setShowPw2] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const navigate = useNavigate();
  const { error: toastError } = useToast();
  const formCardRef = useRef<HTMLDivElement>(null);

  const set = (f: keyof FormState, v: string | boolean) => setForm((p) => ({ ...p, [f]: v }));
  const setFile = (f: keyof FileState, v: File | null) => setFiles((p) => ({ ...p, [f]: v }));

  const scrollToForm = () => {
    setTimeout(() => {
      formCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
  };

  const validate = (s: number) => {
    const e: Record<string, string> = {};
    if (s === 0) {
      if (!form.firstName.trim()) e.firstName = 'Requis';
      if (!form.lastName.trim()) e.lastName = 'Requis';
      if (!form.email.trim()) e.email = 'Requis';
      else if (!/\S+@\S+\.\S+/.test(form.email)) e.email = 'Email invalide';
      if (!form.phone.trim()) e.phone = 'Requis';
    }
    if (s === 1) {
      if (!form.specialty) e.specialty = 'Requis';
      if (!form.licenseNumber.trim()) e.licenseNumber = 'Requis';
      if (!form.city.trim()) e.city = 'Requis';
    }
    if (s === 2) {
      if (!form.password) e.password = 'Requis';
      else if (form.password.length < 8) e.password = '8 caractères min.';
      if (form.password !== form.confirmPassword) e.confirmPassword = 'Ne correspond pas';
      if (!form.acceptTerms) e.acceptTerms = 'Requis';
    }
    if (s === 3) {
      if (!files.cv) e.cv = 'Veuillez joindre votre CV';
      if (!files.diploma) e.diploma = 'Veuillez joindre votre diplôme';
    }
    setErrors(e);
    return !Object.keys(e).length;
  };

  const LAST_STEP = 3;
  const next = () => { if (validate(step)) { setStep((s) => Math.min(s + 1, LAST_STEP)); scrollToForm(); } };
  const prev = () => { setErrors({}); setStep((s) => Math.max(s - 1, 0)); scrollToForm(); };
  const parseExperience = (value: string): number => {
    if (!value) return 0;
    if (value === '20+') return 20;
    const parsed = Number.parseInt(value.split('-')[0], 10);
    return Number.isNaN(parsed) ? 0 : parsed;
  };

  const submit = async () => {
    if (!validate(LAST_STEP)) return;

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

      setSubmitted(true);
    } catch (err) {
      const message = isAxiosError(err)
        ? (err.response?.data?.detail as string | undefined) ?? "Impossible d'envoyer la candidature. Veuillez réessayer."
        : "Impossible d'envoyer la candidature. Veuillez réessayer.";
      toastError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  /* ── Confirmation screen ── */
  if (submitted) {
    return (
      <div className="min-h-screen bg-[#faf9f7]">
        <LandingNavbar />
        <div className="flex min-h-[calc(100vh-72px)] items-center justify-center pt-[72px]">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="mx-4 w-full max-w-md"
          >
            <div className="rounded-2xl bg-white p-8 shadow-xl shadow-gray-200/50 ring-1 ring-gray-100 sm:p-10">
              {/* Animated check */}
              <div className="flex justify-center">
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 0.2, type: 'spring', stiffness: 180, damping: 12 }}
                  className="relative"
                >
                  <div className="flex h-20 w-20 items-center justify-center rounded-full bg-emerald-500">
                    <motion.svg
                      viewBox="0 0 24 24"
                      className="h-10 w-10 text-white"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="3"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <motion.path
                        d="M5 13l4 4L19 7"
                        initial={{ pathLength: 0 }}
                        animate={{ pathLength: 1 }}
                        transition={{ delay: 0.5, duration: 0.4 }}
                      />
                    </motion.svg>
                  </div>
                  <motion.div
                    className="absolute inset-0 rounded-full border-2 border-emerald-500"
                    initial={{ scale: 1, opacity: 0.6 }}
                    animate={{ scale: 1.6, opacity: 0 }}
                    transition={{ delay: 0.3, duration: 0.8 }}
                  />
                </motion.div>
              </div>

              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4, duration: 0.4 }}
                className="mt-6 text-center"
              >
                <h2 className="font-display text-2xl font-extrabold text-gray-900">
                  Candidature envoyee !
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-gray-500">
                  Votre dossier a ete transmis avec succes.
                  Notre equipe vous contactera sous <strong className="text-gray-700">24 a 48h ouvrees</strong>.
                </p>
              </motion.div>

              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.6 }}
                className="mt-8 space-y-3"
              >
                <Button
                  className="h-12 w-full gap-2 rounded-xl bg-[#0c3c7c] text-sm font-semibold text-white shadow-lg shadow-[#0c3c7c]/20 hover:bg-[#0a3268]"
                  onClick={() => navigate(ROUTES.LOGIN)}
                >
                  Se connecter <ArrowRight className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  className="h-10 w-full rounded-xl text-sm font-medium text-gray-500 hover:text-gray-700"
                  onClick={() => navigate(ROUTES.HOME)}
                >
                  Retour a l'accueil
                </Button>
              </motion.div>
            </div>
          </motion.div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#faf9f7]">
      <LandingNavbar />

      {/* ════════════════════════════════════════════
          HERO HEADER — Background image + overlay
         ════════════════════════════════════════════ */}
      <section className="relative overflow-hidden pt-[72px]">
        {/* Background image */}
        <div className="absolute inset-0">
          <img
            src="/images/deco_background3.webp"
            alt=""
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-br from-[#0c3c7c]/90 via-[#1a5bb5]/85 to-[#0c3c7c]/90" />
        </div>

        {/* Content */}
        <div className="relative mx-auto max-w-4xl px-4 py-16 text-center sm:px-6 sm:py-20 lg:py-24">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <span className="mb-4 inline-flex items-center gap-2 rounded-full bg-white/15 px-5 py-1.5 text-sm font-semibold text-white/90 ring-1 ring-white/20 backdrop-blur-sm">
              <Sparkles className="h-4 w-4" />
              Inscriptions ouvertes
            </span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="mt-5 font-display text-3xl font-extrabold text-white sm:text-4xl lg:text-5xl"
          >
            Rejoignez MedIA Care
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.15 }}
            className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-white/70 sm:text-lg"
          >
            Remplissez le formulaire ci-dessous pour soumettre votre candidature.
            Le processus prend environ <strong className="text-white">15 minutes</strong>.
          </motion.p>

          {/* Quick stats */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="mx-auto mt-8 flex max-w-md items-center justify-center gap-6 text-sm text-white/60 sm:gap-8"
          >
            <span className="flex items-center gap-1.5">
              <span className="font-bold text-white">4</span> étapes
            </span>
            <span className="h-4 w-px bg-white/20" />
            <span className="flex items-center gap-1.5">
              <span className="font-bold text-white">100%</span> gratuit
            </span>
            <span className="h-4 w-px bg-white/20" />
            <span className="flex items-center gap-1.5">
              <span className="font-bold text-white">48h</span> de validation
            </span>
          </motion.div>
        </div>
      </section>

      {/* ════════════════════════════════════════════
          PROCESS SECTION — Comment devenir médecin (before form)
         ════════════════════════════════════════════ */}
      <section className="border-b border-gray-100 bg-white py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-20">
            {/* ── Left: Doctor image ── */}
            <motion.div
              initial={{ opacity: 0, x: -30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, margin: '-80px' }}
              transition={{ duration: 0.6 }}
              className="relative hidden lg:block"
            >
              <div className="relative">
                <div className="absolute -left-8 -top-8 h-[420px] w-[420px] rounded-full border-2 border-dashed border-orange-200/60" />
                <div className="absolute -left-4 -top-4 h-[420px] w-[420px] rounded-full bg-orange-50/50" />
                <img
                  src="/images/medecin14.png"
                  alt="Médecin professionnel"
                  className="relative z-10 mx-auto max-h-[480px] w-auto object-contain drop-shadow-lg"
                />
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: 0.3, duration: 0.5 }}
                  className="absolute bottom-16 left-0 z-20 flex items-center gap-3 rounded-2xl bg-white px-5 py-3 shadow-lg shadow-gray-200/60"
                >
                  <span className="text-2xl font-extrabold text-[#0c3c7c]">20+</span>
                  <div>
                    <p className="text-xs font-bold text-gray-900">Années</p>
                    <p className="text-[10px] text-gray-500">d'Expérience</p>
                  </div>
                </motion.div>
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: 0.5, duration: 0.5 }}
                  className="absolute -right-4 bottom-4 z-20 flex items-center gap-3 rounded-2xl bg-white px-5 py-3.5 shadow-lg shadow-gray-200/60"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#0c3c7c]/10">
                    <Award className="h-5 w-5 text-[#0c3c7c]" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-gray-900">MedIA Care 2026</p>
                    <p className="text-[10px] text-gray-500">Plateforme certifiée</p>
                    <p className="text-[10px] font-semibold text-[#e8601c]">Médecins vérifiés</p>
                  </div>
                </motion.div>
              </div>
            </motion.div>

            {/* ── Right: Process explanation ── */}
            <motion.div
              initial={{ opacity: 0, x: 30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, margin: '-80px' }}
              transition={{ duration: 0.6, delay: 0.1 }}
            >
              <span className="mb-3 inline-block rounded-full bg-[#e8601c]/10 px-4 py-1 text-xs font-bold text-[#e8601c]">
                Processus d'inscription
              </span>
              <h2 className="font-display text-3xl font-extrabold leading-tight text-[#0c1e3a] lg:text-4xl">
                Comment devenir médecin
                <br />
                <span className="text-[#0c3c7c]">sur MedIA Care ?</span>
              </h2>
              <p className="mt-4 max-w-md text-sm leading-relaxed text-gray-500">
                Le processus d'inscription est simple et sécurisé. Chaque médecin congolais
                est vérifié par notre équipe avant d'accéder à la plateforme.
              </p>
              <div className="mt-8 space-y-5">
                {processSteps.map(({ icon: Icon, title, desc }, i) => (
                  <div key={title} className="flex gap-4">
                    <div className="flex flex-col items-center">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0c3c7c] text-white">
                        <Icon className="h-5 w-5" />
                      </div>
                      {i < 3 && <div className="my-1 h-5 w-px bg-gray-200" />}
                    </div>
                    <div className="pb-1 pt-1">
                      <p className="text-sm font-bold text-gray-900">{title}</p>
                      <p className="mt-0.5 text-xs leading-relaxed text-gray-500">{desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* ════════════════════════════════════════════
          FORM SECTION — in a card
         ════════════════════════════════════════════ */}
      <section className="py-14 lg:py-20">
        <div ref={formCardRef} className="mx-auto max-w-4xl scroll-mt-24 px-4 sm:px-6">
          {/* Card */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="rounded-2xl bg-white p-6 shadow-xl shadow-gray-200/50 ring-1 ring-gray-100 sm:p-10"
          >
            {/* Card title */}
            <div className="mb-8 text-center">
              <h2 className="font-display text-2xl font-extrabold text-gray-900">Créer votre compte médecin</h2>
              <p className="mt-1.5 text-sm text-gray-500">Complétez chaque étape pour finaliser votre inscription</p>
            </div>

            {/* Stepper */}
            <div className="mb-12 flex items-start">
              {stepsMeta.map((s, i) => {
                const done = step > i;
                const active = step === i;
                return (
                  <div key={s.number} className="flex flex-1 items-center">
                    {/* Circle + label */}
                    <div className="flex flex-col items-center">
                      <motion.div
                        animate={{
                          scale: active ? 1 : 1,
                          backgroundColor: done || active ? '#0c3c7c' : '#f3f4f6',
                        }}
                        transition={{ duration: 0.4, ease: 'easeOut' }}
                        className={`relative flex h-14 w-14 items-center justify-center rounded-2xl text-base font-extrabold shadow-sm transition-all duration-500 ${
                          done
                            ? 'bg-[#0c3c7c] text-white shadow-[#0c3c7c]/20'
                            : active
                            ? 'bg-[#0c3c7c] text-white shadow-lg shadow-[#0c3c7c]/25'
                            : 'bg-gray-100 text-gray-400'
                        }`}
                      >
                        {done ? (
                          <motion.div
                            initial={{ scale: 0, rotate: -90 }}
                            animate={{ scale: 1, rotate: 0 }}
                            transition={{ type: 'spring', stiffness: 300, damping: 15 }}
                          >
                            <CheckCircle2 className="h-6 w-6" />
                          </motion.div>
                        ) : (
                          s.number
                        )}
                        {active && (
                          <motion.div
                            className="absolute -inset-1.5 rounded-[20px] border-2 border-[#0c3c7c]/20"
                            initial={{ scale: 0.9, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            transition={{ duration: 0.3 }}
                          />
                        )}
                      </motion.div>
                      <p className={`mt-2.5 hidden text-center text-[11px] font-bold sm:block ${active || done ? 'text-gray-900' : 'text-gray-400'}`}>
                        {s.title}
                      </p>
                    </div>

                    {/* Connector bar */}
                    {i < LAST_STEP && (
                      <div className="mx-1.5 mt-7 h-[3px] flex-1 overflow-hidden rounded-full bg-gray-100 sm:mx-3">
                        <motion.div
                          className="h-full rounded-full bg-[#0c3c7c]"
                          initial={false}
                          animate={{ width: done ? '100%' : '0%' }}
                          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Step title */}
            <motion.div key={`t-${step}`} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="mb-6">
              <h3 className="text-lg font-bold text-gray-900">{stepsMeta[step].title}</h3>
              <p className="mt-1 text-sm text-gray-500">
                {step === 0 && 'Renseignez vos informations de base pour commencer.'}
                {step === 1 && 'Complétez votre profil médical professionnel.'}
                {step === 2 && 'Sécurisez votre compte et acceptez les conditions.'}
                {step === 3 && 'Téléchargez les documents nécessaires à la vérification de votre profil.'}
              </p>
            </motion.div>

            {/* Form */}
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
                      onChange={(f) => setFile('cv', f)}
                      error={errors.cv}
                      required
                      hint="Votre CV médical à jour"
                    />
                    <FileUpload
                      label="Lettre de motivation"
                      file={files.motivation}
                      onChange={(f) => setFile('motivation', f)}
                      error={errors.motivation}
                      hint="Expliquez pourquoi rejoindre MedIA Care"
                    />
                  </div>
                  <div className="grid gap-5 sm:grid-cols-2">
                    <FileUpload
                      label="Diplôme de médecine"
                      file={files.diploma}
                      onChange={(f) => setFile('diploma', f)}
                      error={errors.diploma}
                      required
                      hint="Copie de votre diplôme principal"
                    />
                    <FileUpload
                      label="Attestation Ordre des Médecins"
                      file={files.license}
                      onChange={(f) => setFile('license', f)}
                      error={errors.license}
                      hint="Preuve d'inscription à l'Ordre"
                    />
                  </div>

                </Step>
              )}
            </AnimatePresence>

            {/* Actions */}
            <div className="mt-8 flex items-center justify-between border-t border-gray-100 pt-6">
              {step > 0 ? (
                <button type="button" onClick={prev} className="flex items-center gap-1.5 text-sm font-medium text-gray-500 transition-colors hover:text-gray-900">
                  <ArrowLeft className="h-4 w-4" /> Retour
                </button>
              ) : (
                <Link to={ROUTES.LOGIN} className="text-sm text-gray-400 hover:text-gray-600">
                  Déjà inscrit ? <span className="font-semibold text-[#0c3c7c]">Connexion</span>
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
          </motion.div>
        </div>
      </section>

      <Footer />
    </div>
  );
}

/* ══════════════════════════════════════════
   Reusable components
   ══════════════════════════════════════════ */

function Step({ children }: { children: React.ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20, filter: 'blur(4px)' }}
      animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
      exit={{ opacity: 0, y: -20, filter: 'blur(4px)' }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      className="space-y-5"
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
          className="flex w-full flex-col items-center gap-2 rounded-xl border-2 border-dashed border-gray-200 bg-gray-50/50 px-4 py-6 text-center transition-all hover:border-[#0c3c7c]/30 hover:bg-[#0c3c7c]/[0.02]"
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
          <div className="flex-1 min-w-0">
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
