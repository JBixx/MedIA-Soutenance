import { useEffect, useMemo, useState, type ComponentType } from 'react';
import { addDays, endOfMonth, endOfWeek, format, isSameMonth, isToday, startOfMonth, startOfWeek } from 'date-fns';
import { fr } from 'date-fns/locale';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { CalendarDays, CheckSquare, ChevronDown, HeartPulse, Stethoscope, Users, Waves } from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import {
  fetchAdminStats,
  fetchDoctorsForReview,
  fetchAdminTeleconsultationOverview,
  type AdminDoctorCandidate,
  type AdminPlatformStats,
  type AdminTeleconsultationOverview,
} from '@/services/api/admin';

export function AdminDashboardPage() {
  const [stats, setStats] = useState<AdminPlatformStats>({
    total_doctors: 110,
    pending_doctors: 38,
    validated_doctors: 120,
    rejected_doctors: 7,
    total_patients: 368,
    total_consultations: 730,
    new_doctors_this_month: 34,
  });
  const [doctors, setDoctors] = useState<AdminDoctorCandidate[]>([]);
  const [teleOverview, setTeleOverview] = useState<AdminTeleconsultationOverview>({
    total_consultations: 730,
    teleconsultations_total: 264,
    teleconsultations_today: 14,
    in_progress_count: 3,
    completed_count: 198,
    cancelled_count: 12,
    avg_duration_minutes: 28.0,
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
      { label: 'Jan', value: 22 }, { label: 'Fev', value: 36 }, { label: 'Mar', value: 37 },
      { label: 'Avr', value: 28 }, { label: 'Mai', value: 45 }, { label: 'Jun', value: 42 },
      { label: 'Jul', value: 58 }, { label: 'Aou', value: 62 }, { label: 'Sep', value: 44 },
      { label: 'Oct', value: 46 }, { label: 'Nov', value: 47 }, { label: 'Dec', value: Math.min(stats.new_doctors_this_month + 40, 95) },
    ],
    [stats]
  );

  const tableRows = useMemo(() => {
    if (!doctors.length) {
      return [
        { id: '1', name: 'Dr. Jenny Smith', diagnosis: 'Dermatologie', date: '12.05.2022', status: 'Replanifie', statusTone: 'success' as const },
        { id: '2', name: 'Dr. Daniel Bruk', diagnosis: 'Cardiologie', date: '10.05.2022', status: 'Annule', statusTone: 'danger' as const },
      ];
    }
    return doctors.slice(0, 6).map((doctor, index) => ({
      id: doctor.id,
      name: `Dr. ${doctor.first_name} ${doctor.last_name}`,
      diagnosis: doctor.specialty || ['Dermatologie', 'Cardiologie', 'Orthopedie', 'Neurologie'][index % 4],
      date: format(addDays(new Date(), -index * 2), 'dd.MM.yyyy'),
      status: doctor.status === 'validated' ? 'Replanifie' : 'Annule',
      statusTone: doctor.status === 'validated' ? ('success' as const) : ('danger' as const),
    }));
  }, [doctors]);

  return (
    <div className="space-y-4 2xl:space-y-5">
      <div className="text-sm text-[var(--text-secondary)]">
        <span className="font-semibold text-[var(--text-primary)]">Tableau de bord</span> <span>›</span> Vue administrateur
      </div>

      {hasApiError && (
        <div className="rounded-xl border border-[#FFE3EA] bg-[#FFF5F8] px-4 py-2 text-xs text-[#C64F71]">
          Donnees en direct indisponibles. Affichage d&apos;une version de secours visuelle.
        </div>
      )}

      <section className="relative overflow-hidden rounded-2xl bg-[linear-gradient(135deg,#2B8C7E_0%,#1E9E8E_100%)] px-6 py-7 lg:px-7 xl:px-8">
        <div className="absolute inset-0 opacity-10 [background-image:radial-gradient(circle_at_1px_1px,white_1px,transparent_0)] [background-size:16px_16px]" />
        <div className="relative z-10 max-w-[65%] text-white xl:max-w-[62%]">
          <h1 className="text-[27px] font-semibold leading-tight lg:text-[30px] xl:text-[36px]">
            Bonjour, {user?.firstName || 'Daniel'} {user?.lastName || 'Bruk'}
          </h1>
          <p className="mt-2 text-sm text-white/85 xl:text-[15px]">
            Bonne journee de travail. Voici votre vue consolidee des activites administratives.
          </p>
          <button
            type="button"
            className="mt-5 rounded-[8px] border-2 border-white px-4 py-2 text-sm font-semibold text-white transition hover:bg-white hover:text-[#2B8C7E]"
          >
            Creer un rendez-vous
          </button>
        </div>
        <img
          src="/images/medecin11.png"
          alt="Medecin 11"
          className="absolute bottom-0 right-3 hidden h-[150px] w-[150px] object-contain md:block lg:h-[170px] lg:w-[170px] xl:right-6 xl:h-[190px] xl:w-[190px]"
        />
      </section>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4 xl:gap-4">
        <KpiClone title="Rythme moyen" value={stats.total_doctors} unit="bpm" trend="12%" icon={HeartPulse} tone="teal" />
        <KpiClone title="Dossiers en attente" value={stats.pending_doctors} unit="cas" trend="-20%" icon={Stethoscope} tone="green" />
        <KpiClone title="Comptes valides" value={stats.validated_doctors} unit="profils" trend="-40%" icon={Users} tone="yellow" />
        <KpiClone
          title="Teleconsultations"
          value={teleOverview.teleconsultations_today}
          unit="aujourd'hui"
          trend={`${teleOverview.in_progress_count} en cours`}
          icon={Waves}
          tone="pink"
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.55fr)_minmax(320px,1fr)]">
        <StatsClone data={areaData} />
        <BmiWidget />
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.55fr)_minmax(320px,1fr)]">
        <MedicalHistoryClone rows={tableRows} />
        <ScheduleWidget teleOverview={teleOverview} />
      </div>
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
    teal: { iconBg: 'bg-[#E8F5F3]', iconText: 'text-[#2B8C7E]', bar: 'bg-[#2B8C7E]', chart: [4, 6, 5, 8, 7] },
    green: { iconBg: 'bg-[#EAF8F0]', iconText: 'text-[#4CAF82]', bar: 'bg-[#4CAF82]', chart: [5, 4, 6, 5, 7] },
    yellow: { iconBg: 'bg-[#FFF6DC]', iconText: 'text-[#E1B53F]', bar: 'bg-[#F9C846]', chart: [2, 3, 4, 3, 5] },
    pink: { iconBg: 'bg-[#FFEAF0]', iconText: 'text-[#FF6B8A]', bar: 'bg-[#FF6B8A]', chart: [3, 3, 4, 5, 6] },
  }[tone];

  return (
    <article className="preclinic-card p-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className={`inline-flex h-7 w-7 items-center justify-center rounded-full ${toneMap.iconBg}`}>
            <Icon className={`h-4 w-4 ${toneMap.iconText}`} />
          </span>
          <span className="text-sm font-semibold text-[var(--text-primary)]">{title}</span>
        </div>
        <span className="rounded-full bg-[#FFEAF0] px-2 py-0.5 text-[10px] font-semibold text-[#E05573]">{trend}</span>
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
  return (
    <section className="preclinic-card p-5">
      <div className="mb-4 flex items-center justify-between gap-2">
        <div>
          <h3 className="text-[20px] font-semibold text-[var(--text-primary)] xl:text-[22px]">Statistiques de votre activite</h3>
          <p className="text-sm text-[var(--text-secondary)]">
            <span className="font-semibold text-[var(--text-primary)]">72 bpm</span> en moyenne
          </p>
        </div>
        <div className="flex items-center gap-2 rounded-lg border border-[var(--border)] px-3 py-1.5 text-xs text-[var(--text-secondary)]">
          2026 <ChevronDown className="h-3.5 w-3.5" />
        </div>
      </div>
      <div className="h-[250px]">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data}>
            <defs>
              <linearGradient id="healthGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#2B8C7E" stopOpacity={0.35} />
                <stop offset="100%" stopColor="#2B8C7E" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke="#EEF0F4" />
            <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: '#B0BAC9', fontSize: 12 }} />
            <YAxis domain={[0, 100]} axisLine={false} tickLine={false} tick={{ fill: '#B0BAC9', fontSize: 12 }} />
            <Tooltip />
            <Area type="monotone" dataKey="value" stroke="#2B8C7E" strokeWidth={3} fill="url(#healthGrad)" />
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
    <section className="preclinic-card overflow-hidden">
      <header className="flex items-center justify-between border-b border-[var(--border)] px-5 py-4">
        <h3 className="text-[20px] font-semibold text-[var(--text-primary)] xl:text-[22px]">Historique medical</h3>
        <button type="button" className="text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--primary)]">Voir tout</button>
      </header>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px]">
          <thead>
            <tr className="text-left text-[11px] uppercase tracking-[0.08em] text-[var(--text-muted)]">
              <th className="px-5 py-3">Nom du medecin</th>
              <th className="px-5 py-3">Diagnostic</th>
              <th className="px-5 py-3">Date</th>
              <th className="px-5 py-3">Statut</th>
              <th className="px-5 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id} className="border-t border-[var(--border)] hover:bg-[#FAFBFC]">
                <td className="px-5 py-4">
                  <div className="flex items-center gap-2">
                    <input type="checkbox" className="h-4 w-4 rounded border-[var(--border)]" />
                    <span className="font-semibold text-[var(--text-primary)]">{row.name}</span>
                  </div>
                </td>
                <td className="px-5 py-4 text-sm text-[var(--text-secondary)]">{row.diagnosis}</td>
                <td className="px-5 py-4 text-sm text-[var(--text-secondary)]">{row.date}</td>
                <td className="px-5 py-4">
                  <span className={`rounded-full px-2 py-1 text-xs font-semibold ${row.statusTone === 'success' ? 'bg-[#E8F5F3] text-[#2B8C7E]' : 'bg-[#FFEAF0] text-[#E05573]'}`}>
                    {row.status}
                  </span>
                </td>
                <td className="px-5 py-4">
                  <div className="flex justify-end gap-2 text-[var(--text-secondary)]">
                    <CheckSquare className="h-4 w-4" />
                    <CalendarDays className="h-4 w-4" />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function BmiWidget() {
  return (
    <section className="preclinic-card p-6">
      <h3 className="text-[20px] font-semibold text-[var(--text-primary)] xl:text-[22px]">Indice de masse corporelle</h3>
      <div className="mt-6 grid grid-cols-4 text-center text-xs text-[var(--text-secondary)]">
        <span>76</span>
        <span>68 kg</span>
        <span>70</span>
        <span>168 cm</span>
      </div>
      <div className="relative mt-7 h-3 rounded-full bg-[#f2f4f8]">
        <div className="absolute left-[8%] top-0 h-3 w-[25%] rounded-full bg-[#ff6b8a]/40" />
        <div className="absolute left-[33%] top-0 h-3 w-[34%] rounded-full bg-[#2b8c7e]" />
        <div className="absolute left-[67%] top-0 h-3 w-[25%] rounded-full bg-[#f9c846]/60" />
      </div>
      <div className="mt-3 flex justify-between text-[11px] text-[var(--text-muted)]">
        <span>Sous-poids</span>
        <span>Normal (45.5)</span>
        <span>Surpoids</span>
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
    <section className="preclinic-card p-5">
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
          <div key={item.id} className="rounded-xl border border-[var(--border)] bg-[#FBFCFD] px-3 py-2">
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
