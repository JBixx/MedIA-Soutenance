import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { CalendarPlus, CreditCard, Users, Video, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { KPICard } from '@/components/ui/KPICard';
import { cn } from '@/lib/utils';
import { hospitalTeleconsultationPath, ROUTES } from '@/constants/routes';
import {
  fetchHospitalRequests,
  type HospitalAppointment,
} from '@/services/api/hospital';
import { getApiErrorMessage } from '@/services/api/auth';
import {
  fetchHospitalPayments,
  formatXaf,
  payPendingPayment,
  STATUS_LABEL as PAYMENT_STATUS_LABEL,
  type PaymentInput,
  type TeleconsultPayment,
} from '@/services/api/billing';
import { PaymentMethodPicker } from '@/components/billing/PaymentMethodPicker';
import { validatePaymentInput } from '@/components/billing/paymentValidation';
import { useToast } from '@/components/ui/toast';
import {
  isAppointmentToday,
  PRIORITY_LABEL,
  QUEUE_LABEL,
  queueState,
  sortHospitalQueue,
} from './hospitalQueue';

const PAYMENT_TONE: Record<string, string> = {
  paid: 'bg-[#E8F6F3] text-[#2B8C7E]',
  pending: 'bg-[#FFF6DC] text-[#B45309]',
  refunded: 'bg-[#EEF2FF] text-[#4F46E5]',
  cancelled: 'bg-[var(--surface-muted)] text-[var(--text-secondary)]',
};

const STATUS_LABEL: Record<string, string> = {
  scheduled: 'En attente du spécialiste',
  confirmed: 'Acceptée par le spécialiste',
  in_progress: 'En cours',
  completed: 'Terminée',
  cancelled: 'Déclinée',
};

export function HospitalRequestsPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const focusId = params.get('focus');
  const [requests, setRequests] = useState<HospitalAppointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<'today' | 'all'>('today');
  const focusRef = useRef<HTMLLIElement | null>(null);
  const [payments, setPayments] = useState<Record<string, TeleconsultPayment>>({});
  const [paying, setPaying] = useState<TeleconsultPayment | null>(null);
  const [payInput, setPayInput] = useState<PaymentInput>({ method: 'mtn_momo', phone: '' });
  const [paySubmitting, setPaySubmitting] = useState(false);
  const { success, error: toastError } = useToast();

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const [data, paymentList] = await Promise.all([
        fetchHospitalRequests(),
        fetchHospitalPayments().catch(() => [] as TeleconsultPayment[]),
      ]);
      setRequests(sortHospitalQueue(Array.isArray(data) ? data : []));
      setPayments(Object.fromEntries(paymentList.map((p) => [p.appointment_id, p])));
      setError(null);
    } catch (err) {
      if (!silent) {
        setError(getApiErrorMessage(err, 'Impossible de charger les demandes.'));
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
    const id = window.setInterval(() => {
      if (document.visibilityState === 'visible') void load(true);
    }, 15000);
    return () => window.clearInterval(id);
  }, [load]);

  // Une notification peut cibler une demande qui n'est pas du jour : on élargit le filtre.
  useEffect(() => {
    if (!focusId || !requests.length) return;
    const target = requests.find((req) => req.id === focusId);
    if (target && !isAppointmentToday(target)) setFilter('all');
  }, [focusId, requests]);

  useEffect(() => {
    focusRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [focusId, filter, requests.length]);

  const visible = useMemo(() => {
    const base = filter === 'today' ? requests.filter(isAppointmentToday) : requests;
    // Les demandes déclinées restent visibles dans « Toutes » pour que l'hôpital en soit informé.
    return filter === 'today' ? base.filter((req) => queueState(req) !== 'cancelled') : base;
  }, [filter, requests]);

  const submitPayment = async () => {
    if (!paying) return;
    const problem = validatePaymentInput(payInput);
    if (problem) {
      toastError(problem);
      return;
    }
    setPaySubmitting(true);
    try {
      const updated = await payPendingPayment(paying.id, payInput);
      setPayments((prev) => ({ ...prev, [updated.appointment_id]: updated }));
      success(`Paiement de ${formatXaf(updated.amount)} confirmé (réf. ${updated.reference}).`);
      setPaying(null);
    } catch (err) {
      toastError(getApiErrorMessage(err, 'Le paiement n’a pas pu être effectué.'));
    } finally {
      setPaySubmitting(false);
    }
  };

  const stats = useMemo(() => {
    const today = requests.filter(isAppointmentToday);
    return {
      today: today.length,
      waiting: today.filter((r) => queueState(r) === 'waiting').length,
      ready: today.filter((r) => queueState(r) === 'ready').length,
      all: requests.length,
    };
  }, [requests]);

  return (
    <div className="space-y-4 2xl:space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-semibold text-[var(--text-primary)]">File de téléconsultation</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Suivez vos demandes et rejoignez la salle vidéo dès que le patient est prêt.
          </p>
        </div>
        <Button asChild className="bg-[var(--primary)] hover:bg-[var(--primary-dark)]">
          <Link to={ROUTES.HOSPITAL_BOOK}>
            <CalendarPlus className="mr-2 h-4 w-4" />
            Nouvelle demande
          </Link>
        </Button>
      </div>

      <div className="dashboard-kpi-grid">
        <KPICard title="Aujourd’hui" value={stats.today} trendLabel={`${stats.today}`} icon={Users} tone="teal" />
        <KPICard title="En attente" value={stats.waiting} trendLabel={`${stats.waiting}`} icon={CalendarPlus} tone="yellow" />
        <KPICard title="Salles prêtes" value={stats.ready} trendLabel={`${stats.ready}`} icon={Video} tone="violet" />
        <KPICard title="Total" value={stats.all} trendLabel={`${stats.all}`} icon={Users} tone="pink" />
      </div>

      <div className="flex gap-2">
        {([
          { id: 'today', label: 'Aujourd’hui' },
          { id: 'all', label: 'Toutes les demandes' },
        ] as const).map((opt) => (
          <button
            key={opt.id}
            type="button"
            onClick={() => setFilter(opt.id)}
            className={`h-9 rounded-lg px-3 text-sm font-medium ${
              filter === opt.id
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
          <p className="text-sm font-semibold text-[var(--text-primary)]">
            {visible.length} demande(s) {filter === 'today' ? 'aujourd’hui' : 'au total'}
          </p>
        </div>
        <div className="px-5">
          {loading && <p className="py-6 text-sm text-[var(--text-secondary)]">Chargement de la file...</p>}
          {error && (
            <div className="flex flex-wrap items-center justify-between gap-3 py-6">
              <p className="text-sm text-red-600">{error}</p>
              <Button size="sm" variant="outline" onClick={() => void load()}>
                Réessayer
              </Button>
            </div>
          )}
          {!loading && !error && visible.length === 0 && (
            <p className="py-6 text-sm text-[var(--text-secondary)]">
              {filter === 'today'
                ? 'Aucun patient en file aujourd’hui. Consultez « Toutes les demandes » ou réservez une téléconsultation.'
                : 'Aucune demande pour le moment. Réservez une téléconsultation pour commencer.'}
            </p>
          )}
          <ul className="divide-y divide-[var(--border)]">
            {visible.map((req) => {
              const state = queueState(req);
              const focused = req.id === focusId;
              const canJoin = state === 'waiting' || state === 'ready';
              return (
                <li
                  key={req.id}
                  ref={focused ? focusRef : undefined}
                  className={cn(
                    'flex flex-wrap items-start justify-between gap-3 py-4',
                    focused && '-mx-5 bg-[var(--primary-light)] px-5'
                  )}
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[var(--text-primary)]">
                      {req.patient_name || req.title}
                    </p>
                    <p className="text-xs text-[var(--text-secondary)]">
                      {formatDay(req.date)} · {req.start_time}–{req.end_time} ·{' '}
                      {PRIORITY_LABEL[req.priority] || req.priority}
                    </p>
                    <p className="mt-1 text-xs font-medium text-[var(--text-secondary)]">
                      {STATUS_LABEL[req.status] || req.status}
                    </p>
                    {req.notes && (
                      <p className="mt-1 line-clamp-2 text-xs text-[var(--text-secondary)]">Motif : {req.notes}</p>
                    )}
                    {payments[req.id] && (
                      <p className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-[var(--text-secondary)]">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${PAYMENT_TONE[payments[req.id].status] ?? ''}`}
                        >
                          {PAYMENT_STATUS_LABEL[payments[req.id].status]}
                        </span>
                        {formatXaf(payments[req.id].amount)} · réf. {payments[req.id].reference}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        state === 'ready'
                          ? 'bg-[#E8F6F3] text-[#2B8C7E]'
                          : state === 'done' || state === 'cancelled'
                            ? 'bg-[var(--surface-muted)] text-[var(--text-secondary)]'
                            : 'bg-[#FFF6DC] text-[#D5A620]'
                      }`}
                    >
                      {QUEUE_LABEL[state]}
                    </span>
                    {payments[req.id]?.status === 'pending' && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setPayInput({ method: 'mtn_momo', phone: '' });
                          setPaying(payments[req.id]);
                        }}
                      >
                        <CreditCard className="mr-1 h-4 w-4" />
                        Payer
                      </Button>
                    )}
                    {canJoin && (
                      <Button
                        size="sm"
                        className="bg-[var(--primary)] hover:bg-[var(--primary-dark)]"
                        onClick={() => navigate(hospitalTeleconsultationPath(req.id))}
                      >
                        <Video className="mr-1 h-4 w-4" />
                        {state === 'ready' ? 'Rejoindre' : 'Ouvrir la salle'}
                      </Button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </div>

      {paying && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 p-4" onClick={() => setPaying(null)}>
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Régler la téléconsultation"
            className="preclinic-card w-full max-w-lg space-y-4 p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold text-[var(--text-primary)]">Régler la téléconsultation</h2>
                <p className="mt-1 text-sm text-[var(--text-secondary)]">
                  {formatXaf(paying.amount)} · réf. {paying.reference}
                </p>
              </div>
              <button type="button" aria-label="Fermer" onClick={() => setPaying(null)} className="rounded-lg p-1 hover:bg-[var(--surface-muted)]">
                <X className="h-5 w-5" />
              </button>
            </div>
            <PaymentMethodPicker value={payInput} onChange={setPayInput} instantOnly />
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setPaying(null)}>Annuler</Button>
              <Button
                disabled={paySubmitting}
                className="bg-[var(--primary)] hover:bg-[var(--primary-dark)]"
                onClick={() => void submitPayment()}
              >
                {paySubmitting ? 'Paiement…' : `Payer ${formatXaf(paying.amount)}`}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function formatDay(value: string) {
  try {
    return format(new Date(value), 'EEEE dd MMM', { locale: fr });
  } catch {
    return value;
  }
}
