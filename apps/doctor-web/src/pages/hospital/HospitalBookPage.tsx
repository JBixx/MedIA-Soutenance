import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { addMinutes, format } from 'date-fns';
import { fr } from 'date-fns/locale';
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  CalendarClock,
  Check,
  ClipboardList,
  CreditCard,
  FileText,
  HeartPulse,
  History,
  Link2,
  Plus,
  Search,
  Sparkles,
  Stethoscope,
  Trash2,
  UserPlus,
  UserRound,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import {
  bookHospitalTeleconsult,
  fetchHospitalPatient,
  fetchHospitalPatients,
  fetchHospitalSpecialists,
  fetchSlotAvailability,
  getUnavailableDetail,
  updateHospitalPatient,
  type SlotAvailability,
  type SlotSuggestion,
  type HospitalExamItem,
  type HospitalPatient,
  type HospitalSpecialist,
} from '@/services/api/hospital';
import { getApiErrorMessage } from '@/services/api/auth';
import { fetchQuote, formatXaf, METHOD_LABEL, type PaymentInput, type Quote } from '@/services/api/billing';
import { PaymentMethodPicker } from '@/components/billing/PaymentMethodPicker';
import { validatePaymentInput } from '@/components/billing/paymentValidation';
import { ROUTES } from '@/constants/routes';
import { useToast } from '@/components/ui/toast';
import { useAuthStore } from '@/store/authStore';
import { EXAM_TYPES, PRIORITY_LABEL, PRIORITY_TONE, SPECIALTIES } from './hospitalQueue';
import { formatDob, initials, joinMedical, selectClass, textareaClass } from './hospitalUi';
import { SlotAvailabilityPanel } from './SlotAvailabilityPanel';
import { predictCase, warmUpAI, type AIPrediction } from '@/services/api/ai';
import { AIPredictionCard } from '@/components/ai/AIPredictionCard';
import { Celebration } from '@/components/common/Celebration';

/**
 * Chaque étape est découpée en « parties » de 2 sections maximum, pour garder
 * des écrans courts : l'utilisateur avance partie par partie, puis étape par étape.
 */
const STEPS = [
  { title: 'Patient', hint: 'Identification', parts: ['Recherche du patient'] },
  { title: 'Dossier médical', hint: 'Antécédents & constantes', parts: ['Motif & antécédents', 'Allergies & constantes'] },
  { title: 'Examens', hint: 'Pièces jointes', parts: ['Examens réalisés'] },
  { title: 'Demande', hint: 'Motif & spécialité', parts: ['Spécialité & motif', 'Spécialiste & créneau'] },
  { title: 'Paiement', hint: 'Règlement sécurisé', parts: ['Moyen de paiement'] },
  { title: 'Récapitulatif', hint: 'Confirmation', parts: ['Vérification finale'] },
] as const;

const TOTAL_PARTS = STEPS.reduce((sum, s) => sum + s.parts.length, 0);

const PRIORITIES = ['low', 'medium', 'high', 'critical'] as const;

const inputClass =
  'h-11 w-full rounded-lg border border-[#E5E7EB] bg-white px-3 text-sm text-[var(--text-primary)] placeholder:text-[#9CA3AF] outline-none focus:border-[var(--primary)] focus:ring-2 focus:ring-[var(--primary)]/15';

const compactTextarea = cn(textareaClass, 'min-h-[76px] rounded-lg border-[#E5E7EB]');

function todayIsoDate() {
  return format(new Date(), 'yyyy-MM-dd');
}

function soonSlot() {
  const start = addMinutes(new Date(), 10);
  const rounded = new Date(start);
  rounded.setMinutes(Math.ceil(rounded.getMinutes() / 5) * 5, 0, 0);
  const end = addMinutes(rounded, 30);
  return {
    date: format(rounded, 'yyyy-MM-dd'),
    start_time: format(rounded, 'HH:mm'),
    end_time: format(end, 'HH:mm'),
  };
}

/** Position linéaire (0..TOTAL_PARTS-1) d'une partie, pour la barre de progression. */
/** Âge en années à partir d'une date de naissance (ISO), pour la pré-analyse IA. */
function ageFromDob(value?: string | null): number | undefined {
  if (!value) return undefined;
  const born = new Date(value);
  if (Number.isNaN(born.getTime())) return undefined;
  const now = new Date();
  let age = now.getFullYear() - born.getFullYear();
  if (now.getMonth() < born.getMonth() || (now.getMonth() === born.getMonth() && now.getDate() < born.getDate())) age -= 1;
  return age >= 0 && age <= 130 ? age : undefined;
}

function partIndex(step: number, part: number) {
  return STEPS.slice(0, step).reduce((sum, s) => sum + s.parts.length, 0) + part;
}

