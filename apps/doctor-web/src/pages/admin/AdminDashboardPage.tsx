import { useEffect, useMemo, useState, type ComponentType } from 'react';
import { addDays, endOfMonth, endOfWeek, format, isSameMonth, isToday, startOfMonth, startOfWeek } from 'date-fns';
import { fr } from 'date-fns/locale';
import { motion } from 'framer-motion';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ChevronDown, HeartPulse, Stethoscope, Users, Waves } from 'lucide-react';
import { HeroBanner } from '@/components/ui/HeroBanner';
import { useAuthStore } from '@/store/authStore';
import { useThemeStore } from '@/store/themeStore';
import {
  fetchAdminStats,
  fetchDoctorsForReview,
  fetchAdminTeleconsultationOverview,
  type AdminDoctorCandidate,
  type AdminPlatformStats,
  type AdminTeleconsultationOverview,
} from '@/services/api/admin';

const fadeUp = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.4 } },
};

const stagger = {
  hidden: {},
  show: { transition: { staggerChildren: 0.07 } },
};

function useChartTheme() {
  const isDark = useThemeStore((state) => state.isDark);
  return {
    grid: isDark ? '#2a3340' : '#EEF0F4',
    tick: isDark ? '#9aa5b5' : '#B0BAC9',
    tooltipBg: isDark ? '#1a222c' : '#ffffff',
    tooltipBorder: isDark ? '#2a3340' : '#EEF0F4',
  };
}

export function AdminDashboardPage() {
  const [stats, setStats] = useState<AdminPlatformStats>({
    total_doctors: 0,
    pending_doctors: 0,
    validated_doctors: 0,
    rejected_doctors: 0,
    total_patients: 0,
    total_consultations: 0,
    new_doctors_this_month: 0,
  });
  const [doctors, setDoctors] = useState<AdminDoctorCandidate[]>([]);
  const [teleOverview, setTeleOverview] = useState<AdminTeleconsultationOverview>({
    total_consultations: 0,
    teleconsultations_total: 0,
    teleconsultations_today: 0,
    in_progress_count: 0,
    completed_count: 0,
    cancelled_count: 0,
    avg_duration_minutes: 0,
    upcoming: [],
  });
  const [hasApiError, setHasApiError] = useState(false);
  const { user } = useAuthStore();

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      try {
        const [statsResponse, doctorsResponse, teleResponse] = await Promise.all([
          fetchAdminStats(),
          fetchDoctorsForReview(),
          fetchAdminTeleconsultationOverview(),
        ]);
        if (!mounted) return;
        setStats(statsResponse);
        setDoctors(doctorsResponse);
        setTeleOverview(teleResponse);
        setHasApiError(false);
      } catch {
        if (!mounted) return;
        setHasApiError(true);
      }
    };
    void load();
    return () => {
      mounted = false;
    };
  }, []);

  const areaData = useMemo(
    () => [
      { label: 'En cours', value: teleOverview.in_progress_count },
      { label: "Aujourd'hui", value: teleOverview.teleconsultations_today },
      { label: 'Terminées', value: teleOverview.completed_count },
      { label: 'Annulées', value: teleOverview.cancelled_count },
    ],
    [teleOverview]
  );

  const tableRows = useMemo(() => {
    const statusLabel: Record<string, { label: string; statusTone: 'success' | 'danger' }> = {
      validated: { label: 'Validé', statusTone: 'success' },
      pending: { label: 'En attente', statusTone: 'danger' },
      rejected: { label: 'Rejeté', statusTone: 'danger' },
    };
    return doctors.slice(0, 6).map((doctor) => {
      const status = statusLabel[doctor.status] || statusLabel.pending;
      return {
        id: doctor.id,
        name: `Dr. ${doctor.first_name} ${doctor.last_name}`,
        diagnosis: doctor.specialty || '—',
        date: doctor.created_at ? format(new Date(doctor.created_at), 'dd.MM.yyyy') : '—',
        status: status.label,
        statusTone: status.statusTone,
      };
    });
  }, [doctors]);

  return (
    <div className="space-y-4 2xl:space-y-5">
      <div className="space-y-1">
        <div className="h-5 sm:h-6" aria-hidden />

        {hasApiError && (
          <div className="rounded-xl border border-[#FFE3EA] bg-[#FFF5F8] px-4 py-2 text-xs text-[#C64F71] dark:border-[#5a2a38] dark:bg-[#3a1e28] dark:text-[#f3a0b4]">
            Données en direct indisponibles. Aucune statistique n&apos;est affichée.
          </div>
        )}

        <HeroBanner
          title={`Bonjour${user ? `, ${user.firstName} ${user.lastName}` : ''}`}
          subtitle="Voici la vue consolidée des activités administratives, alimentée par la base de données."
          actionLabel="Creer un rendez-vous"
          flushTop
        />
      </div>

      <motion.div variants={stagger} initial="hidden" animate="show" className="dashboard-kpi-grid">
        <motion.div variants={fadeUp} className="min-w-0">
          <KpiClone title="Médecins" value={stats.total_doctors} unit="comptes" trend={`${stats.new_doctors_this_month} ce mois`} icon={HeartPulse} tone="teal" />
        </motion.div>
        <motion.div variants={fadeUp} className="min-w-0">
          <KpiClone title="Dossiers en attente" value={stats.pending_doctors} unit="cas" trend={`${stats.pending_doctors}`} icon={Stethoscope} tone="green" />
        </motion.div>
        <motion.div variants={fadeUp} className="min-w-0">
          <KpiClone title="Comptes validés" value={stats.validated_doctors} unit="profils" trend={`${stats.validated_doctors}`} icon={Users} tone="yellow" />
        </motion.div>
        <motion.div variants={fadeUp} className="min-w-0">
          <KpiClone
            title="Teleconsultations"
            value={teleOverview.teleconsultations_today}
            unit="aujourd'hui"
            trend={`${teleOverview.in_progress_count} en cours`}
            icon={Waves}
            tone="pink"
          />
        </motion.div>
      </motion.div>

      <motion.div variants={fadeUp} initial="hidden" animate="show" className="dashboard-split-grid">
        <StatsClone data={areaData} />
        <PlatformSnapshot stats={stats} teleOverview={teleOverview} />
      </motion.div>

      <motion.div
        variants={fadeUp}
        initial="hidden"
        animate="show"
        transition={{ delay: 0.08 }}
        className="dashboard-split-grid"
      >
        <MedicalHistoryClone rows={tableRows} />
        <ScheduleWidget teleOverview={teleOverview} />
      </motion.div>
    </div>
  );
}

