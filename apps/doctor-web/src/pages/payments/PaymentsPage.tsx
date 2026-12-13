import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { format, parseISO } from 'date-fns';
import { fr } from 'date-fns/locale';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { BellRing, Clock, Download, Loader2, RefreshCw, Search, Tag, TrendingDown, TrendingUp, Wallet } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/toast';
import { cn } from '@/lib/utils';
import { ROUTES } from '@/constants/routes';
import { getApiErrorMessage } from '@/services/api/auth';
import {
  fetchDoctorBilling,
  formatXaf,
  METHOD_LABEL,
  remindPayment,
  STATUS_LABEL,
  type DoctorBillingOverview,
  type PaymentStatus,
} from '@/services/api/billing';

const FILTERS: Array<{ id: PaymentStatus | 'all'; label: string }> = [
  { id: 'all', label: 'Tous' },
  { id: 'paid', label: 'Payés' },
  { id: 'pending', label: 'En attente' },
  { id: 'refunded', label: 'Remboursés' },
];

const STATUS_TONE: Record<string, string> = {
  paid: 'bg-[var(--primary-light)] text-[var(--primary)]',
  pending: 'bg-[#FFF6DC] text-[#B45309]',
  refunded: 'bg-[#EEF2FF] text-[#4F46E5]',
  cancelled: 'bg-[var(--surface-muted)] text-[var(--text-secondary)]',
};

const AMOUNT_TONE = {
  primary: 'bg-[var(--primary-light)] text-[var(--primary)]',
  violet: 'bg-[#F0EBFF] text-[#6D5BF5] dark:bg-[#2c2740] dark:text-[#A99CFF]',
  amber: 'bg-[#FFF6DC] text-[#B45309] dark:bg-[#3a3420] dark:text-[#F9C846]',
  slate: 'bg-[var(--surface-muted)] text-[var(--text-secondary)]',
} as const;

/** Carte de montant compacte : libellé discret, montant lisible, unité en retrait. */
function AmountCard({
  label,
  amount,
  hint,
  icon: Icon,
  tone,
  hintTone = 'neutral',
  loading,
}: {
  label: string;
  amount: number | null;
  hint: string;
  icon: LucideIcon;
  tone: keyof typeof AMOUNT_TONE;
  hintTone?: 'neutral' | 'up' | 'down';
  loading?: boolean;
}) {
  return (
    <article className="preclinic-card preclinic-card-hover flex min-w-0 flex-col gap-3 p-4">
      <div className="flex items-center gap-2.5">
        <span className={cn('inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl', AMOUNT_TONE[tone])}>
          <Icon className="h-[18px] w-[18px]" />
        </span>
        <p className="truncate text-xs font-medium uppercase tracking-wide text-[var(--text-muted)]">{label}</p>
      </div>
      {loading ? (
        <span className="h-6 w-28 animate-pulse rounded-md bg-[var(--surface-muted)]" />
      ) : (
        <p className="flex min-w-0 items-baseline gap-1.5 text-[var(--text-primary)]">
          <span className="truncate text-xl font-semibold tabular-nums leading-tight 2xl:text-[22px]">
            {amount === null ? '—' : new Intl.NumberFormat('fr-FR').format(amount)}
          </span>
          <span className="shrink-0 text-xs font-medium text-[var(--text-secondary)]">FCFA</span>
        </p>
      )}
      <p
        className={cn(
          'flex items-center gap-1 truncate text-xs',
          hintTone === 'up' && 'text-[var(--tone-green-fg)]',
          hintTone === 'down' && 'text-[#E05573]',
          hintTone === 'neutral' && 'text-[var(--text-secondary)]'
        )}
      >
        {hintTone === 'up' && <TrendingUp className="h-3.5 w-3.5 shrink-0" />}
        {hintTone === 'down' && <TrendingDown className="h-3.5 w-3.5 shrink-0" />}
        <span className="truncate">{hint}</span>
      </p>
    </article>
  );
}

function safeDate(value: string, pattern: string) {
  try {
    return format(parseISO(value), pattern, { locale: fr });
  } catch {
    return value;
  }
}

function monthLabel(key: string) {
  const [year, month] = key.split('-').map(Number);
  return format(new Date(year, month - 1, 1), 'MMM', { locale: fr });
}

/** Marque d'ordre des octets : accents corrects à l'ouverture du CSV dans Excel. */
const UTF8_BOM = String.fromCharCode(0xfeff);

