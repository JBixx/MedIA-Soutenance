import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { format } from 'date-fns';
import {
  Search,
  Calendar,
  Clock,
  CheckCircle2,
  XCircle,
  Video,
  RefreshCw,
  AlertCircle,
  Stethoscope,
  ChevronLeft,
  ChevronRight,
  Eye,
  Download,
  Filter,
  BarChart3,
} from 'lucide-react';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { KPICard } from '@/components/ui/KPICard';
import { ConsultationDetailModal } from './components/ConsultationDetailModal';
import { fetchAppointments, fetchConsultations } from '@/services/api/consultations';
import { Consultation } from '@/types';
import { cn } from '@/lib/utils';

const ROWS_PER_PAGE = 8;

const typeConfig: Record<string, { icon: typeof Video; label: string; color: string; bg: string }> = {
  general: { icon: Video, label: 'Vidéo', color: 'text-[var(--primary)]', bg: 'bg-[var(--primary-light)]' },
  followup: { icon: RefreshCw, label: 'Suivi', color: 'text-[#7D6BFF]', bg: 'bg-[#F0EBFF]' },
  urgent: { icon: AlertCircle, label: 'Urgence', color: 'text-[#E05573]', bg: 'bg-[#FFEAF0]' },
  specialist: { icon: Stethoscope, label: 'Spécialiste', color: 'text-[#D5A620]', bg: 'bg-[#FFF6DC]' },
};

const statusConfig: Record<string, { label: string; color: string; bg: string; icon: typeof CheckCircle2 }> = {
  completed: { label: 'Complétée', color: 'text-[var(--primary)]', bg: 'bg-[var(--primary-light)]', icon: CheckCircle2 },
  cancelled: { label: 'Annulée', color: 'text-[#E05573]', bg: 'bg-[#FFEAF0]', icon: XCircle },
  scheduled: { label: 'Planifiée', color: 'text-[var(--text-secondary)]', bg: 'bg-[var(--surface-muted)]', icon: Calendar },
  confirmed: { label: 'Confirmée', color: 'text-[var(--primary)]', bg: 'bg-[var(--primary-light)]', icon: CheckCircle2 },
  in_progress: { label: 'En cours', color: 'text-[#D5A620]', bg: 'bg-[#FFF6DC]', icon: Clock },
};

function mapType(type: string): Consultation['type'] {
  if (type === 'followup') return 'followup';
  if (type === 'emergency' || type === 'urgent') return 'urgent';
  if (type === 'specialist') return 'specialist';
  return 'general';
}