function KpiClone({
  title,
  value,
  unit,
  trend,
  icon: Icon,
  tone,
}: {
  title: string;
  value: number | string;
  unit: string;
  trend: string;
  icon: ComponentType<{ className?: string }>;
  tone: 'teal' | 'green' | 'yellow' | 'pink';
}) {
  const toneMap = {
    teal: { iconBg: 'bg-[var(--primary-light)]', iconText: 'text-[var(--primary)]', bar: 'bg-[var(--primary)]', chart: [4, 6, 5, 8, 7] },
    green: { iconBg: 'bg-[var(--primary-light)]', iconText: 'text-[#4CAF82]', bar: 'bg-[#4CAF82]', chart: [5, 4, 6, 5, 7] },
    yellow: { iconBg: 'bg-[#FFF6DC] dark:bg-[#3a3420]', iconText: 'text-[#E1B53F] dark:text-[#F9C846]', bar: 'bg-[#F9C846]', chart: [2, 3, 4, 3, 5] },
    pink: { iconBg: 'bg-[#FFEAF0] dark:bg-[#3a2430]', iconText: 'text-[#FF6B8A]', bar: 'bg-[#FF6B8A]', chart: [3, 3, 4, 5, 6] },
  }[tone];

  return (
    <article className="preclinic-card preclinic-card-hover h-full min-w-0 p-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${toneMap.iconBg}`}>
            <Icon className={`h-4 w-4 ${toneMap.iconText}`} />
          </span>
          <span className="line-clamp-2 text-sm font-semibold leading-tight text-[var(--text-primary)]">{title}</span>
        </div>
        <span className="shrink-0 rounded-full bg-[#FFEAF0] px-2 py-0.5 text-[10px] font-semibold text-[#E05573] dark:bg-[#3a2430]">{trend}</span>
      </div>
      <p className="mt-3 text-xs text-[var(--text-secondary)]">vs mois precedent</p>
      <div className="mt-2 flex items-end justify-between">
        <p className="text-[28px] font-bold leading-none text-[var(--text-primary)]">
          {value} <span className="text-sm font-medium text-[var(--text-secondary)]">{unit}</span>
        </p>
        <div className="flex h-8 items-end gap-1">
          {toneMap.chart.map((h, i) => (
            <span key={i} className={`w-2 rounded-full ${toneMap.bar}`} style={{ height: `${h * 4}px`, opacity: 0.75 + i * 0.05 }} />
          ))}
        </div>
      </div>
    </article>
  );
}

