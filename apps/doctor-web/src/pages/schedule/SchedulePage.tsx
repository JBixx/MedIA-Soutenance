import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  CalendarCheck,
  CalendarDays,
  CalendarPlus,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  Edit3,
  Hourglass,
  MapPin,
  Phone,
  Plus,
  Search,
  Settings2,
  Trash2,
  User,
  Video,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useToast } from '@/components/ui/toast';
import { getApiErrorMessage } from '@/services/api/auth';
import { parseAvailableDays } from '@/utils/availableDays';
import { fetchDoctorBilling, STATUS_LABEL as PAYMENT_STATUS_LABEL, type DoctorPaymentRow } from '@/services/api/billing';
import {
  createAppointment,
  deleteAppointment as deleteAppointmentApi,
  fetchAppointments,
  updateAppointment as updateAppointmentApi,
  type ApiAppointment,
} from '@/services/api/consultations';
import { fetchDoctorProfile, updateDoctorProfile } from '@/services/api/doctors';
import { VideoInterface } from '@/pages/consultation/components/VideoInterface';
import { useAuthStore } from '@/store/authStore';
import { createTeleconsultationRoom, hospitalJoinUrl } from '@/services/api/teleconsultation';
import {
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  format,
  isSameMonth,
  isSameDay,
  isToday,
  addMonths,
  subMonths,
  addWeeks,
  subWeeks,
  parseISO,
} from 'date-fns';
import { fr } from 'date-fns/locale';

/* ── Types ── */
type AppointmentType = 'consultation' | 'followup' | 'emergency' | 'teleconsultation' | 'availability';

interface Appointment {
  id: string;
  title: string;
  patient: string;
  patientId?: string;
  date: string; // ISO date string
  startTime: string; // HH:mm
  endTime: string;   // HH:mm
  type: AppointmentType;
  location: string;
  roomId?: string;
  notes?: string;
  status: string;
}

type ViewMode = 'month' | 'week';

/* ── Couleurs par type (tokens compatibles mode sombre) ── */
const typeConfig: Record<AppointmentType, { label: string; dot: string; chip: string; bar: string }> = {
  consultation: {
    label: 'Consultation',
    dot: 'bg-[#3B82F6]',
    chip: 'bg-[#EFF6FF] text-[#1D4ED8] dark:bg-[#1c2a47] dark:text-[#9CBCFF]',
    bar: 'border-l-[#3B82F6]',
  },
  followup: {
    label: 'Suivi',
    dot: 'bg-[#10B981]',
    chip: 'bg-[#ECFDF5] text-[#047857] dark:bg-[#16332a] dark:text-[#7EE2B8]',
    bar: 'border-l-[#10B981]',
  },
  emergency: {
    label: 'Urgence',
    dot: 'bg-[#EF4444]',
    chip: 'bg-[#FEF2F2] text-[#B91C1C] dark:bg-[#3a1f1f] dark:text-[#F8A5A5]',
    bar: 'border-l-[#EF4444]',
  },
  teleconsultation: {
    label: 'Téléconsultation',
    dot: 'bg-[#8B5CF6]',
    chip: 'bg-[#F5F3FF] text-[#6D28D9] dark:bg-[#2a2342] dark:text-[#C4B5FD]',
    bar: 'border-l-[#8B5CF6]',
  },
  availability: {
    label: 'Créneau libre',
    dot: 'bg-[#14B8A6]',
    chip: 'bg-[#F0FDFA] text-[#0F766E] dark:bg-[#15302d] dark:text-[#7DDCD0]',
    bar: 'border-l-[#14B8A6]',
  },
};

const FIELD =
  'h-10 w-full rounded-lg border border-[var(--border)] bg-[var(--bg-card)] px-3 text-sm font-normal text-[var(--text-primary)] outline-none transition-colors placeholder:text-[var(--text-muted)] focus:border-[var(--primary)] focus:ring-2 focus:ring-[rgb(var(--primary-rgb)/0.15)]';
const LABEL = 'block text-xs font-semibold text-[var(--text-secondary)]';
const NAV_BTN =
  'inline-flex h-8 w-8 items-center justify-center text-[var(--text-secondary)] hover:bg-[var(--surface-muted)] hover:text-[var(--text-primary)]';
const ICON_BTN =
  'inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--text-muted)] transition-colors hover:bg-[var(--surface-muted)] hover:text-[var(--text-primary)]';
const BADGE = 'inline-flex items-center rounded-md px-1.5 py-0.5 text-[10px] font-semibold';

const WEEKDAY_OPTIONS = [
  { id: 'lun', label: 'Lun' },
  { id: 'mar', label: 'Mar' },
  { id: 'mer', label: 'Mer' },
  { id: 'jeu', label: 'Jeu' },
  { id: 'ven', label: 'Ven' },
  { id: 'sam', label: 'Sam' },
  { id: 'dim', label: 'Dim' },
];

function normalizeAppointmentType(type?: string): AppointmentType {
  if (type === 'followup' || type === 'emergency' || type === 'teleconsultation' || type === 'availability') {
    return type;
  }
  return 'consultation';
}

function appointmentsFingerprint(items: Appointment[]) {
  return items
    .map((a) => `${a.id}:${a.status}:${a.startTime}:${a.endTime}:${a.date}:${a.type}`)
    .sort()
    .join('|');
}