function csvCell(value: string | number) {
  const text = String(value ?? '');
  return /[;"\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export default function PaymentsPage() {
  const { success, error: toastError } = useToast();
  const [data, setData] = useState<DoctorBillingOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<PaymentStatus | 'all'>('all');
  const [query, setQuery] = useState('');
  const [remindingId, setRemindingId] = useState<string | null>(null);

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      setData(await fetchDoctorBilling());
      setError(null);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Impossible de charger les paiements.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') void load(true);
    }, 30000);
    return () => window.clearInterval(timer);
  }, [load]);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (data?.items ?? []).filter((row) => {
      if (filter !== 'all' && row.status !== filter) return false;
      if (!q) return true;
      return [row.facility, row.patient_name ?? '', row.reference].some((v) => v.toLowerCase().includes(q));
    });
  }, [data, filter, query]);

  const monthTrend = useMemo(() => {
    if (!data || !data.last_month) return null;
    return Math.round(((data.this_month - data.last_month) / data.last_month) * 100);
  }, [data]);

  const chartData = useMemo(
    () => (data?.monthly ?? []).map((m) => ({ mois: monthLabel(m.month), Encaissé: m.paid, 'En attente': m.pending })),
    [data]
  );

  const remind = async (id: string) => {
    setRemindingId(id);
    try {
      await remindPayment(id);
      success('Rappel envoyé à l’établissement.');
    } catch (err) {
      toastError(getApiErrorMessage(err, 'Impossible d’envoyer le rappel.'));
    } finally {
      setRemindingId(null);
    }
  };

  const exportCsv = () => {
    const header = ['Date', 'Établissement', 'Patient', 'Méthode', 'Référence', 'Montant (FCFA)', 'Statut'];
    const lines = rows.map((r) =>
      [
        safeDate(r.paid_at || r.created_at, 'dd/MM/yyyy'),
        r.facility,
        r.patient_name ?? '',
        METHOD_LABEL[r.method] ?? r.method,
        r.reference,
        r.amount,
        STATUS_LABEL[r.status] ?? r.status,
      ]
        .map(csvCell)
        .join(';')
    );
    // BOM UTF-8 : accents corrects à l'ouverture dans Excel.
    const blob = new Blob([`${UTF8_BOM}${[header.join(';'), ...lines].join('\n')}`], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `paiements-mediacare-${format(new Date(), 'yyyy-MM-dd')}.csv`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="space-y-4 2xl:space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-semibold text-[var(--text-primary)]">Paiements & revenus</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Règlements des établissements pour vos téléconsultations.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => void load()} aria-label="Actualiser">
            <RefreshCw className={cn('h-4 w-4', loading && 'animate-spin')} />
          </Button>
          <Button variant="outline" onClick={exportCsv} disabled={!rows.length}>
            <Download className="mr-2 h-4 w-4" />
            Exporter (CSV)
          </Button>
        </div>
      </div>

      {error && (
        <div className="flex items-center justify-between rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <span>{error}</span>
          <Button size="sm" variant="outline" onClick={() => void load()}>Réessayer</Button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-2 xl:grid-cols-4 2xl:gap-4">
        <AmountCard
          label="Total encaissé"
          amount={data ? data.total_paid : null}
          hint={`${data?.paid_count ?? 0} paiement(s) reçu(s)`}
          icon={Wallet}
          tone="primary"
          loading={loading && !data}
        />
        <AmountCard
          label="Ce mois-ci"
          amount={data ? data.this_month : null}
          hint={monthTrend === null ? 'Pas de comparaison disponible' : `${monthTrend > 0 ? '+' : ''}${monthTrend} % vs mois dernier`}
          hintTone={monthTrend === null ? 'neutral' : monthTrend >= 0 ? 'up' : 'down'}
          icon={TrendingUp}
          tone="violet"
          loading={loading && !data}
        />
        <AmountCard
          label="En attente"
          amount={data ? data.pending_amount : null}
          hint={(data?.pending_count ?? 0) === 0 ? 'Aucune facture en attente' : `${data?.pending_count} facture(s) à relancer`}
          hintTone={(data?.pending_count ?? 0) === 0 ? 'neutral' : 'down'}
          icon={Clock}
          tone="amber"
          loading={loading && !data}
        />
        <AmountCard
          label="Tarif consultation"
          amount={data ? data.consultation_fee : null}
          hint="Modifiable dans Paramètres"
          icon={Tag}
          tone="slate"
          loading={loading && !data}
        />
      </div>

      <section className="preclinic-card p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-[var(--text-primary)]">Revenus des 6 derniers mois</h2>
          <Link to={ROUTES.SETTINGS} className="text-xs font-medium text-[var(--primary)] hover:underline">
            Modifier mon tarif
          </Link>
        </div>
        <div className="h-[240px]">
          {loading && !data ? (
            <div className="flex h-full items-center justify-center text-sm text-[var(--text-secondary)]">
              <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Chargement…
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} barGap={4} margin={{ top: 4, right: 4, left: 4, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke="var(--border)" />
                <XAxis dataKey="mois" tickLine={false} axisLine={false} tick={{ fill: 'var(--text-secondary)', fontSize: 12 }} />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  width={56}
                  tick={{ fill: 'var(--text-secondary)', fontSize: 11 }}
                  tickFormatter={(v: number) => (v >= 1000 ? `${Math.round(v / 1000)}k` : String(v))}
                />
                <Tooltip
                  cursor={{ fill: 'var(--surface-muted)' }}
                  formatter={(value: number) => formatXaf(value)}
                  contentStyle={{
                    background: 'var(--bg-card)',
                    border: '1px solid var(--border)',
                    borderRadius: 12,
                    color: 'var(--text-primary)',
                  }}
                />
                <Legend iconType="circle" wrapperStyle={{ fontSize: 12, color: 'var(--text-secondary)' }} />
                <Bar dataKey="Encaissé" fill="var(--primary)" radius={[6, 6, 0, 0]} maxBarSize={28} />
                <Bar dataKey="En attente" fill="#F2B544" radius={[6, 6, 0, 0]} maxBarSize={28} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </section>

      <section className="preclinic-card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] px-5 py-4">
          <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Filtrer par statut">
            {FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                role="tab"
                aria-selected={filter === f.id}
                onClick={() => setFilter(f.id)}
                className={cn(
                  'h-8 rounded-lg px-3 text-xs font-medium',
                  filter === f.id
                    ? 'bg-[var(--primary)] text-white'
                    : 'bg-[var(--surface-muted)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                )}
              >
                {f.label}
              </button>
            ))}
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Établissement, patient, réf."
              aria-label="Rechercher un paiement"
              className="h-9 w-full rounded-lg border border-[var(--border)] bg-[var(--bg-card)] pl-9 pr-3 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--primary)]"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-sm">
            <thead>
              <tr className="text-left text-[11px] uppercase tracking-wide text-[var(--text-muted)]">
                <th className="px-5 py-3 font-semibold">Date</th>
                <th className="px-3 py-3 font-semibold">Établissement</th>
                <th className="px-3 py-3 font-semibold">Patient</th>
                <th className="px-3 py-3 font-semibold">Méthode</th>
                <th className="px-3 py-3 font-semibold">Référence</th>
                <th className="px-3 py-3 text-right font-semibold">Montant</th>
                <th className="px-3 py-3 font-semibold">Statut</th>
                <th className="px-5 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {!loading && rows.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-5 py-10 text-center text-sm text-[var(--text-secondary)]">
                    {data?.items.length
                      ? 'Aucun paiement ne correspond à ce filtre.'
                      : 'Aucun paiement pour le moment. Ils apparaîtront dès qu’un établissement réservera une téléconsultation.'}
                  </td>
                </tr>
              )}
              {rows.map((row) => (
                <tr key={row.id} className="text-[var(--text-primary)] hover:bg-[var(--surface-muted)]/50">
                  <td className="whitespace-nowrap px-5 py-3">
                    {safeDate(row.paid_at || row.created_at, 'dd MMM yyyy')}
                    <span className="block text-[11px] text-[var(--text-muted)]">
                      Consult. {safeDate(row.appointment_date, 'dd/MM')}
                    </span>
                  </td>
                  <td className="px-3 py-3">{row.facility}</td>
                  <td className="px-3 py-3 text-[var(--text-secondary)]">{row.patient_name || '—'}</td>
                  <td className="whitespace-nowrap px-3 py-3 text-[var(--text-secondary)]">{METHOD_LABEL[row.method] ?? row.method}</td>
                  <td className="px-3 py-3 font-mono text-xs text-[var(--text-secondary)]">{row.reference}</td>
                  <td className="whitespace-nowrap px-3 py-3 text-right font-semibold">{formatXaf(row.amount)}</td>
                  <td className="px-3 py-3">
                    <span className={cn('rounded-full px-2.5 py-0.5 text-[11px] font-semibold', STATUS_TONE[row.status])}>
                      {STATUS_LABEL[row.status] ?? row.status}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-right">
                    {row.status === 'pending' && (
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={remindingId === row.id}
                        onClick={() => void remind(row.id)}
                      >
                        <BellRing className="mr-1 h-3.5 w-3.5" />
                        Relancer
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
