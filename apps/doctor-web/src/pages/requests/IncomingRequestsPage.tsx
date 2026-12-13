import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { Building2, Check, Copy, FileText, MessageCircle, Phone, Sparkles, Video, X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { KPICard } from '@/components/ui/KPICard';
import { VideoInterface } from '@/pages/consultation/components/VideoInterface';
import {
  fetchSpecialistIncoming,
  type HospitalAppointment,
} from '@/services/api/hospital';
import { updateAppointment } from '@/services/api/consultations';
import {
  createTeleconsultationRoom,
  extractRoomId,
  hospitalJoinUrl,
} from '@/services/api/teleconsultation';
import { useAuthStore } from '@/store/authStore';
import { useToast } from '@/components/ui/toast';
import { cn } from '@/lib/utils';
import { ROUTES } from '@/constants/routes';
import { getApiErrorMessage } from '@/services/api/auth';
import { fetchAppointmentAnalysis, reanalyseAppointment, type AIPrediction } from '@/services/api/ai';
import { AIPredictionCard } from '@/components/ai/AIPredictionCard';
import { PrescriptionComposer } from '@/components/prescription/PrescriptionComposer';

const priorityLabel: Record<string, string> = {
  low: 'Faible',
  medium: 'Modérée',
  high: 'Élevée',
  critical: 'Critique',
};

const priorityOrder = ['critical', 'high', 'medium', 'low'];

const statusLabel: Record<string, string> = {
  scheduled: 'À traiter',
  confirmed: 'Acceptée',
  in_progress: 'En cours',
  completed: 'Terminée',
  cancelled: 'Refusée',
};

function sortByPriority(list: HospitalAppointment[]) {
  const rank = (p: string) => {
    const index = priorityOrder.indexOf(p);
    return index === -1 ? priorityOrder.length : index;
  };
  return [...list].sort((a, b) => rank(a.priority) - rank(b.priority));
}

export function IncomingRequestsPage() {
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const focusId = params.get('focus');
  const focusRef = useRef<HTMLLIElement | null>(null);
  const { success, error: toastError } = useToast();
  const [requests, setRequests] = useState<HospitalAppointment[]>([]);
  const [filter, setFilter] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [openingId, setOpeningId] = useState<string | null>(null);
  const [actingId, setActingId] = useState<string | null>(null);
  const [activeRoom, setActiveRoom] = useState<{
    roomId: string;
    patientName: string;
    joinUrl: string;
    appointmentId: string;
  } | null>(null);

  const load = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      try {
        const data = await fetchSpecialistIncoming(filter || undefined);
        setRequests(sortByPriority(data));
        setError(null);
      } catch (err) {
        if (!silent) setError(getApiErrorMessage(err, 'Impossible de charger les demandes hospitalières.'));
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [filter]
  );

  useEffect(() => {
    void load();
    // Les nouvelles demandes (aussi signalées par la cloche) apparaissent sans recharger la page.
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') void load(true);
    }, 20000);
    return () => window.clearInterval(timer);
  }, [load]);

  // Arrivée depuis une notification : on déplie la demande ciblée et on la met en évidence.
  useEffect(() => {
    if (!focusId || !requests.some((r) => r.id === focusId)) return;
    setExpanded(focusId);
    focusRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [focusId, requests]);

  const acceptRequest = async (req: HospitalAppointment) => {
    setActingId(req.id);
    try {
      const updated = await updateAppointment(req.id, {
        status: 'confirmed',
        type: 'teleconsultation',
      });
      setRequests((prev) =>
        prev.map((item) =>
          item.id === req.id
            ? { ...item, status: updated.status, location: updated.location || item.location }
            : item
        )
      );
      success('Demande acceptée — elle apparaît maintenant dans votre Planning.');
    } catch {
      toastError("Impossible d'accepter cette demande.");
    } finally {
      setActingId(null);
    }
  };

  const refuseRequest = async (req: HospitalAppointment) => {
    setActingId(req.id);
    try {
      await updateAppointment(req.id, { status: 'cancelled' });
      setRequests((prev) =>
        prev.map((item) => (item.id === req.id ? { ...item, status: 'cancelled' } : item))
      );
      success('Demande refusée.');
    } catch {
      toastError('Impossible de refuser cette demande.');
    } finally {
      setActingId(null);
    }
  };

  const openTeleconsult = async (req: HospitalAppointment) => {
    setOpeningId(req.id);
    try {
      if (req.status !== 'confirmed') {
        await updateAppointment(req.id, { status: 'confirmed', type: 'teleconsultation' });
      }
      const room = await createTeleconsultationRoom(req.id);
      const joinUrl = hospitalJoinUrl(room.room_id);
      setRequests((prev) =>
        prev.map((item) =>
          item.id === req.id ? { ...item, location: room.room_id, status: 'confirmed' } : item
        )
      );
      setActiveRoom({
        appointmentId: req.id,
        roomId: room.room_id,
        patientName: req.patient_name || 'Patient hôpital',
        joinUrl,
      });
      success('Salle WebRTC prête — l’hôpital peut rejoindre avec le même lien.');
    } catch {
      toastError('Impossible d’ouvrir la salle de téléconsultation.');
    } finally {
      setOpeningId(null);
    }
  };

  const copyJoinLink = async (url?: string) => {
    const joinUrl = url || activeRoom?.joinUrl;
    if (!joinUrl) return;
    try {
      // navigator.clipboard n'existe qu'en contexte sécurisé (HTTPS ou localhost).
      await navigator.clipboard.writeText(joinUrl);
      success('Lien hôpital copié.');
    } catch {
      window.prompt('Copiez le lien de la salle :', joinUrl);
    }
  };

  const [rxFor, setRxFor] = useState<HospitalAppointment | null>(null);
  const [predictions, setPredictions] = useState<Record<string, AIPrediction>>({});
  const [analysingId, setAnalysingId] = useState<string | null>(null);

  const loadAnalysis = useCallback(
    async (appointmentId: string, force = false) => {
      setAnalysingId(appointmentId);
      try {
        const result = force ? await reanalyseAppointment(appointmentId) : await fetchAppointmentAnalysis(appointmentId);
        setPredictions((prev) => ({ ...prev, [appointmentId]: result }));
      } catch (err) {
        toastError(getApiErrorMessage(err, 'Analyse IA indisponible.'));
      } finally {
        setAnalysingId(null);
      }
    },
    [toastError]
  );

  // Ouverture d'une demande sans analyse enregistrée (anciennes demandes) : on la calcule.
  useEffect(() => {
    if (!expanded) return;
    const req = requests.find((r) => r.id === expanded);
    if (req && !req.ai_prediction && !predictions[expanded]) void loadAnalysis(expanded);
  }, [expanded, requests, predictions, loadAnalysis]);

  const doctorName = user ? `Dr. ${user.firstName} ${user.lastName}` : 'Spécialiste';
  const stats = useMemo(() => {
    const critical = requests.filter((r) => r.priority === 'critical').length;
    const waiting = requests.filter((r) => r.status === 'scheduled').length;
    const live = requests.filter((r) => extractRoomId(r.location)).length;
    return { total: requests.length, critical, waiting, live };
  }, [requests]);

  if (activeRoom) {
    return (
      <div className="fixed inset-0 z-[80]">
        <VideoInterface
          roomId={activeRoom.roomId}
          appointmentId={activeRoom.appointmentId}
          participantId={user?.id || 'specialist'}
          participantName={doctorName}
          participantRole="doctor"
          meetingTitle={activeRoom.patientName}
          onLeave={() => setActiveRoom(null)}
        />
      </div>
    );
  }

  return (
    <div className="space-y-4 2xl:space-y-5">
      {rxFor && (
        <div className="fixed inset-0 z-[90] flex items-start justify-center overflow-y-auto bg-black/40 p-3 sm:p-8" onClick={() => setRxFor(null)}>
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Rédiger une ordonnance"
            className="preclinic-card w-full max-w-2xl p-5 sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold text-[var(--text-primary)]">Ordonnance</h2>
                <p className="text-sm text-[var(--text-secondary)]">
                  {rxFor.patient_name || 'Patient'} · {rxFor.requesting_facility || 'Établissement'}
                </p>
              </div>
              <button type="button" aria-label="Fermer" onClick={() => setRxFor(null)} className="rounded-lg p-1.5 hover:bg-[var(--surface-muted)]">
                <X className="h-5 w-5" />
              </button>
            </div>
            <PrescriptionComposer appointmentId={rxFor.id} patientName={rxFor.patient_name || 'Patient'} />
          </div>
        </div>
      )}
      <div>
        <h1 className="text-[22px] font-semibold text-[var(--text-primary)]">Demandes hospitalières</h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          File priorisée des téléconsultations demandées par les centres de santé, avec résumé IA.
        </p>
      </div>

      <div className="dashboard-kpi-grid">
        <KPICard title="Demandes" value={stats.total} trendLabel={`${stats.total}`} icon={Building2} tone="teal" />
        <KPICard title="Critiques" value={stats.critical} trendLabel={`${stats.critical}`} icon={Sparkles} tone="pink" trendPositive={stats.critical === 0} />
        <KPICard title="En attente" value={stats.waiting} trendLabel={`${stats.waiting}`} icon={Phone} tone="yellow" />
        <KPICard title="Salles ouvertes" value={stats.live} trendLabel={`${stats.live}`} icon={Video} tone="violet" />
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          { value: '', label: 'Toutes' },
          { value: 'critical', label: 'Critique' },
          { value: 'high', label: 'Élevée' },
          { value: 'medium', label: 'Modérée' },
          { value: 'low', label: 'Faible' },
        ].map((opt) => (
          <button
            key={opt.value || 'all'}
            type="button"
            onClick={() => setFilter(opt.value)}
            className={`h-9 rounded-lg px-3 text-sm font-medium ${
              filter === opt.value
                ? 'bg-[var(--primary)] text-white'
                : 'border border-[var(--border)] bg-[var(--bg-card)] text-[var(--text-secondary)]'
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      <div className="preclinic-card overflow-hidden">
        <div className="border-b border-[var(--border)] px-5 py-4">
          <p className="text-sm font-semibold text-[var(--text-primary)]">{requests.length} demande(s)</p>
        </div>
        <div className="px-5 py-2">
          {loading && <p className="py-6 text-sm text-[var(--text-secondary)]">Chargement...</p>}
          {error && <p className="py-6 text-sm text-red-600">{error}</p>}
          {!loading && !error && requests.length === 0 && (
            <p className="py-6 text-sm text-[var(--text-secondary)]">Aucune demande entrante pour le moment.</p>
          )}
          <ul className="divide-y divide-[var(--border)]">
            {requests.map((req) => {
              const roomId = extractRoomId(req.location);
              const focused = req.id === focusId;
              return (
                <li
                  key={req.id}
                  ref={focused ? focusRef : undefined}
                  className={cn('space-y-3 py-4', focused && '-mx-5 bg-[var(--primary-light)] px-5')}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-[var(--text-primary)]">
                        {req.patient_name || 'Patient'} — {req.requesting_facility || 'Établissement'}
                      </p>
                      <p className="text-xs text-[var(--text-secondary)]">
                        {format(new Date(req.date), 'EEEE dd MMM yyyy', { locale: fr })} ·{' '}
                        {req.start_time}–{req.end_time} · {statusLabel[req.status] || req.status}
                      </p>
                      {req.notes && (
                        <p className="mt-1 text-xs text-[var(--text-secondary)]">Motif : {req.notes}</p>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge
                        variant={
                          req.priority === 'critical' || req.priority === 'high'
                            ? 'destructive'
                            : 'secondary'
                        }
                      >
                        {priorityLabel[req.priority] || req.priority}
                      </Badge>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setExpanded((id) => (id === req.id ? null : req.id))}
                      >
                        {expanded === req.id ? 'Masquer IA' : 'Résumé IA'}
                      </Button>
                      {req.status !== 'confirmed' && req.status !== 'cancelled' && (
                        <>
                          <Button
                            size="sm"
                            className="bg-emerald-600 hover:bg-emerald-700"
                            disabled={actingId === req.id}
                            onClick={() => void acceptRequest(req)}
                          >
                            <Check className="mr-1 h-4 w-4" />
                            Accepter
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="text-red-600"
                            disabled={actingId === req.id}
                            onClick={() => void refuseRequest(req)}
                          >
                            <X className="mr-1 h-4 w-4" />
                            Refuser
                          </Button>
                        </>
                      )}
                      {req.status === 'confirmed' && (
                        <Button size="sm" variant="outline" onClick={() => setRxFor(req)}>
                          <FileText className="mr-1 h-4 w-4" />
                          Ordonnance
                        </Button>
                      )}
                      {req.requesting_doctor_id && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => navigate(`${ROUTES.MESSAGES}?contact=${req.requesting_doctor_id}`)}
                        >
                          <MessageCircle className="mr-1 h-4 w-4" />
                          Écrire
                        </Button>
                      )}
                      {roomId && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => void copyJoinLink(hospitalJoinUrl(roomId))}
                        >
                          <Copy className="mr-1 h-4 w-4" />
                          Lien
                        </Button>
                      )}
                      <Button
                        size="sm"
                        className="bg-[var(--primary)] hover:bg-[var(--primary-dark)]"
                        disabled={openingId === req.id || req.status === 'cancelled'}
                        onClick={() => void openTeleconsult(req)}
                      >
                        <Video className="mr-1 h-4 w-4" />
                        {openingId === req.id ? 'Ouverture...' : 'Visio'}
                      </Button>
                    </div>
                  </div>
                  {expanded === req.id && (
                    <motion.div
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="space-y-2 rounded-xl bg-[var(--surface-muted)] p-3"
                    >
                      {req.exams_notes && (
                        <p className="text-xs text-[var(--text-primary)]">
                          <span className="font-medium">Examens :</span> {req.exams_notes}
                        </p>
                      )}
                      <AIPredictionCard
                        prediction={predictions[req.id] ?? req.ai_prediction ?? null}
                        loading={analysingId === req.id}
                        onReanalyse={() => void loadAnalysis(req.id, true)}
                      />
                      {req.ai_summary && (
                        <details className="rounded-xl bg-[var(--bg-card)] px-3 py-2">
                          <summary className="cursor-pointer text-xs font-semibold text-[var(--text-secondary)]">
                            Résumé clinique transmis par l’établissement
                          </summary>
                          <pre className="mt-2 whitespace-pre-wrap font-sans text-xs text-[var(--text-primary)]">{req.ai_summary}</pre>
                        </details>
                      )}
                    </motion.div>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </div>
  );
}
