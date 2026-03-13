import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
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
  TrendingUp,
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
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ConsultationDetailModal } from './components/ConsultationDetailModal';
import { mockPastConsultations } from '@/mocks/consultations.mock';
import { Consultation } from '@/types';
import { cn } from '@/lib/utils';

const ROWS_PER_PAGE = 8;

const typeConfig: Record<string, { icon: typeof Video; label: string; color: string; bg: string }> = {
  general: { icon: Video, label: 'Vidéo', color: 'text-blue-700', bg: 'bg-blue-50' },
  followup: { icon: RefreshCw, label: 'Suivi', color: 'text-emerald-700', bg: 'bg-emerald-50' },
  urgent: { icon: AlertCircle, label: 'Urgence', color: 'text-red-700', bg: 'bg-red-50' },
  specialist: { icon: Stethoscope, label: 'Spécialiste', color: 'text-purple-700', bg: 'bg-purple-50' },
};

const statusConfig: Record<string, { label: string; color: string; bg: string; icon: typeof CheckCircle2 }> = {
  completed: { label: 'Complétée', color: 'text-emerald-700', bg: 'bg-emerald-50', icon: CheckCircle2 },
  cancelled: { label: 'Annulée', color: 'text-red-700', bg: 'bg-red-50', icon: XCircle },
  scheduled: { label: 'Planifiée', color: 'text-gray-600', bg: 'bg-gray-50', icon: Calendar },
  confirmed: { label: 'Confirmée', color: 'text-blue-700', bg: 'bg-blue-50', icon: CheckCircle2 },
  in_progress: { label: 'En cours', color: 'text-amber-700', bg: 'bg-amber-50', icon: Clock },
};