function StatsClone({ data }: { data: { label: string; value: number }[] }) {
  const chart = useChartTheme();
  return (
    <section className="preclinic-card flex h-full min-w-0 flex-col p-5">
      <div className="mb-4 flex items-center justify-between gap-2">
        <div>
          <h3 className="text-[20px] font-semibold text-[var(--text-primary)] xl:text-[22px]">Statistiques de votre activite</h3>
          <p className="text-sm text-[var(--text-secondary)]">
            Répartition réelle des téléconsultations
          </p>
        </div>
        <div className="flex items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--bg-card)] px-3 py-1.5 text-xs text-[var(--text-secondary)]">
          2026 <ChevronDown className="h-3.5 w-3.5" />
        </div>
      </div>
      <div className="h-[220px] min-h-[200px] flex-1 sm:h-[250px]">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data}>
            <defs>
              <linearGradient id="healthGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--primary)" stopOpacity={0.35} />
                <stop offset="100%" stopColor="var(--primary)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke={chart.grid} />
            <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: chart.tick, fontSize: 12 }} />
            <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fill: chart.tick, fontSize: 12 }} />
            <Tooltip
              contentStyle={{
                backgroundColor: chart.tooltipBg,
                border: `1px solid ${chart.tooltipBorder}`,
                borderRadius: 10,
                color: 'var(--text-primary)',
              }}
            />
            <Area type="monotone" dataKey="value" stroke="var(--primary)" strokeWidth={3} fill="url(#healthGrad)" />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}