export function HospitalBookPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { user } = useAuthStore();
  const { error: toastError } = useToast();
  const [step, setStep] = useState(0);
  const [part, setPart] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [specialists, setSpecialists] = useState<HospitalSpecialist[]>([]);
  const [matches, setMatches] = useState<HospitalPatient[]>([]);
  const [searched, setSearched] = useState(false);
  const [saving, setSaving] = useState(false);
  const [searching, setSearching] = useState(false);
  const [patientQuery, setPatientQuery] = useState({
    last_name: '',
    first_name: '',
    date_of_birth: '',
    phone: '',
  });
  const [patient, setPatient] = useState<HospitalPatient | null>(null);
  const [medical, setMedical] = useState({
    symptoms: '',
    chronic_conditions: '',
    surgical_history: '',
    allergies: '',
    current_medications: '',
    gp_observations: '',
    blood_pressure: '',
    heart_rate: '',
    temperature: '',
    oxygen_saturation: '',
  });
  const [exams, setExams] = useState<HospitalExamItem[]>([]);
  const [examDraft, setExamDraft] = useState<HospitalExamItem>({
    exam_type: 'Biologie',
    exam_date: todayIsoDate(),
    comment: '',
  });
  const [request, setRequest] = useState(() => {
    // Pré-remplissage depuis la page d'accueil publique (formulaire « Réservez votre consultation »).
    const prefDate = params.get('date');
    const prefTime = params.get('time');
    const prefDoctor = params.get('doctor');
    const validTime = prefTime && /^\d{2}:\d{2}$/.test(prefTime) ? prefTime : null;
    const endTime = validTime
      ? format(addMinutes(new Date(`2000-01-01T${validTime}:00`), 30), 'HH:mm')
      : '09:30';
    return {
      specialty: params.get('specialty') ?? '',
      assignment_mode: (prefDoctor ? 'manual' : 'auto') as 'auto' | 'manual',
      specialist_id: prefDoctor ?? '',
      date: prefDate && /^\d{4}-\d{2}-\d{2}$/.test(prefDate) && prefDate >= todayIsoDate() ? prefDate : todayIsoDate(),
      start_time: validTime ?? '09:00',
      end_time: endTime,
    priority: 'medium' as (typeof PRIORITIES)[number],
    reason: '',
    requesting_facility: user?.hospital || '',
    };
  });
  const [payment, setPayment] = useState<PaymentInput>({ method: 'mtn_momo', phone: '' });
  const [quote, setQuote] = useState<Quote | null>(null);
  const [slotCheck, setSlotCheck] = useState<{ loading: boolean; data: SlotAvailability | null }>({ loading: false, data: null });
  const [booked, setBooked] = useState<{
    specialist: string;
    date: string;
    start: string;
    end: string;
    patient: string;
  } | null>(null);
  const [aiPreview, setAiPreview] = useState<{ loading: boolean; data: AIPrediction | null }>({ loading: false, data: null });
  const cardRef = useRef<HTMLDivElement | null>(null);

  const preselected = params.get('patient');

  const applyPatient = (p: HospitalPatient) => {
    setPatient(p);
    const vitals = p.vital_signs || {};
    setMedical((m) => ({
      ...m,
      chronic_conditions: joinMedical(p.chronic_conditions) || m.chronic_conditions,
      allergies: joinMedical(p.allergies) || m.allergies,
      current_medications: joinMedical(p.current_medications) || m.current_medications,
      blood_pressure: vitals.blood_pressure || m.blood_pressure,
      heart_rate: vitals.heart_rate || m.heart_rate,
      temperature: vitals.temperature || m.temperature,
      oxygen_saturation: vitals.oxygen_saturation || m.oxygen_saturation,
    }));
  };

  useEffect(() => {
    if (!preselected) return;
    let active = true;
    void (async () => {
      try {
        const data = await fetchHospitalPatient(preselected);
        if (!active) return;
        applyPatient(data.patient);
        setStep(1);
        setPart(0);
      } catch {
        if (active) toastError('Impossible de charger le patient pré-sélectionné.');
      }
    })();
    return () => {
      active = false;
    };
    // applyPatient ne lit que des setters stables : seul le patient pré-sélectionné compte.
  }, [preselected, toastError]);

  useEffect(() => {
    let active = true;
    const slotValid = request.date && request.start_time && request.end_time > request.start_time;
    void (async () => {
      try {
        const list = await fetchHospitalSpecialists(
          undefined,
          request.specialty || undefined,
          slotValid
            ? {
                start: new Date(`${request.date}T${request.start_time}:00`).toISOString(),
                start_time: request.start_time,
                end_time: request.end_time,
              }
            : undefined
        );
        if (active) setSpecialists(list);
      } catch {
        if (active) toastError('Impossible de charger les spécialistes.');
      }
    })();
    return () => {
      active = false;
    };
  }, [request.specialty, request.date, request.start_time, request.end_time, toastError]);

  useEffect(() => {
    const slotValid = request.date && request.start_time && request.end_time > request.start_time;
    const needsSpecialist = request.assignment_mode === 'manual';
    if (step < 3 || !slotValid || !request.specialty || (needsSpecialist && !request.specialist_id)) {
      setSlotCheck({ loading: false, data: null });
      return undefined;
    }
    let active = true;
    setSlotCheck((current) => ({ ...current, loading: true }));
    const timer = window.setTimeout(async () => {
      try {
        const data = await fetchSlotAvailability({
          start: new Date(`${request.date}T${request.start_time}:00`).toISOString(),
          start_time: request.start_time,
          end_time: request.end_time,
          specialty: request.specialty,
          specialist_id: needsSpecialist ? request.specialist_id : undefined,
        });
        if (active) setSlotCheck({ loading: false, data });
      } catch {
        if (active) setSlotCheck({ loading: false, data: null });
      }
    }, 350);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [step, request.date, request.start_time, request.end_time, request.specialty, request.assignment_mode, request.specialist_id]);

  // Réveille le modèle IA dès l'ouverture du formulaire : il sera prêt au récapitulatif.
  useEffect(() => {
    void warmUpAI();
  }, []);

  // Pré-analyse IA affichée au récapitulatif (le spécialiste recevra l'analyse définitive).
  useEffect(() => {
    if (step !== STEPS.length - 1) return undefined;
    let active = true;
    setAiPreview((current) => ({ ...current, loading: true }));
    predictCase({
      symptoms: medical.symptoms,
      observations: [request.reason, medical.gp_observations].filter(Boolean).join(' · ') || undefined,
      specialty: request.specialty || undefined,
      priority: request.priority,
      age: ageFromDob(patient?.date_of_birth ?? patientQuery.date_of_birth),
      gender: patient?.gender || undefined,
      allergies: medical.allergies || undefined,
      chronic_conditions: [medical.chronic_conditions, medical.surgical_history].filter(Boolean).join(', ') || undefined,
      current_medications: medical.current_medications || undefined,
      vitals: {
        blood_pressure: medical.blood_pressure || undefined,
        heart_rate: medical.heart_rate || undefined,
        temperature: medical.temperature || undefined,
        oxygen_saturation: medical.oxygen_saturation || undefined,
      },
      exams: exams.map((e) => `${e.exam_type} ${e.comment ?? ''}`).join('; ') || undefined,
    })
      .then((data) => active && setAiPreview({ loading: false, data }))
      .catch(() => active && setAiPreview({ loading: false, data: null }));
    return () => {
      active = false;
    };
  }, [step, medical, request.reason, request.specialty, request.priority, exams, patient, patientQuery.date_of_birth]);

  const applySuggestedSlot = (slot: SlotSuggestion) => {
    setRequest((r) => ({ ...r, date: slot.local_date, start_time: slot.start_time, end_time: slot.end_time }));
  };

  // Tarif : celui du spécialiste choisi, ou estimation de la spécialité en assignation automatique.
  useEffect(() => {
    if (step < 3 || (!request.specialty && !request.specialist_id)) return undefined;
    let active = true;
    void (async () => {
      try {
        const next = await fetchQuote({
          specialistId: request.assignment_mode === 'manual' ? request.specialist_id : undefined,
          specialty: request.specialty,
        });
        if (active) setQuote(next);
      } catch {
        if (active) setQuote(null);
      }
    })();
    return () => {
      active = false;
    };
  }, [step, request.assignment_mode, request.specialist_id, request.specialty]);

  useEffect(() => {
    if (request.priority !== 'critical') return;
    const slot = soonSlot();
    setRequest((r) => ({ ...r, date: slot.date, start_time: slot.start_time, end_time: slot.end_time }));
  }, [request.priority]);

  // Ramène le haut du formulaire à l'écran à chaque changement de partie.
  useEffect(() => {
    const el = cardRef.current;
    if (el && el.getBoundingClientRect().top < 0) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [step, part]);

  const searchPatients = async () => {
    setSearching(true);
    setSearched(true);
    try {
      const results = await fetchHospitalPatients({
        first_name: patientQuery.first_name.trim() || undefined,
        last_name: patientQuery.last_name.trim() || undefined,
        phone: patientQuery.phone.trim() || undefined,
        date_of_birth: patientQuery.date_of_birth || undefined,
      });
      setMatches(results);
      if (results.length === 0) {
        toastError('Aucun dossier trouvé. Créez un nouveau patient ou affinez la recherche.');
      }
    } catch (err) {
      toastError(getApiErrorMessage(err, 'Recherche patient impossible.'));
    } finally {
      setSearching(false);
    }
  };

  const selectedSpecialist = specialists.find((s) => s.id === request.specialist_id);
  const patientName = patient ? `${patient.first_name} ${patient.last_name}` : '';
  const currentStep = STEPS[step];
  const isLastPart = step === STEPS.length - 1 && part === currentStep.parts.length - 1;
  const progress = ((partIndex(step, part) + 1) / TOTAL_PARTS) * 100;

  const nextLabel = useMemo(() => {
    if (part < currentStep.parts.length - 1) return currentStep.parts[part + 1];
    return STEPS[step + 1]?.title;
  }, [currentStep, part, step]);

  /** Message d'erreur si la partie courante est incomplète, sinon null. */
  const validationError = useMemo((): string | null => {
    if (step === 0 && !patient) return 'Sélectionnez un patient pour continuer.';
    if (step === 1 && part === 0 && !medical.symptoms.trim()) {
      return 'Renseignez le motif principal (symptômes actuels).';
    }
    if (step === 3 && part === 0) {
      if (!request.specialty) return 'Choisissez la spécialité recherchée.';
      if (!request.reason.trim()) return 'Précisez le motif de l’avis spécialisé.';
    }
    if (step === 3 && part === 1) {
      if (request.assignment_mode === 'manual' && !request.specialist_id) {
        return 'Sélectionnez un spécialiste ou passez en assignation automatique.';
      }
      if (!request.date || !request.start_time || !request.end_time) return 'Indiquez la date et l’horaire.';
      if (request.end_time <= request.start_time) return 'L’heure de fin doit être après l’heure de début.';
      if (slotCheck.loading) return 'Vérification des disponibilités en cours…';
      const check = slotCheck.data;
      if (request.assignment_mode === 'manual' && check?.specialist && check.specialist.status !== 'available') {
        return 'Ce spécialiste n’est pas disponible sur ce créneau : veuillez contacter un autre spécialiste ou choisir un autre horaire.';
      }
      if (request.assignment_mode === 'auto' && check && check.available_count === 0) {
        return 'Aucun spécialiste disponible sur ce créneau : choisissez l’un des créneaux proposés.';
      }
    }
    if (step === 4) return validatePaymentInput(payment);
    return null;
  }, [step, part, patient, medical.symptoms, request, slotCheck, payment]);

  const goNext = () => {
    if (validationError) {
      toastError(validationError);
      return;
    }
    setDirection(1);
    if (part < currentStep.parts.length - 1) {
      setPart((p) => p + 1);
      return;
    }
    setStep((s) => Math.min(s + 1, STEPS.length - 1));
    setPart(0);
  };

  const goPrev = () => {
    setDirection(-1);
    if (part > 0) {
      setPart((p) => p - 1);
      return;
    }
    if (step === 0) return;
    const prevStep = step - 1;
    setStep(prevStep);
    setPart(STEPS[prevStep].parts.length - 1);
  };

  const jumpTo = (targetStep: number, targetPart = 0) => {
    if (partIndex(targetStep, targetPart) >= partIndex(step, part)) return;
    setDirection(-1);
    setStep(targetStep);
    setPart(targetPart);
  };

  const addExam = () => {
    if (!examDraft.exam_type) return;
    setExams((prev) => [...prev, examDraft]);
    setExamDraft({ exam_type: 'Biologie', exam_date: todayIsoDate(), comment: '' });
  };

  const onSubmit = async () => {
    if (!patientName || !request.specialty) {
      toastError('Patient et spécialité sont requis.');
      return;
    }
    setSaving(true);
    try {
      if (patient) {
        await updateHospitalPatient(patient.id, {
          allergies: medical.allergies || undefined,
          chronic_conditions: [medical.chronic_conditions, medical.surgical_history]
            .filter(Boolean)
            .join(', ') || undefined,
          current_medications: medical.current_medications || undefined,
          vital_signs: {
            blood_pressure: medical.blood_pressure || undefined,
            heart_rate: medical.heart_rate || undefined,
            temperature: medical.temperature || undefined,
            oxygen_saturation: medical.oxygen_saturation || undefined,
          },
        });
      }
      const created = await bookHospitalTeleconsult({
        assignment_mode: request.assignment_mode,
        specialist_id: request.assignment_mode === 'manual' ? request.specialist_id : undefined,
        specialty: request.specialty,
        patient_id: patient?.id,
        patient_name: patientName,
        date: new Date(`${request.date}T${request.start_time}:00`).toISOString(),
        start_time: request.start_time,
        end_time: request.end_time,
        priority: request.priority,
        notes: medical.symptoms.trim(),
        gp_observations: [request.reason.trim(), medical.gp_observations.trim()].filter(Boolean).join('\n'),
        exams,
        requesting_facility: request.requesting_facility.trim() || undefined,
        payment,
      });
      const assigned = specialists.find((s) => s.id === created.doctor_id);
      setBooked({
        specialist: assigned ? `Dr. ${assigned.first_name} ${assigned.last_name}` : 'Spécialiste assigné',
        date: request.date,
        start: request.start_time,
        end: request.end_time,
        patient: patientName,
      });
    } catch (err) {
      const unavailable = getUnavailableDetail(err);
      if (unavailable) {
        // Le créneau a été pris entre-temps : retour au choix du créneau avec les propositions.
        setSlotCheck({
          loading: false,
          data: {
            available_count: 0,
            available: unavailable.alternatives,
            specialist:
              request.assignment_mode === 'manual' ? { id: request.specialist_id, status: 'busy' } : null,
            suggestions: unavailable.suggestions,
          },
        });
        setDirection(-1);
        setStep(3);
        setPart(1);
        toastError(unavailable.message);
      } else {
        toastError(getApiErrorMessage(err, 'Échec de la soumission.'));
      }
    } finally {
      setSaving(false);
    }
  };

  const renderPart = (): ReactNode => {
    if (step === 0) {
      return (
        <div className="space-y-5">
          <SectionCard icon={<Search className="h-4 w-4" />} title="Recherche du patient">
            <p className="-mt-2 mb-4 text-sm text-[#6B7280]">
              Vérifiez d’abord si le dossier existe déjà pour éviter les doublons.
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              <FieldLabel label="Nom">
                <Input
                  className={inputClass}
                  placeholder="Ex: Dupont"
                  value={patientQuery.last_name}
                  onChange={(e) => setPatientQuery((q) => ({ ...q, last_name: e.target.value }))}
                />
              </FieldLabel>
              <FieldLabel label="Prénom">
                <Input
                  className={inputClass}
                  placeholder="Ex: Jean"
                  value={patientQuery.first_name}
                  onChange={(e) => setPatientQuery((q) => ({ ...q, first_name: e.target.value }))}
                />
              </FieldLabel>
              <FieldLabel label="Date de naissance">
                <Input
                  type="date"
                  className={inputClass}
                  value={patientQuery.date_of_birth}
                  onChange={(e) => setPatientQuery((q) => ({ ...q, date_of_birth: e.target.value }))}
                />
              </FieldLabel>
              <FieldLabel label="Téléphone">
                <Input
                  className={inputClass}
                  placeholder="Ex: 06 12 34 56 78"
                  value={patientQuery.phone}
                  onChange={(e) => setPatientQuery((q) => ({ ...q, phone: e.target.value }))}
                />
              </FieldLabel>
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <Link
                to={ROUTES.HOSPITAL_PATIENTS}
                className="inline-flex items-center gap-2 text-sm font-medium text-[var(--primary)] hover:underline"
              >
                <UserPlus className="h-4 w-4" />
                Créer un nouveau patient
              </Link>
              <Button
                type="button"
                disabled={searching}
                className="h-11 rounded-lg bg-[var(--primary)] px-5 hover:bg-[var(--primary-dark)]"
                onClick={() => void searchPatients()}
              >
                <Search className="mr-2 h-4 w-4" />
                {searching ? 'Recherche…' : 'Rechercher'}
              </Button>
            </div>
          </SectionCard>

          {searched && (
            <div className="space-y-2.5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#9CA3AF]">
                Résultats ({matches.length})
              </p>
              {matches.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#E5E7EB] px-4 py-6 text-center text-sm text-[#6B7280]">
                  Aucun patient trouvé pour ces critères.
                </div>
              ) : (
                <ul className="max-h-[280px] space-y-2 overflow-y-auto pr-1">
                  {matches.map((p) => {
                    const selected = patient?.id === p.id;
                    return (
                      <li
                        key={p.id}
                        className={cn(
                          'flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-white px-4 py-3',
                          selected ? 'border-[var(--primary)] bg-[var(--primary-light)]/40' : 'border-[#EEF0F4]'
                        )}
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#F3F4F6] text-sm font-semibold text-[#4B5563]">
                            {initials(p)}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-[#111827]">
                              {p.first_name} {p.last_name}
                            </p>
                            <p className="mt-0.5 text-xs text-[#6B7280]">
                              {formatDob(p.date_of_birth)} · {p.phone || 'Sans téléphone'}
                            </p>
                          </div>
                        </div>
                        <Button
                          type="button"
                          variant="outline"
                          className={cn(
                            'h-9 rounded-lg border-[var(--primary)] text-[var(--primary)] hover:bg-[var(--primary-light)]',
                            selected && 'bg-[var(--primary)] text-white hover:bg-[var(--primary-dark)] hover:text-white'
                          )}
                          onClick={() => applyPatient(p)}
                        >
                          {selected ? (
                            <>
                              <Check className="mr-1.5 h-4 w-4" />
                              Sélectionné
                            </>
                          ) : (
                            'Sélectionner'
                          )}
                        </Button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          )}
        </div>
      );
    }

    if (step === 1 && part === 0) {
      return (
        <div className="space-y-4">
          <SectionCard icon={<HeartPulse className="h-4 w-4" />} title="Motif de consultation">
            <div className="grid gap-4 sm:grid-cols-2">
              <FieldLabel label="Symptômes actuels *">
                <textarea
                  className={compactTextarea}
                  placeholder="Décrire brièvement les symptômes…"
                  value={medical.symptoms}
                  onChange={(e) => setMedical((m) => ({ ...m, symptoms: e.target.value }))}
                />
              </FieldLabel>
              <FieldLabel label="Observations sur place">
                <textarea
                  className={compactTextarea}
                  placeholder="Constaté par le médecin / l’infirmier…"
                  value={medical.gp_observations}
                  onChange={(e) => setMedical((m) => ({ ...m, gp_observations: e.target.value }))}
                />
              </FieldLabel>
            </div>
          </SectionCard>
          <SectionCard icon={<History className="h-4 w-4" />} title="Antécédents">
            <div className="grid gap-4 sm:grid-cols-2">
              <FieldLabel label="Médicaux">
                <textarea
                  className={compactTextarea}
                  placeholder="HTA, diabète…"
                  value={medical.chronic_conditions}
                  onChange={(e) => setMedical((m) => ({ ...m, chronic_conditions: e.target.value }))}
                />
              </FieldLabel>
              <FieldLabel label="Chirurgicaux">
                <textarea
                  className={compactTextarea}
                  placeholder="Opérations passées…"
                  value={medical.surgical_history}
                  onChange={(e) => setMedical((m) => ({ ...m, surgical_history: e.target.value }))}
                />
              </FieldLabel>
            </div>
          </SectionCard>
        </div>
      );
    }

    if (step === 1 && part === 1) {
      return (
        <div className="space-y-4">
          <SectionCard icon={<Link2 className="h-4 w-4" />} title="Allergies & traitements">
            <div className="grid gap-4 sm:grid-cols-2">
              <FieldLabel
                label={
                  <span className="flex items-center gap-2">
                    Allergies connues
                    <span className="rounded-full bg-[#FEE2E2] px-2 py-0.5 text-[10px] font-semibold text-[#DC2626]">
                      Important
                    </span>
                  </span>
                }
              >
                <textarea
                  className={compactTextarea}
                  placeholder="Pénicilline, arachides…"
                  value={medical.allergies}
                  onChange={(e) => setMedical((m) => ({ ...m, allergies: e.target.value }))}
                />
              </FieldLabel>
              <FieldLabel label="Traitement en cours">
                <textarea
                  className={compactTextarea}
                  placeholder="Médicaments pris actuellement…"
                  value={medical.current_medications}
                  onChange={(e) => setMedical((m) => ({ ...m, current_medications: e.target.value }))}
                />
              </FieldLabel>
            </div>
          </SectionCard>
          <SectionCard icon={<Activity className="h-4 w-4" />} title="Constantes vitales (optionnel)">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <FieldLabel label="TA (mmHg)">
                <Input
                  className={inputClass}
                  placeholder="120/80"
                  value={medical.blood_pressure}
                  onChange={(e) => setMedical((m) => ({ ...m, blood_pressure: e.target.value }))}
                />
              </FieldLabel>
              <FieldLabel label="FC (bpm)">
                <Input
                  className={inputClass}
                  placeholder="72"
                  value={medical.heart_rate}
                  onChange={(e) => setMedical((m) => ({ ...m, heart_rate: e.target.value }))}
                />
              </FieldLabel>
              <FieldLabel label="T° (°C)">
                <Input
                  className={inputClass}
                  placeholder="37.2"
                  value={medical.temperature}
                  onChange={(e) => setMedical((m) => ({ ...m, temperature: e.target.value }))}
                />
              </FieldLabel>
              <FieldLabel label="SpO2 (%)">
                <Input
                  className={inputClass}
                  placeholder="98"
                  value={medical.oxygen_saturation}
                  onChange={(e) => setMedical((m) => ({ ...m, oxygen_saturation: e.target.value }))}
                />
              </FieldLabel>
            </div>
          </SectionCard>
        </div>
      );
    }

    if (step === 2) {
      return (
        <SectionCard icon={<ClipboardList className="h-4 w-4" />} title="Examens réalisés">
          <p className="-mt-2 mb-4 text-sm text-[#6B7280]">
            Ajoutez les examens déjà faits. Étape facultative : cliquez sur « Suivant » s’il n’y en a pas.
          </p>
          <div className="grid gap-3 sm:grid-cols-[1.2fr_150px_1fr_auto]">
            <FieldLabel label="Type">
              <select
                className={cn(selectClass, 'h-11 rounded-lg border-[#E5E7EB]')}
                value={examDraft.exam_type}
                onChange={(e) => setExamDraft((d) => ({ ...d, exam_type: e.target.value }))}
              >
                {EXAM_TYPES.map((type) => (
                  <option key={type}>{type}</option>
                ))}
              </select>
            </FieldLabel>
            <FieldLabel label="Date">
              <Input
                type="date"
                className={inputClass}
                value={examDraft.exam_date}
                onChange={(e) => setExamDraft((d) => ({ ...d, exam_date: e.target.value }))}
              />
            </FieldLabel>
            <FieldLabel label="Commentaire">
              <Input
                className={inputClass}
                value={examDraft.comment || ''}
                onChange={(e) => setExamDraft((d) => ({ ...d, comment: e.target.value }))}
                placeholder="NFS, radio…"
              />
            </FieldLabel>
            <div className="flex items-end">
              <Button type="button" variant="outline" className="h-11 w-full rounded-lg" onClick={addExam}>
                <Plus className="mr-1 h-4 w-4" />
                Ajouter
              </Button>
            </div>
          </div>
          {exams.length > 0 && (
            <ul className="mt-4 max-h-[220px] space-y-2 overflow-y-auto pr-1">
              {exams.map((exam, index) => (
                <li
                  key={`${exam.exam_type}-${index}`}
                  className="flex items-center justify-between rounded-xl border border-[#EEF0F4] px-4 py-2.5"
                >
                  <div>
                    <p className="text-sm font-semibold text-[#111827]">{exam.exam_type}</p>
                    <p className="text-xs text-[#6B7280]">
                      {exam.exam_date || 'Sans date'} · {exam.comment || 'Sans commentaire'}
                    </p>
                  </div>
                  <button
                    type="button"
                    aria-label={`Retirer l’examen ${exam.exam_type}`}
                    onClick={() => setExams((list) => list.filter((_, i) => i !== index))}
                    className="text-[#E05573]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>
      );
    }

    if (step === 3 && part === 0) {
      return (
        <div className="space-y-4">
          <SectionCard icon={<Stethoscope className="h-4 w-4" />} title="Spécialité & urgence">
            <div className="grid gap-4 sm:grid-cols-2">
              <FieldLabel label="Spécialité recherchée *">
                <select
                  className={cn(selectClass, 'h-11 rounded-lg border-[#E5E7EB]')}
                  value={request.specialty}
                  onChange={(e) => setRequest((r) => ({ ...r, specialty: e.target.value, specialist_id: '' }))}
                >
                  <option value="">Choisir</option>
                  {SPECIALTIES.map((item) => (
                    <option key={item}>{item}</option>
                  ))}
                </select>
              </FieldLabel>
              <FieldLabel label="Établissement demandeur">
                <Input
                  className={inputClass}
                  value={request.requesting_facility}
                  onChange={(e) => setRequest((r) => ({ ...r, requesting_facility: e.target.value }))}
                />
              </FieldLabel>
            </div>
            <div className="mt-4">
              <p className="mb-2 text-sm font-medium text-[#374151]">Niveau d’urgence</p>
              <div className="flex flex-wrap gap-2">
                {PRIORITIES.map((value) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setRequest((r) => ({ ...r, priority: value }))}
                    className={cn(
                      'rounded-full px-3 py-1.5 text-xs font-semibold',
                      request.priority === value ? 'bg-[var(--primary)] text-white' : PRIORITY_TONE[value]
                    )}
                  >
                    {PRIORITY_LABEL[value]}
                  </button>
                ))}
              </div>
              {request.priority === 'critical' && (
                <p className="mt-2 text-xs text-[#C2410C]">
                  Urgence critique : le créneau est automatiquement placé dans les prochaines minutes.
                </p>
              )}
            </div>
          </SectionCard>
          <SectionCard icon={<FileText className="h-4 w-4" />} title="Motif de l’avis">
            <FieldLabel label="Pourquoi cet avis est nécessaire maintenant *">
              <textarea
                className={compactTextarea}
                placeholder="Question posée au spécialiste…"
                value={request.reason}
                onChange={(e) => setRequest((r) => ({ ...r, reason: e.target.value }))}
              />
            </FieldLabel>
          </SectionCard>
        </div>
      );
    }

    if (step === 3 && part === 1) {
      return (
        <div className="space-y-4">
          <SectionCard icon={<Sparkles className="h-4 w-4" />} title="Choix du spécialiste">
            <div className="grid gap-3 sm:grid-cols-2">
              <ChoiceCard
                active={request.assignment_mode === 'auto'}
                title="Assignation automatique"
                description="Le spécialiste disponible le moins chargé sur ce créneau."
                onClick={() => setRequest((r) => ({ ...r, assignment_mode: 'auto', specialist_id: '' }))}
              />
              <ChoiceCard
                active={request.assignment_mode === 'manual'}
                title="Choix manuel"
                description="Sélectionnez un spécialiste connu."
                onClick={() => setRequest((r) => ({ ...r, assignment_mode: 'manual' }))}
              />
            </div>
            {request.assignment_mode === 'manual' && (
              <div className="mt-3 grid max-h-[220px] gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
                {specialists.map((s) => (
                  <ChoiceCard
                    key={s.id}
                    active={request.specialist_id === s.id}
                    title={`Dr. ${s.first_name} ${s.last_name}`}
                    description={`${s.specialty || 'Spécialiste'}${s.city ? ` · ${s.city}` : ''}${
                      s.consultation_fee ? ` · ${formatXaf(s.consultation_fee)}` : ''
                    }`}
                    badge={
                      s.availability === 'busy'
                        ? { label: 'Occupé sur ce créneau', tone: 'bg-[#FFEAF0] text-[#E05573]' }
                        : s.availability === 'off'
                          ? { label: 'Non disponible', tone: 'bg-[#FFF6DC] text-[#B45309]' }
                          : s.availability === 'available'
                            ? { label: 'Disponible', tone: 'bg-[#E8F6F3] text-[#2B8C7E]' }
                            : undefined
                    }
                    onClick={() =>
                      setRequest((r) => ({ ...r, specialist_id: s.id, specialty: r.specialty || s.specialty || '' }))
                    }
                  />
                ))}
                {specialists.length === 0 && (
                  <p className="text-sm text-[#6B7280] sm:col-span-2">Aucun spécialiste validé pour cette spécialité.</p>
                )}
              </div>
            )}
          </SectionCard>
          <SectionCard icon={<CalendarClock className="h-4 w-4" />} title="Créneau souhaité">
            <div className="grid gap-3 sm:grid-cols-3">
              <FieldLabel label="Date">
                <Input
                  type="date"
                  min={todayIsoDate()}
                  className={inputClass}
                  value={request.date}
                  onChange={(e) => setRequest((r) => ({ ...r, date: e.target.value }))}
                />
              </FieldLabel>
              <FieldLabel label="Début">
                <Input
                  type="time"
                  className={inputClass}
                  value={request.start_time}
                  onChange={(e) => setRequest((r) => ({ ...r, start_time: e.target.value }))}
                />
              </FieldLabel>
              <FieldLabel label="Fin">
                <Input
                  type="time"
                  className={inputClass}
                  value={request.end_time}
                  onChange={(e) => setRequest((r) => ({ ...r, end_time: e.target.value }))}
                />
              </FieldLabel>
            </div>
            <div className="mt-4">
              <SlotAvailabilityPanel
                mode={request.assignment_mode}
                loading={slotCheck.loading}
                data={slotCheck.data}
                specialistName={
                  selectedSpecialist ? `Dr. ${selectedSpecialist.first_name} ${selectedSpecialist.last_name}` : undefined
                }
                onPickSlot={applySuggestedSlot}
                onPickSpecialist={(id) => setRequest((r) => ({ ...r, specialist_id: id }))}
              />
            </div>
          </SectionCard>
        </div>
      );
    }

    if (step === 4) {
      return (
        <div className="space-y-4">
          <SectionCard icon={<CreditCard className="h-4 w-4" />} title="Montant de la téléconsultation">
            <div className="flex flex-wrap items-end justify-between gap-3 rounded-xl bg-[var(--surface-muted)] px-4 py-3">
              <div>
                <p className="text-xs text-[#6B7280]">
                  {quote?.specialist_name
                    ? `Honoraires de ${quote.specialist_name}`
                    : `Tarif ${request.specialty ? `moyen en ${request.specialty}` : 'indicatif'}`}
                </p>
                <p className="mt-0.5 text-2xl font-bold text-[#111827]">{quote ? formatXaf(quote.amount) : '—'}</p>
              </div>
              {quote?.estimated && (
                <p className="max-w-[260px] text-[11px] text-[#6B7280]">
                  Assignation automatique : le montant définitif est celui du spécialiste assigné.
                </p>
              )}
            </div>
          </SectionCard>
          <SectionCard icon={<CreditCard className="h-4 w-4" />} title="Moyen de paiement">
            <PaymentMethodPicker value={payment} onChange={setPayment} />
          </SectionCard>
        </div>
      );
    }

    return (
      <SectionCard icon={<Check className="h-4 w-4" />} title="Vérification finale">
        <p className="-mt-2 mb-4 text-sm text-[#6B7280]">
          Vérifiez les informations. À l’envoi, le résumé IA est généré et le spécialiste est notifié.
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          <RecapCard title="Patient" icon={<UserRound className="h-4 w-4" />} onEdit={() => jumpTo(0)}>
            {patientName || '—'}
            {patient?.insurance_number ? ` · ${patient.insurance_number}` : ''}
          </RecapCard>
          <RecapCard title="Urgence / spécialité" onEdit={() => jumpTo(3, 0)}>
            {PRIORITY_LABEL[request.priority]} · {request.specialty || '—'}
          </RecapCard>
          <RecapCard title="Assignation" onEdit={() => jumpTo(3, 1)}>
            {request.assignment_mode === 'auto'
              ? 'Automatique'
              : selectedSpecialist
                ? `Dr. ${selectedSpecialist.first_name} ${selectedSpecialist.last_name}`
                : 'Manuel'}
          </RecapCard>
          <RecapCard title="Créneau" onEdit={() => jumpTo(3, 1)}>
            {formatRecapDate(request.date)} · {request.start_time}–{request.end_time}
          </RecapCard>
          <RecapCard title="Paiement" icon={<CreditCard className="h-4 w-4" />} onEdit={() => jumpTo(4)}>
            {quote ? formatXaf(quote.amount) : '—'} · {METHOD_LABEL[payment.method]}
          </RecapCard>
        </div>
        <div className="mt-3 space-y-1.5 rounded-xl bg-[#F9FAFB] p-4 text-sm text-[#111827]">
          <p className="line-clamp-2">
            <span className="font-semibold">Symptômes :</span> {medical.symptoms || '—'}
          </p>
          <p className="line-clamp-2">
            <span className="font-semibold">Motif d’avis :</span> {request.reason || '—'}
          </p>
          <p>
            <span className="font-semibold">Examens :</span>{' '}
            {exams.length ? exams.map((e) => e.exam_type).join(', ') : 'Aucun'}
          </p>
        </div>
        <div className="mt-3 space-y-2">
          <AIPredictionCard prediction={aiPreview.data} loading={aiPreview.loading} compact />
          {aiPreview.data &&
            PRIORITIES.indexOf(aiPreview.data.suggested_priority) > PRIORITIES.indexOf(request.priority) && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--tone-amber-fg)]/30 bg-[var(--tone-amber-bg)] px-4 py-2.5 text-sm text-[var(--tone-amber-fg)]">
                <span>
                  L’IA suggère une priorité <strong>{PRIORITY_LABEL[aiPreview.data.suggested_priority]}</strong> au lieu de{' '}
                  {PRIORITY_LABEL[request.priority].toLowerCase()}.
                </span>
                <button
                  type="button"
                  onClick={() => setRequest((r) => ({ ...r, priority: aiPreview.data!.suggested_priority }))}
                  className="rounded-lg bg-white/70 px-3 py-1 text-xs font-semibold text-[#9A6B00] hover:bg-white"
                >
                  Appliquer
                </button>
              </div>
            )}
        </div>
      </SectionCard>
    );
  };

  return (
    <div className="mx-auto max-w-6xl space-y-5 pb-8">
      {booked && (
        <Celebration
          title="Téléconsultation réservée !"
          subtitle={
            payment.method === 'invoice'
              ? 'La demande est partie : le spécialiste vient d’être notifié. Le règlement sera ajouté à votre facture mensuelle.'
              : 'Paiement confirmé et demande envoyée : le spécialiste vient d’être notifié.'
          }
          details={[
            { label: 'Patient', value: booked.patient },
            { label: 'Spécialiste', value: booked.specialist },
            { label: 'Créneau', value: `${formatRecapDate(booked.date)} · ${booked.start}–${booked.end}` },
            {
              label: 'Paiement',
              value: `${quote ? formatXaf(quote.amount) : ''} · ${METHOD_LABEL[payment.method]}`,
            },
          ]}
          actions={
            <>
              <Button variant="outline" className="h-11 rounded-xl px-5" onClick={() => navigate(ROUTES.HOSPITAL_DASHBOARD)}>
                Tableau de bord
              </Button>
              <Button
                className="h-11 rounded-xl bg-[var(--primary)] px-5 font-semibold hover:bg-[var(--primary-dark)]"
                onClick={() => navigate(ROUTES.HOSPITAL_REQUESTS)}
              >
                Suivre la demande
              </Button>
            </>
          }
          footnote="Vous recevrez une notification dès que le spécialiste aura accepté la téléconsultation."
        />
      )}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-[26px] font-bold tracking-tight text-[#111827]">Nouvelle demande</h1>
          <p className="mt-1 text-sm text-[#6B7280]">
            Étape {step + 1} sur {STEPS.length} · {currentStep.title}
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          className="h-10 rounded-lg border-[#E5E7EB] bg-white text-[#374151] hover:bg-[#F9FAFB]"
          onClick={() => navigate(ROUTES.HOSPITAL_DASHBOARD)}
        >
          Annuler
        </Button>
      </div>

      <div
        ref={cardRef}
        className="scroll-mt-4 overflow-hidden rounded-2xl border border-[#EEF0F4] bg-white shadow-[0_8px_30px_rgba(17,24,39,0.06)]"
      >
        {/* Progression globale */}
        <div className="h-1 w-full bg-[#EEF0F4]">
          <motion.div
            className="h-full bg-[var(--primary)]"
            initial={false}
            animate={{ width: `${progress}%` }}
            transition={{ duration: 0.35, ease: 'easeOut' }}
          />
        </div>

        <div className="grid lg:grid-cols-[230px_minmax(0,1fr)]">
          {/* Stepper vertical (desktop) */}
          <aside className="hidden border-r border-[#EEF0F4] bg-[#FAFBFC] p-5 lg:block">
            <ol className="relative">
              {STEPS.map((item, i) => {
                const done = i < step;
                const active = i === step;
                return (
                  <li key={item.title} className="relative flex gap-3 pb-6 last:pb-0">
                    {i < STEPS.length - 1 && (
                      <span
                        className={cn(
                          'absolute left-[11px] top-7 h-[calc(100%-18px)] w-px',
                          done ? 'bg-[var(--primary)]' : 'bg-[#E5E7EB]'
                        )}
                      />
                    )}
                    <div className="relative z-[1] flex w-full items-start gap-3">
                      <button
                        type="button"
                        disabled={!done}
                        onClick={() => jumpTo(i)}
                        aria-label={`Revenir à l’étape ${item.title}`}
                        className={cn(
                          'mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 text-[11px] disabled:cursor-default',
                          done && 'border-[var(--primary)] bg-[var(--primary)] text-white',
                          active && 'border-[var(--primary)] bg-white text-[var(--primary)]',
                          !done && !active && 'border-[#D1D5DB] bg-white text-transparent'
                        )}
                      >
                        {done ? (
                          <Check className="h-3.5 w-3.5" strokeWidth={3} />
                        ) : active ? (
                          <span className="h-2 w-2 rounded-full bg-[var(--primary)]" />
                        ) : null}
                      </button>
                      <div className="min-w-0 pt-0.5">
                        <button
                          type="button"
                          disabled={!done}
                          onClick={() => jumpTo(i)}
                          className={cn(
                            'block text-left text-sm font-semibold disabled:cursor-default',
                            active || done ? 'text-[var(--primary)]' : 'text-[#9CA3AF]'
                          )}
                        >
                          {item.title}
                        </button>
                        <span className="mt-0.5 block text-[11px] text-[#9CA3AF]">
                          {done && i === 0 && patientName ? patientName : item.hint}
                        </span>
                        {active && item.parts.length > 1 && (
                          <ul className="mt-2 space-y-1.5">
                            {item.parts.map((label, p) => (
                              <li key={label}>
                                <button
                                  type="button"
                                  disabled={p >= part}
                                  onClick={() => jumpTo(i, p)}
                                  className={cn(
                                    'flex items-center gap-2 text-left text-xs disabled:cursor-default',
                                    p === part
                                      ? 'font-semibold text-[#111827]'
                                      : p < part
                                        ? 'text-[var(--primary)]'
                                        : 'text-[#9CA3AF]'
                                  )}
                                >
                                  <span
                                    className={cn(
                                      'h-1.5 w-1.5 rounded-full',
                                      p <= part ? 'bg-[var(--primary)]' : 'bg-[#D1D5DB]'
                                    )}
                                  />
                                  {label}
                                </button>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ol>
          </aside>

          <div className="flex min-h-[460px] flex-col p-5 sm:p-7">
            {/* Stepper compact (mobile / tablette) */}
            <div className="mb-4 flex items-center gap-1.5 lg:hidden" aria-hidden="true">
              {STEPS.map((item, i) => (
                <span
                  key={item.title}
                  className={cn(
                    'h-1.5 flex-1 rounded-full',
                    i < step ? 'bg-[var(--primary)]' : i === step ? 'bg-[var(--primary)]/60' : 'bg-[#E5E7EB]'
                  )}
                />
              ))}
            </div>

            {/* En-tête de la partie courante */}
            <div className="mb-5 flex flex-wrap items-end justify-between gap-2">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--primary)]">
                  {currentStep.title}
                  {currentStep.parts.length > 1 && ` · Partie ${part + 1}/${currentStep.parts.length}`}
                </p>
                <h2 className="mt-1 text-lg font-semibold text-[#111827]">{currentStep.parts[part]}</h2>
              </div>
              {currentStep.parts.length > 1 && (
                <div className="flex gap-1.5">
                  {currentStep.parts.map((label, p) => (
                    <span
                      key={label}
                      className={cn(
                        'h-1.5 w-8 rounded-full transition-colors',
                        p <= part ? 'bg-[var(--primary)]' : 'bg-[#E5E7EB]'
                      )}
                    />
                  ))}
                </div>
              )}
            </div>

            <div className="relative flex-1 overflow-hidden">
              <AnimatePresence mode="wait" initial={false} custom={direction}>
                <motion.div
                  key={`${step}-${part}`}
                  custom={direction}
                  initial={{ opacity: 0, x: direction * 32 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: direction * -32 }}
                  transition={{ duration: 0.22, ease: 'easeOut' }}
                >
                  {renderPart()}
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Navigation */}
            <div className="mt-6 flex items-center justify-between gap-3 border-t border-[#EEF0F4] pt-5">
              <Button
                type="button"
                variant="outline"
                disabled={step === 0 && part === 0}
                className="h-11 rounded-lg border-[#E5E7EB]"
                onClick={goPrev}
              >
                <ArrowLeft className="mr-1.5 h-4 w-4" />
                Précédent
              </Button>
              {isLastPart ? (
                <Button
                  type="button"
                  disabled={saving}
                  className="h-11 rounded-lg bg-[var(--primary)] px-6 hover:bg-[var(--primary-dark)]"
                  onClick={() => void onSubmit()}
                >
                  {saving
                    ? 'Envoi…'
                    : payment.method === 'invoice'
                      ? 'Envoyer la demande'
                      : `Payer${quote ? ` ${formatXaf(quote.amount)}` : ''} et envoyer`}
                </Button>
              ) : (
                <Button
                  type="button"
                  className="h-11 max-w-[70%] rounded-lg bg-[var(--primary)] px-5 hover:bg-[var(--primary-dark)]"
                  onClick={goNext}
                >
                  <span className="truncate">
                    Suivant<span className="hidden sm:inline"> : {nextLabel}</span>
                  </span>
                  <ArrowRight className="ml-1.5 h-4 w-4 shrink-0" />
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function formatRecapDate(value: string) {
  try {
    return format(new Date(`${value}T12:00:00`), 'dd MMM yyyy', { locale: fr });
  } catch {
    return value;
  }
}

function FieldLabel({ label, children }: { label: ReactNode; children: ReactNode }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-sm font-medium text-[#374151]">{label}</span>
      {children}
    </label>
  );
}

function SectionCard({ icon, title, children }: { icon: ReactNode; title: string; children: ReactNode }) {
  return (
    <section className="rounded-xl border border-[#EEF0F4] bg-white p-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)] sm:p-5">
      <header className="mb-4 flex items-center gap-2">
        <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--primary-light)] text-[var(--primary)]">
          {icon}
        </span>
        <h3 className="text-base font-semibold text-[var(--primary)]">{title}</h3>
      </header>
      {children}
    </section>
  );
}

function ChoiceCard({
  active,
  title,
  description,
  onClick,
  disabled,
  badge,
}: {
  active: boolean;
  title: string;
  description: string;
  onClick: () => void;
  disabled?: boolean;
  badge?: { label: string; tone: string };
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        'rounded-xl border p-3.5 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-55',
        active ? 'border-[var(--primary)] bg-[var(--primary-light)]' : 'border-[#EEF0F4] hover:border-[var(--primary)]/40'
      )}
    >
      <span className="flex items-start justify-between gap-2">
        <span className="text-sm font-semibold text-[#111827]">{title}</span>
        {badge && (
          <span className={cn('shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold', badge.tone)}>{badge.label}</span>
        )}
      </span>
      <span className="mt-0.5 block text-xs text-[#6B7280]">{description}</span>
    </button>
  );
}

function RecapCard({
  title,
  children,
  icon,
  onEdit,
}: {
  title: string;
  children: ReactNode;
  icon?: ReactNode;
  onEdit?: () => void;
}) {
  return (
    <div className="rounded-xl border border-[#EEF0F4] bg-white p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.06em] text-[#9CA3AF]">
          {icon}
          {title}
        </p>
        {onEdit && (
          <button type="button" onClick={onEdit} className="text-xs font-medium text-[var(--primary)] hover:underline">
            Modifier
          </button>
        )}
      </div>
      <p className="mt-2 text-sm font-medium text-[#111827]">{children}</p>
    </div>
  );
}