export function ConsultationHistoryPage() {
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [patientSearch, setPatientSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [page, setPage] = useState(1);
  const [selectedConsultation, setSelectedConsultation] = useState<Consultation | null>(null);
  const [detailModalOpen, setDetailModalOpen] = useState(false);

  const filteredConsultations = useMemo(() => {
    let result = [...mockPastConsultations];

    if (dateFrom) result = result.filter((c) => c.date >= dateFrom);
    if (dateTo) result = result.filter((c) => c.date <= dateTo);
    if (patientSearch.trim()) {
      const q = patientSearch.toLowerCase();
      result = result.filter((c) => c.patientName.toLowerCase().includes(q));
    }
    if (typeFilter !== 'all') result = result.filter((c) => c.type === typeFilter);
    if (statusFilter !== 'all') result = result.filter((c) => c.status === statusFilter);

    return result;
  }, [dateFrom, dateTo, patientSearch, typeFilter, statusFilter]);

  const totalPages = Math.ceil(filteredConsultations.length / ROWS_PER_PAGE);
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

  const handleViewDetails = (consultation: Consultation) => {
    setSelectedConsultation(consultation);
    setDetailModalOpen(true);
  };

  const handleReset = () => {
    setDateFrom('');
    setDateTo('');
    setPatientSearch('');
    setTypeFilter('all');
    setStatusFilter('all');
    setPage(1);
  };

  return (
    <div className="space-y-6">
      {/* ── Header ── */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900">
            Historique des Consultations
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Consultez et analysez l'ensemble de vos consultations passées
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          className="gap-2 text-xs"
          onClick={() => alert('Export en cours...')}
        >
          <Download className="h-3.5 w-3.5" />
          Exporter CSV
        </Button>
      </div>

      {/* ── Stats ── */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        {[
          { label: 'Total', value: stats.total, icon: BarChart3, color: 'text-[#0c3c7c]', bg: 'bg-[#0c3c7c]/5' },
          { label: 'Complétées', value: stats.completed, icon: CheckCircle2, color: 'text-emerald-600', bg: 'bg-emerald-50' },
          { label: 'Annulées', value: stats.cancelled, icon: XCircle, color: 'text-red-600', bg: 'bg-red-50' },
          { label: 'Durée moy.', value: `${stats.avgDuration} min`, icon: Clock, color: 'text-amber-600', bg: 'bg-amber-50' },
          { label: 'Complétion', value: `${stats.completionRate}%`, icon: TrendingUp, color: 'text-blue-600', bg: 'bg-blue-50' },
        ].map((stat) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center gap-3 rounded-xl border border-gray-100 bg-white p-4 shadow-sm"
          >
            <div className={cn('flex h-10 w-10 items-center justify-center rounded-xl', stat.bg)}>
              <stat.icon className={cn('h-5 w-5', stat.color)} />
            </div>
            <div>
              <p className="text-xl font-bold text-gray-900">{stat.value}</p>
              <p className="text-[11px] text-gray-500">{stat.label}</p>
            </div>
          </motion.div>
        ))}
      </div>

      {/* ── Filters ── */}
      <div className="flex flex-col gap-3 rounded-xl border border-gray-100 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:flex-wrap">
        <div className="relative flex-1 sm:max-w-[220px]">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <Input
            placeholder="Rechercher patient..."
            value={patientSearch}
            onChange={(e) => { setPatientSearch(e.target.value); setPage(1); }}
            className="h-9 rounded-lg border-gray-200 pl-9 text-sm focus:border-[#0c3c7c] focus:ring-1 focus:ring-[#0c3c7c]/20"
          />
        </div>

        <div className="flex items-center gap-2">
          <Calendar className="h-4 w-4 text-gray-400" />
          <Input
            type="date"
            value={dateFrom}
            onChange={(e) => { setDateFrom(e.target.value); setPage(1); }}
            className="h-9 w-36 rounded-lg border-gray-200 text-xs"
          />
          <span className="text-xs text-gray-400">au</span>
          <Input
            type="date"
            value={dateTo}
            onChange={(e) => { setDateTo(e.target.value); setPage(1); }}
            className="h-9 w-36 rounded-lg border-gray-200 text-xs"
          />
        </div>

        <Select value={typeFilter} onValueChange={(v) => { setTypeFilter(v); setPage(1); }}>
          <SelectTrigger className="h-9 w-36 rounded-lg border-gray-200 text-xs">
            <Filter className="mr-1.5 h-3.5 w-3.5 text-gray-400" />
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
          <SelectTrigger className="h-9 w-36 rounded-lg border-gray-200 text-xs">
            <SelectValue placeholder="Statut" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tous statuts</SelectItem>
            <SelectItem value="completed">Complétées</SelectItem>
            <SelectItem value="cancelled">Annulées</SelectItem>
          </SelectContent>
        </Select>

        {(dateFrom || dateTo || patientSearch || typeFilter !== 'all' || statusFilter !== 'all') && (
          <Button variant="ghost" size="sm" className="h-9 text-xs text-gray-500" onClick={handleReset}>
            Réinitialiser
          </Button>
        )}
      </div>

      {/* ── Table ── */}
      <div className="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50/50">
                <th className="px-5 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                  Patient
                </th>
                <th className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                  Date & Heure
                </th>
                <th className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                  Type
                </th>
                <th className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                  Durée
                </th>
                <th className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                  Statut
                </th>
                <th className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                  Résumé IA
                </th>
                <th className="px-4 py-3 text-right text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              <AnimatePresence mode="popLayout">
                {paginatedConsultations.map((c, i) => {
                  const typeCfg = typeConfig[c.type] ?? typeConfig.general;
                  const statCfg = statusConfig[c.status] ?? statusConfig.completed;
                  const TypeIcon = typeCfg.icon;
                  const StatusIcon = statCfg.icon;

                  return (
                    <motion.tr
                      key={c.id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.15, delay: i * 0.03 }}
                      className="group border-b border-gray-50 transition-colors hover:bg-gray-50/50"
                    >
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <Avatar className="h-9 w-9">
                            <AvatarImage src={c.patientAvatar} alt={c.patientName} />
                            <AvatarFallback className="bg-[#0c3c7c]/5 text-[10px] font-bold text-[#0c3c7c]">
                              {c.patientName.split(' ').map((n) => n[0]).join('')}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="text-[13px] font-semibold text-gray-900">{c.patientName}</p>
                            <p className="text-[10px] text-gray-400">ID: {c.patientId}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="text-[13px] font-medium text-gray-800">{c.date}</p>
                        <p className="text-[11px] text-gray-400">{c.time}</p>
                      </td>
                      <td className="px-4 py-3.5">
                        <span className={cn('inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold', typeCfg.bg, typeCfg.color)}>
                          <TypeIcon className="h-3 w-3" />
                          {typeCfg.label}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="text-[13px] font-medium text-gray-700">{c.duration} min</span>
                      </td>
                      <td className="px-4 py-3.5">
                        <span className={cn('inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold', statCfg.bg, statCfg.color)}>
                          <StatusIcon className="h-3 w-3" />
                          {statCfg.label}
                        </span>
                      </td>
                      <td className="max-w-[200px] px-4 py-3.5">
                        {c.aiSummary ? (
                          <p className="truncate text-[11px] text-gray-500">{c.aiSummary}</p>
                        ) : (
                          <span className="text-[11px] text-gray-300">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <div className="flex items-center justify-end gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                          <button
                            onClick={() => handleViewDetails(c)}
                            className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-400 transition-colors hover:bg-[#0c3c7c]/5 hover:text-[#0c3c7c]"
                            title="Voir détails"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          <button
                            className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-400 transition-colors hover:bg-[#0c3c7c]/5 hover:text-[#0c3c7c]"
                            title="Télécharger"
                          >
                            <Download className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </motion.tr>
                  );
                })}
              </AnimatePresence>
            </tbody>
          </table>
        </div>

        {/* ── Pagination ── */}
        <div className="flex items-center justify-between border-t border-gray-100 bg-gray-50/30 px-5 py-3">
          <p className="text-xs text-gray-500">
            Affichage {((page - 1) * ROWS_PER_PAGE) + 1}-{Math.min(page * ROWS_PER_PAGE, filteredConsultations.length)} sur {filteredConsultations.length}
          </p>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-600 disabled:opacity-30"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
              <button
                key={p}
                onClick={() => setPage(p)}
                className={cn(
                  'flex h-8 w-8 items-center justify-center rounded-lg text-xs font-medium transition-colors',
                  p === page
                    ? 'bg-[#0c3c7c] text-white shadow-sm'
                    : 'text-gray-500 hover:bg-gray-100'
                )}
              >
                {p}
              </button>
            ))}
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-600 disabled:opacity-30"
            >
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