function MedicalHistoryClone({
  rows,
}: {
  rows: Array<{ id: string; name: string; diagnosis: string; date: string; status: string; statusTone: 'success' | 'danger' }>;
}) {
  return (
    <section className="preclinic-card h-full min-w-0 overflow-hidden">
      <header className="flex items-center justify-between gap-2 border-b border-[var(--border)] px-4 py-3 sm:px-5 sm:py-4">
        <h3 className="truncate text-[16px] font-semibold text-[var(--text-primary)] sm:text-[20px] xl:text-[22px]">
          Historique des médecins
        </h3>
        <button type="button" className="shrink-0 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--primary)]">
          Voir tout
        </button>
      </header>
      <div className="overflow-x-auto">
        <table className="w-full table-fixed">
          <thead>
            <tr className="text-left text-[10px] uppercase tracking-[0.08em] text-[var(--text-muted)] sm:text-[11px]">
              <th className="w-[38%] px-3 py-2.5 sm:px-5 sm:py-3">Nom du medecin</th>
              <th className="w-[26%] px-2 py-2.5 sm:px-5 sm:py-3">Diagnostic</th>
              <th className="w-[18%] px-2 py-2.5 sm:px-5 sm:py-3">Date</th>
              <th className="w-[18%] px-2 py-2.5 pr-3 sm:px-5 sm:py-3">Statut</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-5 py-8 text-sm text-[var(--text-secondary)]">
                  Aucun médecin à afficher pour le moment.
                </td>
              </tr>
            ) : (
              rows.map((row) => (
              <tr key={row.id} className="preclinic-row-hover border-t border-[var(--border)]">
                <td className="truncate px-3 py-3 text-sm font-semibold text-[var(--text-primary)] sm:px-5 sm:py-4">
                  {row.name}
                </td>
                <td className="truncate px-2 py-3 text-xs text-[var(--text-secondary)] sm:px-5 sm:py-4 sm:text-sm">
                  {row.diagnosis}
                </td>
                <td className="whitespace-nowrap px-2 py-3 text-xs text-[var(--text-secondary)] sm:px-5 sm:py-4 sm:text-sm">
                  {row.date}
                </td>
                <td className="px-2 py-3 pr-3 sm:px-5 sm:py-4">
                  <span className={`inline-flex rounded-full px-2 py-1 text-[10px] font-semibold sm:text-xs ${row.statusTone === 'success' ? 'bg-[var(--primary-light)] text-[var(--primary)]' : 'bg-[#FFEAF0] text-[#E05573]'}`}>
                    {row.status}
                  </span>
                </td>
              </tr>
            ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function PlatformSnapshot({
  stats,
  teleOverview,
}: {
  stats: AdminPlatformStats;
  teleOverview: AdminTeleconsultationOverview;
}) {
  return (
    <section className="preclinic-card flex h-full min-w-0 flex-col justify-center p-6">
      <h3 className="text-[20px] font-semibold text-[var(--text-primary)] xl:text-[22px]">Plateforme</h3>
      <div className="mt-6 grid grid-cols-2 gap-4 text-sm">
        <div>
          <p className="text-[var(--text-secondary)]">Patients</p>
          <p className="text-2xl font-bold text-[var(--text-primary)]">{stats.total_patients}</p>
        </div>
        <div>
          <p className="text-[var(--text-secondary)]">Consultations</p>
          <p className="text-2xl font-bold text-[var(--text-primary)]">{stats.total_consultations}</p>
        </div>
        <div>
          <p className="text-[var(--text-secondary)]">Téléconsultations</p>
          <p className="text-2xl font-bold text-[var(--text-primary)]">{teleOverview.teleconsultations_total}</p>
        </div>
        <div>
          <p className="text-[var(--text-secondary)]">Durée moyenne</p>
          <p className="text-2xl font-bold text-[var(--text-primary)]">{Math.round(teleOverview.avg_duration_minutes)} min</p>
        </div>
      </div>
    </section>
  );
}

function ScheduleWidget({ teleOverview }: { teleOverview: AdminTeleconsultationOverview }) {
  const monthStart = startOfMonth(new Date());
  const monthEnd = endOfMonth(monthStart);
  const startDate = startOfWeek(monthStart);
  const endDate = endOfWeek(monthEnd);
  const days = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];
  const cells: Date[] = [];
  let day = startDate;
  while (day <= endDate) {
    cells.push(day);
    day = addDays(day, 1);
  }

  return (
    <section className="preclinic-card flex h-full min-w-0 flex-col p-5">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-[20px] font-semibold text-[var(--text-primary)] xl:text-[22px]">Planning teleconsultation</h3>
        <span className="rounded-lg border border-[var(--border)] px-3 py-1.5 text-xs text-[var(--text-secondary)]">
          {format(new Date(), 'MMMM yyyy', { locale: fr })}
        </span>
      </div>
      <div className="grid grid-cols-7 gap-2 text-center text-[11px] text-[var(--text-muted)]">
        {days.map((d) => (
          <span key={d}>{d}</span>
        ))}
      </div>
      <div className="mt-3 grid grid-cols-7 gap-2 text-center">
        {cells.map((date) => {
          const active = isToday(date);
          const inMonth = isSameMonth(date, monthStart);
          return (
            <div key={date.toISOString()} className="flex h-9 items-center justify-center">
              <span
                className={`inline-flex h-8 w-8 items-center justify-center rounded-full text-xs ${active ? 'bg-[var(--primary)] text-white' : inMonth ? 'text-[var(--text-primary)]' : 'text-[var(--text-muted)]'}`}
              >
                {format(date, 'd')}
              </span>
            </div>
          );
        })}
      </div>
      <div className="mt-4 space-y-2 border-t border-[var(--border)] pt-4">
        {teleOverview.upcoming.slice(0, 3).map((item) => (
          <div key={item.id} className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2">
            <p className="text-xs font-semibold text-[var(--text-primary)]">
              {item.patient_name} • {format(new Date(item.date), 'dd/MM HH:mm')}
            </p>
            <p className="text-[11px] text-[var(--text-secondary)]">{item.doctor_name} • {item.status}</p>
          </div>
        ))}
        {!teleOverview.upcoming.length && (
          <p className="text-xs text-[var(--text-secondary)]">Aucune teleconsultation planifiee.</p>
        )}
      </div>
    </section>
  );
}