export function ConsultationHistoryPage() {
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [patientSearch, setPatientSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [page, setPage] = useState(1);
  const [rows, setRows] = useState<Consultation[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedConsultation, setSelectedConsultation] = useState<Consultation | null>(null);
  const [detailModalOpen, setDetailModalOpen] = useState(false);

  useEffect(() => {
    let active = true;
    void (async () => {
      setLoading(true);
      try {
        const [consults, appointments] = await Promise.all([
          fetchConsultations({ per_page: 100, date_from: dateFrom || undefined, date_to: dateTo || undefined }),
          fetchAppointments(dateFrom || undefined, dateTo || undefined),
        ]);
        const mappedConsults: Consultation[] = consults.consultations.map((c) => ({
          id: c.id,
          patientId: c.patient_id,
          patientName: 'Patient',
          patientAvatar: '',
          doctorId: c.doctor_id,
          date: format(new Date(c.date), 'yyyy-MM-dd'),
          time: format(new Date(c.date), 'HH:mm'),
          duration: c.duration || 30,
          type: mapType(c.type),
          status: (c.status as Consultation['status']) || 'completed',
          notes: c.notes || '',
          prescriptions: [],
          aiSummary: c.ai_summary ?? null,
        }));
        const mappedApts: Consultation[] = appointments.map((a) => ({
          id: a.id,
          patientId: a.patient_id || a.id,
          patientName: a.patient_name || 'Patient',
          patientAvatar: '',
          doctorId: a.doctor_id,
          date: format(new Date(a.date), 'yyyy-MM-dd'),
          time: a.start_time,
          duration: 30,
          type: mapType(a.type),
          status: (a.status as Consultation['status']) || 'scheduled',
          notes: a.notes || '',
          prescriptions: [],
          aiSummary: null,
        }));
        const merged = [...mappedConsults];
        mappedApts.forEach((apt) => {
          if (!merged.some((row) => row.id === apt.id)) merged.push(apt);
        });
        if (active) setRows(merged);
      } catch {
        if (active) setRows([]);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [dateFrom, dateTo]);

  const filteredConsultations = useMemo(() => {
    let result = [...rows];
    if (patientSearch.trim()) {
      const q = patientSearch.toLowerCase();
      result = result.filter((c) => c.patientName.toLowerCase().includes(q));
    }
    if (typeFilter !== 'all') result = result.filter((c) => c.type === typeFilter);
    if (statusFilter !== 'all') result = result.filter((c) => c.status === statusFilter);
    return result;
  }, [rows, patientSearch, typeFilter, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredConsultations.length / ROWS_PER_PAGE));
  const paginatedConsultations = useMemo(() => {
    const start = (page - 1) * ROWS_PER_PAGE;
    return filteredConsultations.slice(start, start + ROWS_PER_PAGE);
  }, [filteredConsultations, page]);

  const stats = useMemo(() => {
    const total = filteredConsultations.length;
    const completed = filteredConsultations.filter((c) => c.status === 'completed').length;
    const cancelled = filteredConsultations.filter((c) => c.status === 'cancelled').length;
    const avgDuration = total > 0
      ? Math.round(filteredConsultations.reduce((acc, c) => acc + c.duration, 0) / total)
      : 0;
    const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;
    return { total, completed, cancelled, avgDuration, completionRate };
  }, [filteredConsultations]);

  return (
    <div className="space-y-4 2xl:space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[22px] font-semibold tracking-tight text-[var(--text-primary)]">
            Historique des consultations
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Consultez et analysez l'ensemble de vos consultations passées
          </p>
        </div>
        <Button variant="outline" size="sm" className="gap-2 text-xs">
          <Download className="h-3.5 w-3.5" />
          Exporter CSV
        </Button>
      </div>

      <div className="dashboard-kpi-grid">
        <KPICard title="Total" value={stats.total} trendLabel={`${stats.total}`} icon={BarChart3} tone="teal" />
        <KPICard title="Complétées" value={stats.completed} trendLabel={`${stats.completionRate}%`} icon={CheckCircle2} tone="violet" />
        <KPICard title="Annulées" value={stats.cancelled} trendLabel={`${stats.cancelled}`} icon={XCircle} tone="pink" trendPositive={stats.cancelled === 0} />
        <KPICard title="Durée moy." value={stats.avgDuration} unit="min" trendLabel={`${stats.avgDuration}`} icon={Clock} tone="yellow" />
      </div>

      <div className="flex flex-col gap-3 preclinic-card p-4 sm:flex-row sm:items-center sm:flex-wrap">
        <div className="relative flex-1 sm:max-w-[220px]">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]" />
          <Input
            placeholder="Rechercher patient..."
            value={patientSearch}
            onChange={(e) => { setPatientSearch(e.target.value); setPage(1); }}
            className="h-9 rounded-lg border-[var(--border)] pl-9 text-sm"
          />
        </div>
        <div className="flex items-center gap-2">
          <Calendar className="h-4 w-4 text-[var(--text-secondary)]" />
          <Input type="date" value={dateFrom} onChange={(e) => { setDateFrom(e.target.value); setPage(1); }} className="h-9 w-36 rounded-lg text-xs" />
          <span className="text-xs text-[var(--text-secondary)]">au</span>
          <Input type="date" value={dateTo} onChange={(e) => { setDateTo(e.target.value); setPage(1); }} className="h-9 w-36 rounded-lg text-xs" />
        </div>
        <Select value={typeFilter} onValueChange={(v) => { setTypeFilter(v); setPage(1); }}>
          <SelectTrigger className="h-9 w-36 rounded-lg text-xs">
            <Filter className="mr-1.5 h-3.5 w-3.5" />
            <SelectValue placeholder="Type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tous types</SelectItem>
            <SelectItem value="general">Vidéo</SelectItem>
            <SelectItem value="urgent">Urgence</SelectItem>
            <SelectItem value="followup">Suivi</SelectItem>
            <SelectItem value="specialist">Spécialiste</SelectItem>
          </SelectContent>
        </Select>
        <Select value={statusFilter} onValueChange={(v) => { setStatusFilter(v); setPage(1); }}>
          <SelectTrigger className="h-9 w-36 rounded-lg text-xs">
            <SelectValue placeholder="Statut" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tous statuts</SelectItem>
            <SelectItem value="completed">Complétées</SelectItem>
            <SelectItem value="cancelled">Annulées</SelectItem>
            <SelectItem value="confirmed">Confirmées</SelectItem>
            <SelectItem value="scheduled">Planifiées</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="preclinic-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-[var(--border)] bg-[var(--surface-muted)]">
                {['Patient', 'Date & Heure', 'Type', 'Durée', 'Statut', 'Résumé IA', ''].map((label) => (
                  <th key={label} className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr>
                  <td colSpan={7} className="px-5 py-8 text-sm text-[var(--text-secondary)]">Chargement...</td>
                </tr>
              )}
              {!loading && paginatedConsultations.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-5 py-8 text-sm text-[var(--text-secondary)]">Aucune consultation.</td>
                </tr>
              )}
              {paginatedConsultations.map((c) => {
                const typeCfg = typeConfig[c.type] ?? typeConfig.general;
                const statCfg = statusConfig[c.status] ?? statusConfig.completed;
                const TypeIcon = typeCfg.icon;
                const StatusIcon = statCfg.icon;
                return (
                  <motion.tr key={c.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="border-b border-[var(--border)] hover:bg-[var(--row-hover)]">
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-3">
                        <Avatar className="h-9 w-9">
                          <AvatarFallback className="bg-[var(--primary-light)] text-[10px] font-bold text-[var(--primary)]">
                            {c.patientName.split(' ').map((n) => n[0]).join('')}
                          </AvatarFallback>
                        </Avatar>
                        <p className="text-[13px] font-semibold text-[var(--text-primary)]">{c.patientName}</p>
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="text-[13px] font-medium text-[var(--text-primary)]">{c.date}</p>
                      <p className="text-[11px] text-[var(--text-secondary)]">{c.time}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className={cn('inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold', typeCfg.bg, typeCfg.color)}>
                        <TypeIcon className="h-3 w-3" />
                        {typeCfg.label}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-[13px] text-[var(--text-primary)]">{c.duration} min</td>
                    <td className="px-4 py-3.5">
                      <span className={cn('inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold', statCfg.bg, statCfg.color)}>
                        <StatusIcon className="h-3 w-3" />
                        {statCfg.label}
                      </span>
                    </td>
                    <td className="max-w-[200px] px-4 py-3.5 text-[11px] text-[var(--text-secondary)]">
                      {c.aiSummary || '—'}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <button
                        onClick={() => { setSelectedConsultation(c); setDetailModalOpen(true); }}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--primary-light)] hover:text-[var(--primary)]"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                    </td>
                  </motion.tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-between border-t border-[var(--border)] px-5 py-3">
          <p className="text-xs text-[var(--text-secondary)]">
            {filteredConsultations.length} résultat(s)
          </p>
          <div className="flex items-center gap-1">
            <button onClick={() => setPage((p) => Math.max(1, p - 1))} className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-secondary)]">
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="text-xs text-[var(--text-secondary)]">{page}/{totalPages}</span>
            <button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-secondary)]">
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      <ConsultationDetailModal
        consultation={selectedConsultation}
        open={detailModalOpen}
        onOpenChange={setDetailModalOpen}
      />
    </div>
  );
}