/* ── Component ── */
export function SchedulePage() {
  const doctorUser = useAuthStore((s) => s.user);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [viewMode, setViewMode] = useState<ViewMode>('month');
  const [showModal, setShowModal] = useState(false);
  const [editingApt, setEditingApt] = useState<Appointment | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeRoom, setActiveRoom] = useState<{ roomId: string; patientName: string; appointmentId: string } | null>(null);
  const [filterType, setFilterType] = useState<AppointmentType | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [apiUnavailable, setApiUnavailable] = useState(false);
  const { error, success } = useToast();
  const hasShownApiErrorRef = useRef(false);
  const fingerprintRef = useRef('');
  const [availDays, setAvailDays] = useState<string[]>(['lun', 'mar', 'mer', 'jeu', 'ven']);
  const [availStart, setAvailStart] = useState('08:00');
  const [availEnd, setAvailEnd] = useState('17:00');
  const [savingAvail, setSavingAvail] = useState(false);
  const [showAvailPanel, setShowAvailPanel] = useState(false);
  const [paymentsByAppointment, setPaymentsByAppointment] = useState<Record<string, DoctorPaymentRow>>({});

  /* ── Form state ── */
  const [formData, setFormData] = useState({
    title: '',
    patient: '',
    date: format(new Date(), 'yyyy-MM-dd'),
    startTime: '09:00',
    endTime: '09:30',
    type: 'consultation' as AppointmentType,
    location: '',
    notes: '',
  });

  const loadAppointments = useCallback(async (showLoader = false, notifyOnError = false) => {
    if (showLoader) setLoading(true);
    try {
      const data = await fetchAppointments();
      const mapped = data.map(mapApiAppointment);
      const nextFp = appointmentsFingerprint(mapped);
      if (nextFp !== fingerprintRef.current) {
        fingerprintRef.current = nextFp;
        setAppointments(mapped);
      }
      setApiUnavailable(false);
      hasShownApiErrorRef.current = false;
      return mapped;
    } catch {
      setApiUnavailable(true);
      if (notifyOnError && !hasShownApiErrorRef.current) hasShownApiErrorRef.current = true;
      return null;
    } finally {
      if (showLoader) setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetchDoctorBilling()
      .then((billing) => {
        if (active) setPaymentsByAppointment(Object.fromEntries(billing.items.map((p) => [p.appointment_id, p])));
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [appointments.length]);

  useEffect(() => {
    void loadAppointments(true, true);
    const interval = window.setInterval(() => {
      if (document.visibilityState === 'visible') void loadAppointments(false, false);
    }, 20000);
    return () => window.clearInterval(interval);
  }, [loadAppointments]);

  useEffect(() => {
    void (async () => {
      try {
        const profile = await fetchDoctorProfile();
        if (profile.available_days) {
          setAvailDays(
            parseAvailableDays(profile.available_days)
          );
        }
        if (profile.start_time) setAvailStart(profile.start_time.slice(0, 5));
        if (profile.end_time) setAvailEnd(profile.end_time.slice(0, 5));
      } catch {
        /* profil optionnel */
      }
    })();
  }, []);

  const saveWeeklyAvailability = async () => {
    setSavingAvail(true);
    try {
      await updateDoctorProfile({
        available_days: availDays.join(','),
        start_time: availStart,
        end_time: availEnd,
      });
      success('Disponibilités hebdomadaires enregistrées.');
      setShowAvailPanel(false);
    } catch {
      error('Impossible d’enregistrer vos disponibilités.');
    } finally {
      setSavingAvail(false);
    }
  };

  const addAvailabilitySlot = () => {
    setEditingApt(null);
    setFormData({
      title: 'Créneau disponible',
      patient: 'Disponible',
      date: format(selectedDate, 'yyyy-MM-dd'),
      startTime: availStart || '09:00',
      endTime: availEnd || '09:30',
      type: 'availability',
      location: 'Cabinet / Visio',
      notes: 'Créneau ouvert aux téléconsultations hospitalières',
    });
    setShowModal(true);
  };

  /* ── Calendar data ── */
  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(currentDate);
  const calStart = startOfWeek(monthStart, { weekStartsOn: 1 });
  const calEnd = endOfWeek(monthEnd, { weekStartsOn: 1 });
  const calendarDays = eachDayOfInterval({ start: calStart, end: calEnd });

  /* ── Week view data ── */
  const weekStart = startOfWeek(currentDate, { weekStartsOn: 1 });
  const weekEnd = endOfWeek(currentDate, { weekStartsOn: 1 });
  const weekDays = eachDayOfInterval({ start: weekStart, end: weekEnd });

  const weekDayLabels = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];

  /* ── Filtered appointments ── */
  const filteredAppointments = useMemo(() => {
    return appointments.filter((apt) => {
      const matchesType = filterType === 'all' || apt.type === filterType;
      const matchesSearch = searchQuery === '' ||
        apt.patient.toLowerCase().includes(searchQuery.toLowerCase()) ||
        apt.title.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesType && matchesSearch;
    });
  }, [appointments, filterType, searchQuery]);

  const getAppointmentsForDay = (day: Date) =>
    filteredAppointments.filter((apt) => {
      try {
        return isSameDay(parseISO(apt.date), day);
      } catch {
        return false;
      }
    });

  const selectedDayAppointments = getAppointmentsForDay(selectedDate)
    .sort((a, b) => a.startTime.localeCompare(b.startTime));
  /* ── Navigation ── */
  const navigatePrev = () => {
    if (viewMode === 'month') setCurrentDate(subMonths(currentDate, 1));
    else setCurrentDate(subWeeks(currentDate, 1));
  };
  const navigateNext = () => {
    if (viewMode === 'month') setCurrentDate(addMonths(currentDate, 1));
    else setCurrentDate(addWeeks(currentDate, 1));
  };
  const goToday = () => { setCurrentDate(new Date()); setSelectedDate(new Date()); };

  /* ── CRUD ── */
  const openNewAppointment = (date?: Date) => {
    setEditingApt(null);
    setFormData({
      title: '',
      patient: '',
      date: format(date || selectedDate, 'yyyy-MM-dd'),
      startTime: '09:00',
      endTime: '09:30',
      type: 'consultation',
      location: '',
      notes: '',
    });
    setShowModal(true);
  };

  const openEditAppointment = (apt: Appointment) => {
    setEditingApt(apt);
    setFormData({
      title: apt.title,
      patient: apt.patient,
      date: format(parseISO(apt.date), 'yyyy-MM-dd'),
      startTime: apt.startTime,
      endTime: apt.endTime,
      type: apt.type,
      location: apt.location,
      notes: apt.notes || '',
    });
    setShowModal(true);
  };

  const saveAppointment = () => {
    const isAvailability = formData.type === 'availability';
    if (!formData.title.trim() || !formData.date) {
      error('Renseignez un titre et une date.');
      return;
    }
    if (!isAvailability && !formData.patient.trim()) {
      error('Indiquez le patient concerné.');
      return;
    }
    if (formData.endTime <= formData.startTime) {
      error('L’heure de fin doit être après l’heure de début.');
      return;
    }
    const run = async () => {
      setSaving(true);
      try {
        if (editingApt) {
          const updated = await updateAppointmentApi(editingApt.id, {
            title: formData.title,
            patient_name: isAvailability ? 'Disponible' : formData.patient,
            date: new Date(`${formData.date}T${formData.startTime}:00`).toISOString(),
            start_time: formData.startTime,
            end_time: formData.endTime,
            type: formData.type,
            location: formData.location,
            notes: formData.notes,
            status: isAvailability ? 'confirmed' : undefined,
          });
          setAppointments((prev) => {
            const next = prev.map((a) => (a.id === editingApt.id ? mapApiAppointment(updated) : a));
            fingerprintRef.current = appointmentsFingerprint(next);
            return next;
          });
          success(isAvailability ? 'Créneau de disponibilité mis à jour' : 'Rendez-vous mis à jour');
        } else {
          const created = await createAppointment({
            title: formData.title,
            patient_name: isAvailability ? 'Disponible' : formData.patient,
            date: new Date(`${formData.date}T${formData.startTime}:00`).toISOString(),
            start_time: formData.startTime,
            end_time: formData.endTime,
            type: formData.type,
            location: formData.location || (isAvailability ? 'Ouvert' : ''),
            notes: formData.notes,
          });
          if (isAvailability) {
            try {
              const confirmed = await updateAppointmentApi(created.id, { status: 'confirmed' });
              setAppointments((prev) => {
                const next = [...prev, mapApiAppointment(confirmed)];
                fingerprintRef.current = appointmentsFingerprint(next);
                return next;
              });
            } catch {
              setAppointments((prev) => {
                const next = [...prev, mapApiAppointment(created)];
                fingerprintRef.current = appointmentsFingerprint(next);
                return next;
              });
            }
          } else {
            setAppointments((prev) => {
              const next = [...prev, mapApiAppointment(created)];
              fingerprintRef.current = appointmentsFingerprint(next);
              return next;
            });
          }
          success(isAvailability ? 'Créneau de disponibilité ajouté au planning' : 'Rendez-vous créé');
        }
        setShowModal(false);
      } catch (err) {
        error(getApiErrorMessage(err, "Impossible d'enregistrer ce rendez-vous"));
      } finally {
        setSaving(false);
      }
    };
    void run();
  };

  const deleteAppointment = (id: string) => {
    const run = async () => {
      try {
        await deleteAppointmentApi(id);
        setAppointments((prev) => prev.filter((a) => a.id !== id));
        success('Rendez-vous supprimé');
      } catch (err) {
        error(getApiErrorMessage(err, "Suppression impossible"));
      }
    };
    void run();
  };

  const copyRoomCode = async (roomId: string) => {
    try {
      const joinUrl = hospitalJoinUrl(roomId);
      await navigator.clipboard.writeText(`${roomId}\n${joinUrl}`);
      success(`Code et lien copiés (${roomId})`);
    } catch {
      error('Copie impossible');
    }
  };

  const acceptAppointment = async (apt: Appointment) => {
    try {
      const updated = await updateAppointmentApi(apt.id, {
        status: 'confirmed',
        type: apt.type === 'teleconsultation' ? 'teleconsultation' : apt.type,
      });
      setAppointments((prev) => {
        const next = prev.map((a) => (a.id === apt.id ? mapApiAppointment(updated) : a));
        fingerprintRef.current = appointmentsFingerprint(next);
        return next;
      });
      const roomId = extractRoomId(updated.location);
      success(
        roomId
          ? `Téléconsultation acceptée et ajoutée au planning — salle ${roomId}`
          : 'Rendez-vous accepté et ajouté au planning'
      );
    } catch (err) {
      error(getApiErrorMessage(err, "Impossible d'accepter ce rendez-vous"));
    }
  };

  const refuseAppointment = async (apt: Appointment) => {
    try {
      const updated = await updateAppointmentApi(apt.id, { status: 'cancelled' });
      setAppointments((prev) => prev.map((a) => (a.id === apt.id ? mapApiAppointment(updated) : a)));
      success('Rendez-vous refusé');
      } catch (err) {
      error(getApiErrorMessage(err, "Impossible de refuser ce rendez-vous"));
    }
  };

  const startVideoForAppointment = async (apt: Appointment) => {
    let roomId = apt.roomId;
    try {
      const room = await createTeleconsultationRoom(apt.id);
      roomId = room.room_id;
      setAppointments((prev) =>
        prev.map((a) => (a.id === apt.id ? { ...a, roomId, location: room.room_id } : a))
      );
    } catch {
      if (!roomId && apt.type === 'teleconsultation') {
        try {
          const updated = await updateAppointmentApi(apt.id, {
            status: 'confirmed',
            type: 'teleconsultation',
          });
          const mapped = mapApiAppointment(updated);
          setAppointments((prev) => prev.map((a) => (a.id === apt.id ? mapped : a)));
          roomId = mapped.roomId;
        } catch {
          error("Impossible de préparer la salle vidéo");
          return;
        }
      }
    }
    if (!roomId) {
      error('Aucune salle vidéo associée à ce rendez-vous');
      return;
    }
    setActiveRoom({ roomId, patientName: apt.patient, appointmentId: apt.id });
  };

  /* ── Stats ── */
  const todayRef = useMemo(() => new Date(), [currentDate, appointments.length]);
  const todayCount = getAppointmentsForDay(todayRef).length;
  const monthCount = appointments.filter((a) => {
    try {
      return isSameMonth(parseISO(a.date), currentDate);
    } catch {
      return false;
    }
  }).length;
  const confirmedCount = appointments.filter((a) => a.status === 'confirmed').length;
  const pendingCount = appointments.filter((a) => a.status !== 'confirmed' && a.status !== 'cancelled').length;
  const teleconsultationCount = appointments.filter((a) => a.type === 'teleconsultation').length;

  const dayTitle = format(selectedDate, 'EEEE d MMMM', { locale: fr });
  const periodTitle =
    viewMode === 'month'
      ? format(currentDate, 'MMMM yyyy', { locale: fr })
      : `${format(weekStart, 'd MMM', { locale: fr })} – ${format(weekEnd, 'd MMM yyyy', { locale: fr })}`;
  const availabilitySummary = availDays.length
    ? `${WEEKDAY_OPTIONS.filter((d) => availDays.includes(d.id)).map((d) => d.label).join(', ')} · ${availStart}–${availEnd}`
    : 'Aucun jour ouvert';
  const weekHours = useMemo(() => {
    const from = Math.min(7, Number(availStart.slice(0, 2)) || 7);
    const to = Math.max(18, Number(availEnd.slice(0, 2)) || 18);
    return Array.from({ length: to - from + 1 }, (_, i) => i + from);
  }, [availStart, availEnd]);

  const confirmDelete = (apt: Appointment) => {
    if (window.confirm(`Supprimer « ${apt.title} » du ${format(parseISO(apt.date), 'd MMMM', { locale: fr })} ?`)) {
      deleteAppointment(apt.id);
    }
  };

  const stats = [
    { label: "Aujourd'hui", value: todayCount, hint: 'rendez-vous prévus', icon: CalendarDays, tone: 'bg-[var(--primary-light)] text-[var(--primary)]' },
    { label: 'Ce mois', value: monthCount, hint: format(currentDate, 'MMMM yyyy', { locale: fr }), icon: CalendarCheck, tone: 'bg-[var(--tone-green-bg)] text-[var(--tone-green-fg)]' },
    { label: 'À traiter', value: pendingCount, hint: `${confirmedCount} confirmé(s)`, icon: Hourglass, tone: 'bg-[#FFF6DC] text-[#B45309] dark:bg-[#3a3420] dark:text-[#F9C846]' },
    { label: 'Téléconsultations', value: teleconsultationCount, hint: 'sessions programmées', icon: Video, tone: 'bg-[#F0EBFF] text-[#6D5BF5] dark:bg-[#2c2740] dark:text-[#A99CFF]' },
  ];

  return (
    <div className="space-y-4 2xl:space-y-5">
      {apiUnavailable && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-900/40 dark:bg-amber-950/30 dark:text-amber-200">
          <span>Planning indisponible : l’API ne répond pas pour le moment.</span>
          <Button size="sm" variant="outline" onClick={() => void loadAppointments(true, true)}>
            Réessayer
          </Button>
        </div>
      )}

      {/* ── En-tête ── */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">
          <h1 className="text-[22px] font-semibold text-[var(--text-primary)]">Planning médical</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Rendez-vous, téléconsultations et créneaux ouverts aux établissements.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" onClick={() => setShowAvailPanel((v) => !v)} className="gap-2">
            <Settings2 className="h-4 w-4" />
            Mes disponibilités
          </Button>
          <Button variant="outline" onClick={addAvailabilitySlot} className="gap-2">
            <CalendarPlus className="h-4 w-4" />
            Créneau libre
          </Button>
          <Button onClick={() => openNewAppointment()} className="gap-2 bg-[var(--primary)] hover:bg-[var(--primary-dark)]">
            <Plus className="h-4 w-4" />
            Nouveau rendez-vous
          </Button>
        </div>
      </div>

      {/* ── Disponibilités hebdomadaires ── */}
      <AnimatePresence initial={false}>
        {showAvailPanel && (
          <motion.section
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="preclinic-card grid gap-5 p-5 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
              <div className="space-y-4">
                <div>
                  <h2 className="text-sm font-semibold text-[var(--text-primary)]">Disponibilités hebdomadaires</h2>
                  <p className="mt-1 text-xs text-[var(--text-secondary)]">
                    Jours et heures pendant lesquels les établissements peuvent vous réserver une téléconsultation.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {WEEKDAY_OPTIONS.map((day) => {
                    const active = availDays.includes(day.id);
                    return (
                      <button
                        key={day.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setAvailDays((prev) => (active ? prev.filter((d) => d !== day.id) : [...prev, day.id]))}
                        className={cn(
                          'h-9 min-w-[52px] rounded-lg border px-3 text-xs font-semibold transition-colors',
                          active
                            ? 'border-[var(--primary)] bg-[var(--primary)] text-white'
                            : 'border-[var(--border)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:border-[var(--primary-border)] hover:text-[var(--text-primary)]'
                        )}
                      >
                        {day.label}
                      </button>
                    );
                  })}
                </div>
                <div className="grid max-w-sm grid-cols-2 gap-3">
                  <label className={LABEL}>
                    Début
                    <input type="time" value={availStart} onChange={(e) => setAvailStart(e.target.value)} className={cn(FIELD, 'mt-1')} />
                  </label>
                  <label className={LABEL}>
                    Fin
                    <input type="time" value={availEnd} onChange={(e) => setAvailEnd(e.target.value)} className={cn(FIELD, 'mt-1')} />
                  </label>
                </div>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" onClick={() => setShowAvailPanel(false)}>
                  Fermer
                </Button>
                <Button
                  disabled={savingAvail || availDays.length === 0 || availEnd <= availStart}
                  className="bg-[var(--primary)] hover:bg-[var(--primary-dark)]"
                  onClick={() => void saveWeeklyAvailability()}
                >
                  {savingAvail ? 'Enregistrement…' : 'Enregistrer'}
                </Button>
              </div>
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      {/* ── Indicateurs ── */}
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4 2xl:gap-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <article key={stat.label} className="preclinic-card flex min-w-0 items-center gap-3 p-4">
              <span className={cn('inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl', stat.tone)}>
                <Icon className="h-[18px] w-[18px]" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-medium text-[var(--text-secondary)]">{stat.label}</p>
                <p className="text-xl font-semibold leading-tight text-[var(--text-primary)] tabular-nums">
                  {loading ? '–' : stat.value}
                </p>
                <p className="truncate text-[11px] text-[var(--text-muted)] first-letter:uppercase">{stat.hint}</p>
              </div>
            </article>
          );
        })}
      </div>

      {/* ── Calendrier + agenda du jour ── */}
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px] 2xl:gap-5">
        <section className="preclinic-card min-w-0 overflow-hidden">
          {/* Barre d'outils */}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-[var(--border)] p-4">
            <div className="mr-auto flex min-w-0 items-center gap-2">
              <div className="flex items-center rounded-lg border border-[var(--border)]">
                <button type="button" onClick={navigatePrev} aria-label="Période précédente" className={NAV_BTN}>
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={goToday}
                  className="h-8 border-x border-[var(--border)] px-3 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--surface-muted)]"
                >
                  Aujourd’hui
                </button>
                <button type="button" onClick={navigateNext} aria-label="Période suivante" className={NAV_BTN}>
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
              <h2 className="truncate text-base font-semibold capitalize text-[var(--text-primary)]">{periodTitle}</h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex rounded-lg bg-[var(--surface-muted)] p-0.5" role="tablist" aria-label="Vue">
                {(['month', 'week'] as ViewMode[]).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    role="tab"
                    aria-selected={viewMode === mode}
                    onClick={() => setViewMode(mode)}
                    className={cn(
                      'h-7 rounded-md px-3 text-xs font-medium transition-colors',
                      viewMode === mode
                        ? 'bg-[var(--bg-card)] text-[var(--text-primary)] shadow-sm'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    )}
                  >
                    {mode === 'month' ? 'Mois' : 'Semaine'}
                  </button>
                ))}
              </div>
              <div className="relative min-w-0 flex-1 sm:w-40 sm:flex-none">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
                <input
                  type="search"
                  placeholder="Patient, motif…"
                  aria-label="Rechercher dans le planning"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className={cn(FIELD, 'h-8 pl-8 text-xs')}
                />
              </div>
              <select
                value={filterType}
                aria-label="Filtrer par type"
                onChange={(e) => setFilterType(e.target.value as AppointmentType | 'all')}
                className={cn(FIELD, 'h-8 w-auto pr-8 text-xs')}
              >
                <option value="all">Tous les types</option>
                {Object.entries(typeConfig).map(([key, { label }]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Légende */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-[var(--border)] px-4 py-2 text-[11px] text-[var(--text-secondary)]">
            {Object.entries(typeConfig).map(([key, cfg]) => (
              <span key={key} className="inline-flex items-center gap-1.5">
                <span className={cn('h-2 w-2 rounded-full', cfg.dot)} />
                {cfg.label}
              </span>
            ))}
            <span className="ml-auto hidden items-center gap-1.5 sm:inline-flex">
              <Clock className="h-3 w-3" />
              {availabilitySummary}
            </span>
          </div>

          {viewMode === 'month' ? (
            <div className="p-3 sm:p-4">
              <div className="grid grid-cols-7 gap-1 pb-1">
                {weekDayLabels.map((d) => (
                  <div key={d} className="py-1.5 text-center text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                    {d}
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-1">
                {calendarDays.map((day) => {
                  const dayApts = getAppointmentsForDay(day).sort((a, b) => a.startTime.localeCompare(b.startTime));
                  const isSelected = isSameDay(day, selectedDate);
                  const inMonth = isSameMonth(day, currentDate);
                  const today = isToday(day);
                  return (
                    <button
                      key={day.toISOString()}
                      type="button"
                      onClick={() => setSelectedDate(day)}
                      onDoubleClick={() => openNewAppointment(day)}
                      aria-label={`${format(day, 'EEEE d MMMM', { locale: fr })}, ${dayApts.length} rendez-vous`}
                      aria-pressed={isSelected}
                      className={cn(
                        'flex min-h-[64px] min-w-0 flex-col gap-1 rounded-lg border p-1.5 text-left transition-colors sm:min-h-[92px] 2xl:min-h-[104px]',
                        isSelected
                          ? 'border-[var(--primary)] bg-[var(--primary-light)] ring-1 ring-[var(--primary)]'
                          : inMonth
                            ? 'border-[var(--border)] bg-[var(--bg-card)] hover:border-[var(--primary-border)] hover:bg-[var(--surface-muted)]'
                            : 'border-transparent bg-[var(--surface-muted)]/40 opacity-60'
                      )}
                    >
                      <span
                        className={cn(
                          'inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold',
                          today ? 'bg-[var(--primary)] text-white' : 'text-[var(--text-primary)]'
                        )}
                      >
                        {format(day, 'd')}
                      </span>
                      {/* Petits écrans : pastilles ; à partir de sm : aperçu des rendez-vous */}
                      {dayApts.length > 0 && (
                        <>
                          <span className="flex flex-wrap gap-0.5 sm:hidden">
                            {dayApts.slice(0, 4).map((apt) => (
                              <span key={apt.id} className={cn('h-1.5 w-1.5 rounded-full', typeConfig[apt.type].dot)} />
                            ))}
                          </span>
                          <span className="hidden min-w-0 flex-col gap-0.5 sm:flex">
                            {dayApts.slice(0, 2).map((apt) => (
                              <span
                                key={apt.id}
                                className={cn('truncate rounded px-1.5 py-0.5 text-[10px] font-medium leading-tight', typeConfig[apt.type].chip)}
                              >
                                {apt.startTime} {apt.type === 'availability' ? 'Libre' : apt.patient}
                              </span>
                            ))}
                            {dayApts.length > 2 && (
                              <span className="px-1 text-[10px] font-medium text-[var(--text-muted)]">+{dayApts.length - 2} autre(s)</span>
                            )}
                          </span>
                        </>
                      )}
                    </button>
                  );
                })}
              </div>
              <p className="mt-3 hidden text-[11px] text-[var(--text-muted)] sm:block">
                Astuce : double-cliquez sur un jour pour y créer un rendez-vous.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <div className="min-w-[720px]">
                <div className="sticky top-0 z-[1] grid grid-cols-[56px_repeat(7,minmax(0,1fr))] border-b border-[var(--border)] bg-[var(--bg-card)]">
                  <div />
                  {weekDays.map((day) => (
                    <button
                      key={day.toISOString()}
                      type="button"
                      onClick={() => setSelectedDate(day)}
                      className={cn(
                        'border-l border-[var(--border)] py-2 text-center transition-colors hover:bg-[var(--surface-muted)]',
                        isSameDay(day, selectedDate) && 'bg-[var(--primary-light)]'
                      )}
                    >
                      <span className="block text-[10px] font-semibold uppercase text-[var(--text-muted)]">
                        {format(day, 'EEE', { locale: fr })}
                      </span>
                      <span
                        className={cn(
                          'mx-auto mt-1 flex h-7 w-7 items-center justify-center rounded-full text-sm font-semibold',
                          isToday(day) ? 'bg-[var(--primary)] text-white' : 'text-[var(--text-primary)]'
                        )}
                      >
                        {format(day, 'd')}
                      </span>
                    </button>
                  ))}
                </div>
                {weekHours.map((hour) => (
                  <div key={hour} className="grid grid-cols-[56px_repeat(7,minmax(0,1fr))] border-b border-[var(--border)] last:border-b-0">
                    <div className="pr-2 pt-1 text-right text-[10px] font-medium tabular-nums text-[var(--text-muted)]">
                      {String(hour).padStart(2, '0')}:00
                    </div>
                    {weekDays.map((day) => {
                      const slotApts = getAppointmentsForDay(day).filter((a) => Number(a.startTime.split(':')[0]) === hour);
                      return (
                        <div
                          key={day.toISOString()}
                          role="button"
                          tabIndex={-1}
                          onClick={() => {
                            setSelectedDate(day);
                            openNewAppointment(day);
                            setFormData((p) => ({
                              ...p,
                              startTime: `${String(hour).padStart(2, '0')}:00`,
                              endTime: `${String(hour).padStart(2, '0')}:30`,
                            }));
                          }}
                          className={cn(
                            'min-h-[52px] cursor-pointer space-y-0.5 border-l border-[var(--border)] p-0.5 transition-colors hover:bg-[var(--surface-muted)]/60',
                            isSameDay(day, selectedDate) && 'bg-[var(--primary-light)]/40'
                          )}
                        >
                          {slotApts.map((apt) => (
                            <button
                              key={apt.id}
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedDate(day);
                                openEditAppointment(apt);
                              }}
                              className={cn(
                                'block w-full truncate rounded-md border-l-[3px] px-1.5 py-1 text-left text-[10px] leading-tight hover:shadow-sm',
                                typeConfig[apt.type].chip,
                                typeConfig[apt.type].bar
                              )}
                            >
                              <span className="font-semibold">{apt.startTime}</span>{' '}
                              {apt.type === 'availability' ? 'Créneau libre' : apt.patient}
                            </button>
                          ))}
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* ── Agenda du jour ── */}
        <aside className="preclinic-card flex min-w-0 flex-col self-start overflow-hidden xl:sticky xl:top-4">
          <div className="flex items-center justify-between gap-2 border-b border-[var(--border)] px-4 py-3">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold capitalize text-[var(--text-primary)]">{dayTitle}</p>
              <p className="text-xs text-[var(--text-secondary)]">
                {selectedDayAppointments.length
                  ? `${selectedDayAppointments.length} élément(s) au planning`
                  : 'Journée libre'}
              </p>
            </div>
            <Button size="sm" variant="outline" className="shrink-0 gap-1" onClick={() => openNewAppointment(selectedDate)}>
              <Plus className="h-3.5 w-3.5" />
              Ajouter
            </Button>
          </div>

          <div className="max-h-[calc(100vh-220px)] space-y-2 overflow-y-auto p-3">
            {selectedDayAppointments.length === 0 && (
              <div className="flex flex-col items-center px-4 py-10 text-center">
                <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--primary-light)] text-[var(--primary)]">
                  <CalendarDays className="h-5 w-5" />
                </span>
                <p className="mt-3 text-sm font-medium text-[var(--text-primary)]">Aucun rendez-vous ce jour</p>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  Ouvrez un créneau pour permettre aux établissements de vous réserver.
                </p>
                <Button size="sm" className="mt-4 gap-1 bg-[var(--primary)] hover:bg-[var(--primary-dark)]" onClick={addAvailabilitySlot}>
                  <CalendarPlus className="h-3.5 w-3.5" />
                  Ouvrir un créneau
                </Button>
              </div>
            )}

            {selectedDayAppointments.map((apt) => {
              const cfg = typeConfig[apt.type];
              const payment = paymentsByAppointment[apt.id];
              const pending = apt.status !== 'confirmed' && apt.status !== 'cancelled';
              return (
                <article
                  key={apt.id}
                  className={cn(
                    'rounded-xl border border-[var(--border)] border-l-[3px] bg-[var(--bg-card)] p-3 transition-shadow hover:shadow-sm',
                    cfg.bar,
                    apt.status === 'cancelled' && 'opacity-60'
                  )}
                >
                  <div className="flex items-start gap-3">
                    <div className="w-12 shrink-0 text-center">
                      <p className="text-sm font-semibold tabular-nums text-[var(--text-primary)]">{apt.startTime}</p>
                      <p className="text-[11px] tabular-nums text-[var(--text-muted)]">{apt.endTime}</p>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-[var(--text-primary)]">{apt.title}</p>
                      <p className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-[var(--text-secondary)]">
                        <User className="h-3 w-3 shrink-0" />
                        <span className="truncate">{apt.patient}</span>
                      </p>
                      <p className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-[var(--text-secondary)]">
                        {apt.type === 'teleconsultation' ? <Video className="h-3 w-3 shrink-0" /> : <MapPin className="h-3 w-3 shrink-0" />}
                        <span className="truncate">{apt.roomId ? 'Salle de visio prête' : apt.location}</span>
                      </p>
                      <div className="mt-2 flex flex-wrap gap-1">
                        <span className={cn(BADGE, cfg.chip)}>{cfg.label}</span>
                        <span
                          className={cn(
                            BADGE,
                            apt.status === 'confirmed'
                              ? 'bg-[var(--tone-green-bg)] text-[var(--tone-green-fg)]'
                              : apt.status === 'cancelled'
                                ? 'bg-[#FDECEC] text-[#C0392B] dark:bg-[#3a2020] dark:text-[#F19A9A]'
                                : 'bg-[#FFF6DC] text-[#B45309] dark:bg-[#3a3420] dark:text-[#F9C846]'
                          )}
                        >
                          {apt.status === 'confirmed' ? 'Confirmé' : apt.status === 'cancelled' ? 'Annulé' : 'En attente'}
                        </span>
                        {payment && (
                          <span className={cn(BADGE, 'bg-[var(--surface-muted)] text-[var(--text-secondary)]')}>
                            {PAYMENT_STATUS_LABEL[payment.status]} · {new Intl.NumberFormat('fr-FR').format(payment.amount)} FCFA
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex shrink-0 flex-col gap-1">
                      <button type="button" aria-label="Modifier" title="Modifier" onClick={() => openEditAppointment(apt)} className={ICON_BTN}>
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label="Supprimer"
                        title="Supprimer"
                        onClick={() => confirmDelete(apt)}
                        className={cn(ICON_BTN, 'hover:bg-[#FDECEC] hover:text-[#C0392B] dark:hover:bg-[#3a2020]')}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {(pending || (apt.type === 'teleconsultation' && apt.status === 'confirmed')) && (
                    <div className="mt-3 flex flex-wrap gap-2 border-t border-[var(--border)] pt-3">
                      {pending && (
                        <>
                          <Button size="sm" className="h-8 flex-1 gap-1 bg-[var(--primary)] hover:bg-[var(--primary-dark)]" onClick={() => void acceptAppointment(apt)}>
                            <Check className="h-3.5 w-3.5" />
                            Accepter
                          </Button>
                          <Button size="sm" variant="outline" className="h-8 flex-1 gap-1" onClick={() => void refuseAppointment(apt)}>
                            <X className="h-3.5 w-3.5" />
                            Refuser
                          </Button>
                        </>
                      )}
                      {apt.type === 'teleconsultation' && apt.status === 'confirmed' && (
                        <>
                          <Button size="sm" className="h-8 flex-1 gap-1 bg-[var(--primary)] hover:bg-[var(--primary-dark)]" onClick={() => void startVideoForAppointment(apt)}>
                            <Phone className="h-3.5 w-3.5" />
                            Démarrer la visio
                          </Button>
                          {apt.roomId && (
                            <Button size="sm" variant="outline" className="h-8 gap-1" onClick={() => void copyRoomCode(apt.roomId!)}>
                              <Copy className="h-3.5 w-3.5" />
                              Lien
                            </Button>
                          )}
                        </>
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </aside>
      </div>

      {activeRoom && doctorUser && (
        <div className="fixed inset-0 z-[70]">
          <VideoInterface
            roomId={activeRoom.roomId}
            appointmentId={activeRoom.appointmentId}
            participantId={doctorUser.id}
            participantName={`${doctorUser.firstName} ${doctorUser.lastName}`.trim() || 'Médecin'}
            participantRole="doctor"
            meetingTitle={activeRoom.patientName}
            onLeave={() => setActiveRoom(null)}
          />
        </div>
      )}

      {/* ── Fenêtre : créer / modifier ── */}
      <AnimatePresence>
        {showModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 backdrop-blur-sm sm:items-center sm:p-6"
            onClick={() => setShowModal(false)}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="schedule-modal-title"
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 24 }}
              transition={{ duration: 0.2 }}
              onClick={(e) => e.stopPropagation()}
              className="flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-t-2xl border border-[var(--border)] bg-[var(--bg-card)] shadow-2xl sm:rounded-2xl"
            >
              <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-4">
                <div className="flex items-center gap-3">
                  <span className={cn('inline-flex h-9 w-9 items-center justify-center rounded-xl', typeConfig[formData.type].chip)}>
                    {formData.type === 'availability' ? <CalendarPlus className="h-4 w-4" /> : <CalendarDays className="h-4 w-4" />}
                  </span>
                  <div>
                    <h3 id="schedule-modal-title" className="text-base font-semibold text-[var(--text-primary)]">
                      {editingApt
                        ? 'Modifier'
                        : formData.type === 'availability'
                          ? 'Ouvrir un créneau'
                          : 'Nouveau rendez-vous'}
                    </h3>
                    <p className="text-xs text-[var(--text-secondary)]">
                      {formData.date ? format(parseISO(formData.date), 'EEEE d MMMM yyyy', { locale: fr }) : ''}
                    </p>
                  </div>
                </div>
                <button type="button" aria-label="Fermer" onClick={() => setShowModal(false)} className={ICON_BTN}>
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="space-y-4 overflow-y-auto px-5 py-4">
                <div>
                  <span className={LABEL}>Type</span>
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    {Object.entries(typeConfig).map(([key, cfg]) => (
                      <button
                        key={key}
                        type="button"
                        aria-pressed={formData.type === key}
                        onClick={() => setFormData((p) => ({ ...p, type: key as AppointmentType }))}
                        className={cn(
                          'inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors',
                          formData.type === key
                            ? 'border-[var(--primary)] bg-[var(--primary-light)] text-[var(--text-primary)]'
                            : 'border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                        )}
                      >
                        <span className={cn('h-2 w-2 rounded-full', cfg.dot)} />
                        {cfg.label}
                      </button>
                    ))}
                  </div>
                </div>

                <label className={LABEL}>
                  Titre *
                  <input
                    type="text"
                    value={formData.title}
                    onChange={(e) => setFormData((p) => ({ ...p, title: e.target.value }))}
                    placeholder="Consultation de suivi"
                    className={cn(FIELD, 'mt-1')}
                  />
                </label>

                {formData.type !== 'availability' && (
                  <label className={LABEL}>
                    Patient *
                    <input
                      type="text"
                      value={formData.patient}
                      onChange={(e) => setFormData((p) => ({ ...p, patient: e.target.value }))}
                      placeholder="Nom et prénom"
                      className={cn(FIELD, 'mt-1')}
                    />
                  </label>
                )}

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-[1.4fr_1fr_1fr]">
                  <label className={cn(LABEL, 'col-span-2 sm:col-span-1')}>
                    Date *
                    <input
                      type="date"
                      value={formData.date}
                      onChange={(e) => setFormData((p) => ({ ...p, date: e.target.value }))}
                      className={cn(FIELD, 'mt-1')}
                    />
                  </label>
                  <label className={LABEL}>
                    Début
                    <input
                      type="time"
                      value={formData.startTime}
                      onChange={(e) => setFormData((p) => ({ ...p, startTime: e.target.value }))}
                      className={cn(FIELD, 'mt-1')}
                    />
                  </label>
                  <label className={LABEL}>
                    Fin
                    <input
                      type="time"
                      value={formData.endTime}
                      onChange={(e) => setFormData((p) => ({ ...p, endTime: e.target.value }))}
                      className={cn(FIELD, 'mt-1')}
                    />
                  </label>
                </div>

                <label className={LABEL}>
                  Lieu
                  <input
                    type="text"
                    value={formData.location}
                    onChange={(e) => setFormData((p) => ({ ...p, location: e.target.value }))}
                    placeholder={formData.type === 'teleconsultation' ? 'En ligne' : 'Cabinet, salle…'}
                    className={cn(FIELD, 'mt-1')}
                  />
                </label>

                <label className={LABEL}>
                  Notes
                  <textarea
                    value={formData.notes}
                    onChange={(e) => setFormData((p) => ({ ...p, notes: e.target.value }))}
                    rows={3}
                    placeholder="Informations utiles…"
                    className={cn(FIELD, 'mt-1 h-auto py-2')}
                  />
                </label>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] px-5 py-3">
                {editingApt ? (
                  <Button
                    variant="outline"
                    className="gap-1 text-[#C0392B]"
                    onClick={() => {
                      setShowModal(false);
                      confirmDelete(editingApt);
                    }}
                  >
                    <Trash2 className="h-4 w-4" />
                    Supprimer
                  </Button>
                ) : (
                  <span />
                )}
                <div className="flex gap-2">
                  <Button variant="outline" onClick={() => setShowModal(false)}>
                    Annuler
                  </Button>
                  <Button onClick={saveAppointment} disabled={saving} className="bg-[var(--primary)] hover:bg-[var(--primary-dark)]">
                    {saving ? 'Enregistrement…' : editingApt ? 'Enregistrer' : 'Créer'}
                  </Button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function mapApiAppointment(api: ApiAppointment): Appointment {
  const roomId = extractRoomId(api.location);
  const type = normalizeAppointmentType(api.type);
  return {
    id: api.id,
    title: api.title,
    patient: api.patient_name || (type === 'availability' ? 'Disponible' : 'Patient'),
    patientId: api.patient_id,
    date: api.date,
    startTime: api.start_time,
    endTime: api.end_time,
    type,
    location: api.location || (type === 'teleconsultation' ? 'En ligne' : type === 'availability' ? 'Ouvert' : 'Cabinet'),
    roomId,
    notes: api.notes,
    status: api.status,
  };
}

function extractRoomId(location?: string): string | undefined {
  if (!location) return undefined;
  const trimmed = location.trim();
  if (!trimmed) return undefined;
  if (trimmed.startsWith('room-')) return trimmed;
  const match = trimmed.match(/room-[a-zA-Z0-9-]+/);
  return match?.[0];
}
