import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Check,
  Clock,
  User,
  Video,
  MapPin,
  Copy,
  Phone,
  Trash2,
  Edit3,
  X,
  Calendar as CalendarIcon,
  Search,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useToast } from '@/components/ui/toast';
import {
  createAppointment,
  deleteAppointment as deleteAppointmentApi,
  fetchAppointments,
  updateAppointment as updateAppointmentApi,
  type ApiAppointment,
} from '@/services/api/consultations';
import { createTeleconsultationRoom } from '@/services/api/teleconsultation';
import { VideoInterface } from '@/pages/consultation/components/VideoInterface';
import { useAuthStore } from '@/store/authStore';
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
type AppointmentType = 'consultation' | 'followup' | 'emergency' | 'teleconsultation';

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

/* ── Color mapping ── */
const typeConfig: Record<AppointmentType, { label: string; color: string; bg: string; dot: string }> = {
  consultation: { label: 'Consultation', color: 'text-blue-700', bg: 'bg-blue-50 border-blue-200', dot: 'bg-blue-500' },
  followup: { label: 'Suivi', color: 'text-emerald-700', bg: 'bg-emerald-50 border-emerald-200', dot: 'bg-emerald-500' },
  emergency: { label: 'Urgence', color: 'text-red-700', bg: 'bg-red-50 border-red-200', dot: 'bg-red-500' },
  teleconsultation: { label: 'Téléconsultation', color: 'text-violet-700', bg: 'bg-violet-50 border-violet-200', dot: 'bg-violet-500' },
};

const hours = Array.from({ length: 11 }, (_, i) => i + 7); // 7h to 17h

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
  const [processingRequestId, setProcessingRequestId] = useState<string | null>(null);
  const [activeRoom, setActiveRoom] = useState<{ roomId: string; patientName: string } | null>(null);
  const [lastSyncAt, setLastSyncAt] = useState<Date | null>(null);
  const [filterType, setFilterType] = useState<AppointmentType | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const { error, success } = useToast();
  const knownPendingRequestIdsRef = useRef<Set<string>>(new Set());
  const initializedPendingRef = useRef(false);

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

  const loadAppointments = useCallback(async (showLoader = false) => {
    if (showLoader) setLoading(true);
    try {
      const data = await fetchAppointments();
      const mapped = data.map(mapApiAppointment);
      setAppointments(mapped);
      setLastSyncAt(new Date());
      return mapped;
    } catch {
      error("Impossible de charger le planning depuis l'API");
      return null;
    } finally {
      if (showLoader) setLoading(false);
    }
  }, [error]);

  useEffect(() => {
    void loadAppointments(true);
    const interval = window.setInterval(() => {
      void loadAppointments(false);
    }, 4000);
    return () => window.clearInterval(interval);
  }, [loadAppointments]);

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
    filteredAppointments.filter((apt) => isSameDay(parseISO(apt.date), day));

  const selectedDayAppointments = getAppointmentsForDay(selectedDate)
    .sort((a, b) => a.startTime.localeCompare(b.startTime));

  const pendingTeleconsultationRequests = useMemo(
    () =>
      appointments
        .filter((apt) => apt.type === 'teleconsultation' && apt.status === 'scheduled')
        .sort((a, b) => {
          const scoreDiff = computeUrgencyScore(b) - computeUrgencyScore(a);
          if (scoreDiff !== 0) return scoreDiff;
          return new Date(a.date).getTime() - new Date(b.date).getTime();
        }),
    [appointments]
  );
  const urgentPendingCount = useMemo(
    () => pendingTeleconsultationRequests.filter((apt) => computeUrgencyScore(apt) >= 80).length,
    [pendingTeleconsultationRequests]
  );
  const syncLabel = useMemo(() => {
    if (!lastSyncAt) return 'Sync en cours...';
    const elapsedSec = Math.max(0, Math.floor((Date.now() - lastSyncAt.getTime()) / 1000));
    return `Actualisé il y a ${elapsedSec}s`;
  }, [lastSyncAt]);

  useEffect(() => {
    const pendingIds = new Set(pendingTeleconsultationRequests.map((apt) => apt.id));
    if (!initializedPendingRef.current) {
      knownPendingRequestIdsRef.current = pendingIds;
      initializedPendingRef.current = true;
      return;
    }

    const newIds: string[] = [];
    pendingIds.forEach((id) => {
      if (!knownPendingRequestIdsRef.current.has(id)) newIds.push(id);
    });
    if (newIds.length > 0) {
      playIncomingRequestSound();
      success(
        newIds.length === 1
          ? 'Nouvelle demande de téléconsultation'
          : `${newIds.length} nouvelles demandes de téléconsultation`
      );
    }
    knownPendingRequestIdsRef.current = pendingIds;
  }, [pendingTeleconsultationRequests, success]);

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
    if (!formData.title || !formData.patient || !formData.date) return;
    const run = async () => {
      setSaving(true);
      try {
        if (editingApt) {
          const updated = await updateAppointmentApi(editingApt.id, {
            title: formData.title,
            patient_name: formData.patient,
            date: new Date(formData.date).toISOString(),
            start_time: formData.startTime,
            end_time: formData.endTime,
            type: formData.type,
            location: formData.location,
            notes: formData.notes,
          });
          setAppointments((prev) => prev.map((a) => (a.id === editingApt.id ? mapApiAppointment(updated) : a)));
          success('Rendez-vous mis à jour');
        } else {
          const created = await createAppointment({
            title: formData.title,
            patient_name: formData.patient,
            date: new Date(formData.date).toISOString(),
            start_time: formData.startTime,
            end_time: formData.endTime,
            type: formData.type,
            location: formData.location,
            notes: formData.notes,
          });
          setAppointments((prev) => [...prev, mapApiAppointment(created)]);
          success('Rendez-vous créé');
        }
        setShowModal(false);
      } catch {
        error("Impossible d'enregistrer ce rendez-vous");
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
      } catch {
        error('Suppression impossible');
      }
    };
    void run();
  };

  const acceptTeleconsultationRequest = (apt: Appointment) => {
    const run = async () => {
      setProcessingRequestId(apt.id);
      try {
        let roomId = apt.roomId;
        if (!roomId) {
          const room = await createTeleconsultationRoom();
          roomId = room.room_id;
        }
        const updated = await updateAppointmentApi(apt.id, {
          status: 'confirmed',
          type: 'teleconsultation',
          location: roomId,
        });
        setAppointments((prev) => prev.map((item) => (item.id === apt.id ? mapApiAppointment(updated) : item)));
        success(`Demande acceptée. Salle créée: ${roomId}`);
      } catch {
        error("Impossible d'accepter cette demande de téléconsultation");
      } finally {
        setProcessingRequestId(null);
      }
    };
    void run();
  };

  const rejectTeleconsultationRequest = (apt: Appointment) => {
    const run = async () => {
      setProcessingRequestId(apt.id);
      try {
        const updated = await updateAppointmentApi(apt.id, {
          status: 'cancelled',
        });
        setAppointments((prev) => prev.map((item) => (item.id === apt.id ? mapApiAppointment(updated) : item)));
        success('Demande refusée');
      } catch {
        error("Impossible de refuser cette demande");
      } finally {
        setProcessingRequestId(null);
      }
    };
    void run();
  };

  const copyRoomCode = async (roomId: string) => {
    try {
      await navigator.clipboard.writeText(roomId);
      success('Code de salle copié');
    } catch {
      error('Copie impossible');
    }
  };

  /* ── Stats ── */
  const todayCount = getAppointmentsForDay(new Date()).length;
  const monthCount = appointments.filter((a) => isSameMonth(parseISO(a.date), currentDate)).length;

  return (
    <div className="space-y-6">
      {loading && (
        <div className="rounded-xl border border-[var(--border)] bg-[#FBFCFD] px-4 py-2 text-xs text-[var(--text-secondary)]">
          Chargement du planning en cours...
        </div>
      )}

      {/* ── Header ── */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
      <h1 className="text-2xl font-bold text-gray-900">Agenda</h1>
          <p className="mt-1 text-sm text-gray-500">
            {todayCount} rendez-vous aujourd'hui &middot; {monthCount} ce mois
          </p>
        </div>
        <Button
          onClick={() => openNewAppointment()}
          className="gap-2 rounded-xl bg-primary-600 font-medium shadow-md shadow-primary-600/20 hover:bg-primary-700"
        >
          <Plus className="h-4 w-4" />
          Nouveau rendez-vous
        </Button>
      </div>

      {/* ── Toolbar ── */}
      <div className="flex flex-col gap-3 rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
          {/* View toggle */}
          <div className="flex rounded-lg bg-gray-100 p-0.5">
            {(['month', 'week'] as ViewMode[]).map((mode) => (
              <button
                key={mode}
                onClick={() => setViewMode(mode)}
                className={cn(
                  'rounded-md px-3 py-1.5 text-xs font-medium transition-all',
                  viewMode === mode
                    ? 'bg-white text-gray-900 shadow-sm'
                    : 'text-gray-500 hover:text-gray-700'
                )}
              >
                {mode === 'month' ? 'Mois' : 'Semaine'}
              </button>
            ))}
          </div>

          {/* Nav */}
          <div className="flex items-center gap-1">
            <Button variant="outline" size="icon" className="h-8 w-8" onClick={navigatePrev}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <button
              onClick={goToday}
              className="rounded-lg px-3 py-1.5 text-xs font-semibold text-primary-600 transition-colors hover:bg-primary-50"
            >
              Aujourd'hui
            </button>
            <Button variant="outline" size="icon" className="h-8 w-8" onClick={navigateNext}>
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>

          <h2 className="ml-2 text-sm font-semibold text-gray-900 capitalize">
            {viewMode === 'month'
              ? format(currentDate, 'MMMM yyyy', { locale: fr })
              : `${format(weekStart, 'd MMM', { locale: fr })} — ${format(weekEnd, 'd MMM yyyy', { locale: fr })}`
            }
          </h2>
        </div>

        <div className="flex items-center gap-2">
          {/* Search */}
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Rechercher un patient..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="h-8 w-48 rounded-lg border border-gray-200 bg-gray-50 pl-9 pr-3 text-xs text-gray-900 placeholder:text-gray-400 focus:border-primary-300 focus:outline-none focus:ring-1 focus:ring-primary-200"
            />
          </div>

          {/* Filter */}
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value as AppointmentType | 'all')}
            className="h-8 rounded-lg border border-gray-200 bg-gray-50 px-2 text-xs text-gray-700 focus:border-primary-300 focus:outline-none"
          >
            <option value="all">Tous les types</option>
            {Object.entries(typeConfig).map(([key, { label }]) => (
              <option key={key} value={key}>{label}</option>
            ))}
          </select>
        </div>
      </div>

      {/* ── Main grid: Calendar + Sidebar ── */}
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        {/* Calendar */}
        <div className="rounded-xl border border-gray-200 bg-white shadow-sm">
          {viewMode === 'month' ? (
            <div className="p-4">
              {/* Day headers */}
              <div className="grid grid-cols-7 gap-1">
                {weekDayLabels.map((d) => (
                  <div key={d} className="py-2 text-center text-xs font-semibold uppercase tracking-wider text-gray-400">
                    {d}
            </div>
          ))}
              </div>

              {/* Day cells */}
              <div className="grid grid-cols-7 gap-1">
                {calendarDays.map((day, i) => {
                  const dayApts = getAppointmentsForDay(day);
                  const isSelected = isSameDay(day, selectedDate);
                  const isCurrentMonth = isSameMonth(day, currentDate);

                  return (
                    <button
              key={i}
                      onClick={() => setSelectedDate(day)}
              className={cn(
                        'group relative flex min-h-[72px] flex-col rounded-lg border p-1.5 text-left transition-all',
                        isSelected
                          ? 'border-primary-400 bg-primary-50 ring-1 ring-primary-200'
                          : isToday(day)
                          ? 'border-primary-200 bg-primary-50/50'
                          : isCurrentMonth
                          ? 'border-gray-100 bg-white hover:border-gray-200 hover:bg-gray-50'
                          : 'border-transparent bg-gray-50/30'
                      )}
                    >
                  <span
                    className={cn(
                          'flex h-6 w-6 items-center justify-center rounded-full text-xs font-medium',
                          isToday(day) && 'bg-primary-600 text-white',
                          isSelected && !isToday(day) && 'bg-primary-100 text-primary-700',
                          !isToday(day) && !isSelected && isCurrentMonth && 'text-gray-700',
                          !isCurrentMonth && 'text-gray-300'
                    )}
                  >
                    {format(day, 'd')}
                  </span>
                      {/* Appointment dots */}
                      {dayApts.length > 0 && (
                        <div className="mt-auto flex flex-wrap gap-0.5">
                          {dayApts.slice(0, 3).map((apt) => (
                            <div
                              key={apt.id}
                              className={cn('h-1.5 w-1.5 rounded-full', typeConfig[apt.type].dot)}
                            />
                          ))}
                          {dayApts.length > 3 && (
                            <span className="text-[9px] font-medium text-gray-400">+{dayApts.length - 3}</span>
                          )}
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            /* Week view */
            <div className="overflow-x-auto">
              <div className="min-w-[700px]">
                {/* Header */}
                <div className="grid grid-cols-[60px_repeat(7,1fr)] border-b border-gray-100">
                  <div className="p-2" />
                  {weekDays.map((day) => (
                    <button
                      key={day.toISOString()}
                      onClick={() => setSelectedDate(day)}
                      className={cn(
                        'border-l border-gray-100 p-2 text-center transition-colors',
                        isSameDay(day, selectedDate) && 'bg-primary-50',
                        isToday(day) && 'bg-primary-50/50'
                      )}
                    >
                      <p className="text-[10px] font-medium uppercase text-gray-400">
                        {format(day, 'EEE', { locale: fr })}
                      </p>
                      <p className={cn(
                        'mx-auto mt-1 flex h-8 w-8 items-center justify-center rounded-full text-sm font-semibold',
                        isToday(day) ? 'bg-primary-600 text-white' : 'text-gray-700'
                      )}>
                        {format(day, 'd')}
                      </p>
                    </button>
                  ))}
                </div>

                {/* Time grid */}
                {hours.map((hour) => (
                  <div key={hour} className="grid grid-cols-[60px_repeat(7,1fr)] border-b border-gray-50">
                    <div className="flex items-start justify-end pr-2 pt-1 text-[10px] font-medium text-gray-400">
                      {String(hour).padStart(2, '0')}:00
                    </div>
                    {weekDays.map((day) => {
                      const dayApts = getAppointmentsForDay(day).filter(
                        (a) => parseInt(a.startTime.split(':')[0]) === hour
                      );
                      return (
                        <div
                          key={day.toISOString()}
                          className={cn(
                            'relative min-h-[48px] border-l border-gray-100 px-0.5 py-0.5',
                            isSameDay(day, selectedDate) && 'bg-primary-50/30'
                          )}
                          onClick={() => { setSelectedDate(day); openNewAppointment(day); }}
                        >
                          {dayApts.map((apt) => (
                            <div
                              key={apt.id}
                              onClick={(e) => { e.stopPropagation(); openEditAppointment(apt); }}
                              className={cn(
                                'cursor-pointer rounded-md border px-1.5 py-1 text-[10px] leading-tight transition-all hover:shadow-sm',
                                typeConfig[apt.type].bg
                              )}
                            >
                              <p className={cn('font-semibold truncate', typeConfig[apt.type].color)}>
                                {apt.startTime}
                              </p>
                              <p className="truncate text-gray-600">{apt.patient}</p>
                            </div>
                          ))}
                        </div>
                      );
                    })}
            </div>
          ))}
              </div>
            </div>
          )}
        </div>

        {/* ── Right sidebar: Selected day detail ── */}
        <div className="space-y-4">
          {/* Selected date card */}
          <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-gray-400">
                  {format(selectedDate, 'EEEE', { locale: fr })}
                </p>
                <p className="mt-0.5 text-lg font-bold text-gray-900">
                  {format(selectedDate, 'd MMMM yyyy', { locale: fr })}
                </p>
              </div>
              <button
                onClick={() => openNewAppointment(selectedDate)}
                className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary-50 text-primary-600 transition-colors hover:bg-primary-100"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-3 text-xs text-gray-500">
              {selectedDayAppointments.length === 0
                ? 'Aucun rendez-vous ce jour'
                : `${selectedDayAppointments.length} rendez-vous`
              }
            </p>
          </div>

          <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-4">
            <div className="mb-2 flex items-center justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-amber-700">Demandes téléconsultation</p>
                <div className="mt-1 flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                    <span className="inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
                    LIVE
                  </span>
                  <span className="text-[10px] text-amber-700">{syncLabel}</span>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-700">
                  {pendingTeleconsultationRequests.length}
                </span>
                {urgentPendingCount > 0 && (
                  <span className="rounded-full bg-red-100 px-2 py-0.5 text-[11px] font-semibold text-red-700">
                    {urgentPendingCount} urgent{urgentPendingCount > 1 ? 'es' : 'e'}
                  </span>
                )}
              </div>
            </div>
            <div className="space-y-2">
              {pendingTeleconsultationRequests.slice(0, 5).map((apt) => (
                <div key={apt.id} className="rounded-lg border border-amber-200 bg-white p-3">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-semibold text-gray-900">{apt.patient}</p>
                    {computeUrgencyScore(apt) >= 80 ? (
                      <span className="rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-semibold text-red-700">
                        Urgent
                      </span>
                    ) : (
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                        Standard
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-[11px] text-gray-600">
                    {format(parseISO(apt.date), 'dd MMM yyyy', { locale: fr })} - {apt.startTime}
                  </p>
                  <div className="mt-2 flex gap-2">
                    <Button
                      size="sm"
                      className="h-7 gap-1 rounded-md bg-emerald-600 px-2 text-[11px] hover:bg-emerald-700"
                      disabled={processingRequestId === apt.id}
                      onClick={() => acceptTeleconsultationRequest(apt)}
                    >
                      <Check className="h-3 w-3" />
                      Accepter
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-7 rounded-md border-red-200 px-2 text-[11px] text-red-600 hover:bg-red-50"
                      disabled={processingRequestId === apt.id}
                      onClick={() => rejectTeleconsultationRequest(apt)}
                    >
                      Refuser
                    </Button>
                  </div>
                </div>
              ))}
              {pendingTeleconsultationRequests.length === 0 && (
                <p className="text-xs text-gray-600">Aucune demande en attente.</p>
              )}
            </div>
          </div>

          {/* Appointments list */}
          <div className="space-y-2">
            <AnimatePresence mode="popLayout">
              {selectedDayAppointments.map((apt) => (
                <motion.div
                  key={apt.id}
                  layout
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className={cn(
                    'group rounded-xl border bg-white p-4 shadow-sm transition-all hover:shadow-md',
                    'border-gray-200'
                  )}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-start gap-3">
                      <div className={cn('mt-0.5 h-2.5 w-2.5 shrink-0 rounded-full', typeConfig[apt.type].dot)} />
                      <div>
                        <p className="text-sm font-semibold text-gray-900">{apt.title}</p>
                        <div className="mt-1.5 space-y-1">
                          <div className="flex items-center gap-1.5 text-xs text-gray-500">
                            <User className="h-3 w-3" />
                            {apt.patient}
                          </div>
                          <div className="flex items-center gap-1.5 text-xs text-gray-500">
                            <Clock className="h-3 w-3" />
                            {apt.startTime} — {apt.endTime}
                          </div>
                          <div className="flex items-center gap-1.5 text-xs text-gray-500">
                            {apt.type === 'teleconsultation' ? <Video className="h-3 w-3" /> : <MapPin className="h-3 w-3" />}
                            {apt.location}
                          </div>
                        </div>
                        <span className={cn(
                          'mt-2 inline-block rounded-md px-2 py-0.5 text-[10px] font-semibold',
                          typeConfig[apt.type].bg, typeConfig[apt.type].color
                        )}>
                          {typeConfig[apt.type].label}
                        </span>
                        <span className={cn(
                          'ml-2 mt-2 inline-block rounded-md px-2 py-0.5 text-[10px] font-semibold',
                          apt.status === 'confirmed'
                            ? 'bg-emerald-100 text-emerald-700'
                            : apt.status === 'cancelled'
                              ? 'bg-red-100 text-red-700'
                              : 'bg-amber-100 text-amber-700'
                        )}>
                          {apt.status === 'confirmed' ? 'Accepté' : apt.status === 'cancelled' ? 'Refusé' : 'En attente'}
                        </span>
                        {apt.type === 'teleconsultation' && apt.status === 'confirmed' && apt.roomId && (
                          <div className="mt-2 flex flex-wrap gap-2">
                            <Button
                              size="sm"
                              className="h-7 gap-1 rounded-md bg-violet-600 px-2 text-[11px] hover:bg-violet-700"
                              onClick={() => setActiveRoom({ roomId: apt.roomId!, patientName: apt.patient })}
                            >
                              <Phone className="h-3 w-3" />
                              Démarrer visio
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-7 gap-1 rounded-md px-2 text-[11px]"
                              onClick={() => void copyRoomCode(apt.roomId!)}
                            >
                              <Copy className="h-3 w-3" />
                              Copier code
                            </Button>
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="flex gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                      <button
                        onClick={() => openEditAppointment(apt)}
                        className="flex h-7 w-7 items-center justify-center rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-600"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() => deleteAppointment(apt.id)}
                        className="flex h-7 w-7 items-center justify-center rounded-lg text-gray-400 hover:bg-red-50 hover:text-red-500"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>

            {selectedDayAppointments.length === 0 && (
              <div className="flex flex-col items-center rounded-xl border border-dashed border-gray-200 bg-gray-50/50 py-10 text-center">
                <CalendarIcon className="h-8 w-8 text-gray-300" />
                <p className="mt-3 text-sm font-medium text-gray-500">Journée libre</p>
                <p className="mt-1 text-xs text-gray-400">Cliquez sur + pour ajouter un rendez-vous</p>
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-4 gap-1.5 rounded-lg text-xs"
                  onClick={() => openNewAppointment(selectedDate)}
                >
                  <Plus className="h-3 w-3" />
                  Ajouter
                </Button>
              </div>
            )}
          </div>

          {/* Legend */}
          <div className="rounded-xl border border-gray-100 bg-gray-50/50 p-4">
            <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-gray-400">Légende</p>
            <div className="grid grid-cols-2 gap-2">
              {Object.entries(typeConfig).map(([key, { label, dot }]) => (
                <div key={key} className="flex items-center gap-2">
                  <div className={cn('h-2.5 w-2.5 rounded-full', dot)} />
                  <span className="text-[11px] text-gray-600">{label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {activeRoom && doctorUser && (
        <div className="fixed inset-0 z-[70] bg-black p-3">
          <div className="mb-3 flex items-center justify-between rounded-xl bg-gray-900 px-4 py-2 text-white">
            <div>
              <p className="text-sm font-semibold">Téléconsultation en direct</p>
              <p className="text-xs text-gray-300">
                Patient: {activeRoom.patientName} - Salle: {activeRoom.roomId}
              </p>
            </div>
            <Button
              variant="outline"
              className="border-gray-600 bg-transparent text-white hover:bg-gray-800"
              onClick={() => setActiveRoom(null)}
            >
              Fermer
            </Button>
          </div>
          <VideoInterface
            roomId={activeRoom.roomId}
            participantId={doctorUser.id}
            participantName={`${doctorUser.firstName} ${doctorUser.lastName}`.trim() || 'Médecin'}
            participantRole="doctor"
            onLeave={() => setActiveRoom(null)}
          />
        </div>
      )}

      {/* ════════════ Modal: Create / Edit appointment ════════════ */}
      <AnimatePresence>
        {showModal && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 bg-black/30 backdrop-blur-sm"
              onClick={() => setShowModal(false)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
            >
              <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl sm:p-6">
                <div className="mb-6 flex items-center justify-between">
                  <h3 className="text-lg font-bold text-gray-900">
                    {editingApt ? 'Modifier le rendez-vous' : 'Nouveau rendez-vous'}
                  </h3>
                  <button
                    onClick={() => setShowModal(false)}
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-400 hover:bg-gray-100"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-gray-700">Titre du rendez-vous *</label>
                    <input
                      type="text"
                      value={formData.title}
                      onChange={(e) => setFormData((p) => ({ ...p, title: e.target.value }))}
                      placeholder="Consultation générale"
                      className="h-10 w-full rounded-lg border border-gray-200 bg-gray-50 px-3 text-sm focus:border-primary-300 focus:outline-none focus:ring-1 focus:ring-primary-200"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-gray-700">Nom du patient *</label>
                    <input
                      type="text"
                      value={formData.patient}
                      onChange={(e) => setFormData((p) => ({ ...p, patient: e.target.value }))}
                      placeholder="Serge Malonga"
                      className="h-10 w-full rounded-lg border border-gray-200 bg-gray-50 px-3 text-sm focus:border-primary-300 focus:outline-none focus:ring-1 focus:ring-primary-200"
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-gray-700">Date *</label>
                      <input
                        type="date"
                        value={formData.date}
                        onChange={(e) => setFormData((p) => ({ ...p, date: e.target.value }))}
                        className="h-10 w-full rounded-lg border border-gray-200 bg-gray-50 px-3 text-sm focus:border-primary-300 focus:outline-none focus:ring-1 focus:ring-primary-200"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-gray-700">Début</label>
                      <input
                        type="time"
                        value={formData.startTime}
                        onChange={(e) => setFormData((p) => ({ ...p, startTime: e.target.value }))}
                        className="h-10 w-full rounded-lg border border-gray-200 bg-gray-50 px-3 text-sm focus:border-primary-300 focus:outline-none focus:ring-1 focus:ring-primary-200"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-gray-700">Fin</label>
                      <input
                        type="time"
                        value={formData.endTime}
                        onChange={(e) => setFormData((p) => ({ ...p, endTime: e.target.value }))}
                        className="h-10 w-full rounded-lg border border-gray-200 bg-gray-50 px-3 text-sm focus:border-primary-300 focus:outline-none focus:ring-1 focus:ring-primary-200"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-gray-700">Type</label>
                      <select
                        value={formData.type}
                        onChange={(e) => setFormData((p) => ({ ...p, type: e.target.value as AppointmentType }))}
                        className="h-10 w-full rounded-lg border border-gray-200 bg-gray-50 px-3 text-sm focus:border-primary-300 focus:outline-none"
                      >
                        {Object.entries(typeConfig).map(([key, { label }]) => (
                          <option key={key} value={key}>{label}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-gray-700">Lieu</label>
                      <input
                        type="text"
                        value={formData.location}
                        onChange={(e) => setFormData((p) => ({ ...p, location: e.target.value }))}
                        placeholder="Cabinet A"
                        className="h-10 w-full rounded-lg border border-gray-200 bg-gray-50 px-3 text-sm focus:border-primary-300 focus:outline-none focus:ring-1 focus:ring-primary-200"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-gray-700">Notes</label>
                    <textarea
                      value={formData.notes}
                      onChange={(e) => setFormData((p) => ({ ...p, notes: e.target.value }))}
                      rows={3}
                      placeholder="Notes supplémentaires..."
                      className="w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm focus:border-primary-300 focus:outline-none focus:ring-1 focus:ring-primary-200"
                    />
                  </div>
                </div>

                <div className="mt-6 flex flex-wrap items-center justify-end gap-3">
                  <Button
                    variant="outline"
                    onClick={() => setShowModal(false)}
                    className="rounded-lg text-sm"
                  >
                    Annuler
                  </Button>
                  <Button
                    onClick={saveAppointment}
                    disabled={saving}
                    className="gap-1.5 rounded-lg bg-primary-600 text-sm font-medium shadow-sm hover:bg-primary-700"
                  >
                    {editingApt ? 'Enregistrer' : 'Créer le rendez-vous'}
                  </Button>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}

function mapApiAppointment(api: ApiAppointment): Appointment {
  const roomId = extractRoomId(api.location);
  return {
    id: api.id,
    title: api.title,
    patient: api.patient_name || 'Patient',
    patientId: api.patient_id,
    date: api.date,
    startTime: api.start_time,
    endTime: api.end_time,
    type: api.type,
    location: api.location || (api.type === 'teleconsultation' ? 'En ligne' : 'Cabinet'),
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

function computeUrgencyScore(appointment: Appointment): number {
  const text = `${appointment.title} ${appointment.notes || ''}`.toLowerCase();
  const urgentKeywords = ['urgence', 'urgent', 'douleur', 'critique', 'saignement', 'respir'];
  const hasUrgentKeyword = urgentKeywords.some((keyword) => text.includes(keyword));
  const appointmentDate = parseISO(appointment.date);
  const now = Date.now();
  const diffMs = appointmentDate.getTime() - now;
  const minutesUntil = Math.floor(diffMs / (60 * 1000));
  const isVerySoon = minutesUntil <= 60;
  const isSoon = minutesUntil > 60 && minutesUntil <= 240;

  let score = 0;
  if (hasUrgentKeyword) score += 70;
  if (isVerySoon) score += 30;
  else if (isSoon) score += 15;
  return score;
}

function playIncomingRequestSound() {
  try {
    const AudioCtx = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const beep = (startAt: number, frequency: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = frequency;
      gain.gain.value = 0.0001;
      osc.connect(gain);
      gain.connect(ctx.destination);
      const now = ctx.currentTime + startAt;
      gain.gain.exponentialRampToValueAtTime(0.08, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
      osc.start(now);
      osc.stop(now + 0.23);
    };
    beep(0, 880);
    beep(0.2, 988);
    window.setTimeout(() => void ctx.close(), 1000);
  } catch {
    // Ignore sound failures (browser autoplay/security policies).
  }
}
