import { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  LayoutGrid,
  List,
  ChevronDown,
  Filter,
  ArrowUpDown,
  Users,
  AlertTriangle,
  UserCheck,
  Archive,
  Phone,
  Mail,
  Calendar,
  Activity,
  Heart,
  Eye,
  Video,
  MoreHorizontal,
  FileText,
  Droplets,
} from 'lucide-react';
import { ROUTES } from '@/constants/routes';
import { fetchDoctorPatients } from '@/services/api/patients';
import { KPICard } from '@/components/ui/KPICard';
import { useDebounce } from '@/hooks/useDebounce';
import { Patient } from '@/types';
import { PatientTable } from './components/PatientTable';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { EmptyState } from '@/components/common/EmptyState';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn, getInitials } from '@/lib/utils';
import { formatRelative, formatDateTime } from '@/utils/formatters';

type ViewMode = 'grid' | 'table';
type StatusFilter = 'all' | 'active' | 'urgent' | 'inactive';
type SortOption = 'recent' | 'name' | 'lastVisit';

const statusConfig = {
  active: {
    label: 'Actif',
    dot: 'bg-emerald-500',
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  urgent: {
    label: 'Urgent',
    dot: 'bg-red-500 animate-pulse',
    badge: 'bg-red-50 text-red-700 border-red-200',
  },
  inactive: {
    label: 'Inactif',
    dot: 'bg-gray-400',
    badge: 'bg-gray-50 text-gray-600 border-gray-200',
  },
} as const;

export function PatientsListPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [sortOption, setSortOption] = useState<SortOption>('recent');
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(true);

  const debouncedSearch = useDebounce(search, 300);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const data = await fetchDoctorPatients();
        if (active) setPatients(data);
      } catch {
        if (active) setPatients([]);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const filteredAndSortedPatients = useMemo(() => {
    let result = [...patients];

    if (debouncedSearch.trim()) {
      const q = debouncedSearch.toLowerCase();
      result = result.filter(
        (p) =>
          p.firstName.toLowerCase().includes(q) ||
          p.lastName.toLowerCase().includes(q) ||
          `${p.firstName} ${p.lastName}`.toLowerCase().includes(q)
      );
    }

    if (statusFilter !== 'all') {
      result = result.filter((p) => p.status === statusFilter);
    }

    result.sort((a, b) => {
      switch (sortOption) {
        case 'name':
          return `${a.lastName} ${a.firstName}`.localeCompare(
            `${b.lastName} ${b.firstName}`
          );
        case 'lastVisit':
        case 'recent':
        default:
          return new Date(b.lastVisit).getTime() - new Date(a.lastVisit).getTime();
      }
    });

    return result;
  }, [patients, debouncedSearch, statusFilter, sortOption]);

  const handleViewDetail = (patient: Patient) => {
    navigate(ROUTES.PATIENT_DETAIL.replace(':id', patient.id));
  };

  const handleConsult = (patient: Patient) => {
    handleViewDetail(patient);
  };

  const stats = useMemo(() => ({
    total: patients.length,
    active: patients.filter((p) => p.status === 'active').length,
    urgent: patients.filter((p) => p.status === 'urgent').length,
    inactive: patients.filter((p) => p.status === 'inactive').length,
  }), [patients]);

  const statusFilterLabel = {
    all: 'Tous les statuts',
    active: 'Actifs',
    urgent: 'Urgents',
    inactive: 'Archivés',
  }[statusFilter];

  const sortLabel = {
    recent: 'Plus récents',
    name: 'Nom A-Z',
    lastVisit: 'Dernier RDV',
  }[sortOption];

  return (
    <div className="space-y-4 2xl:space-y-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[22px] font-semibold tracking-tight text-[var(--text-primary)]">
            Mes Patients
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Gérez et suivez l'ensemble de vos patients
          </p>
        </div>
      </div>

      <div className="dashboard-kpi-grid">
        <KPICard title="Total" value={stats.total} trendLabel={`${stats.total}`} icon={Users} tone="teal" />
        <KPICard title="Actifs" value={stats.active} trendLabel={`${stats.active}`} icon={UserCheck} tone="violet" />
        <KPICard title="Urgents" value={stats.urgent} trendLabel={`${stats.urgent}`} icon={AlertTriangle} tone="pink" trendPositive={stats.urgent === 0} />
        <KPICard title="Archivés" value={stats.inactive} trendLabel={`${stats.inactive}`} icon={Archive} tone="yellow" />
      </div>

      {loading && (
        <div className="preclinic-card px-4 py-6 text-center text-sm text-[var(--text-secondary)]">
          Chargement des patients...
        </div>
      )}

      {/* ── Toolbar ── */}
      <div className="flex flex-col gap-3 preclinic-card p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1 sm:max-w-xs">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <Input
              placeholder="Rechercher un patient..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-10 rounded-lg border-[var(--border)] pl-10 text-sm focus:border-[var(--primary)] focus:ring-1 focus:ring-[var(--primary)]/20"
            />
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="gap-2 text-xs">
                <Filter className="h-3.5 w-3.5" />
                {statusFilterLabel}
                <ChevronDown className="h-3.5 w-3.5 opacity-50" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem onClick={() => setStatusFilter('all')}>Tous les statuts</DropdownMenuItem>
              <DropdownMenuItem onClick={() => setStatusFilter('active')}>Actifs</DropdownMenuItem>
              <DropdownMenuItem onClick={() => setStatusFilter('urgent')}>Urgents</DropdownMenuItem>
              <DropdownMenuItem onClick={() => setStatusFilter('inactive')}>Archivés</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="gap-2 text-xs">
                <ArrowUpDown className="h-3.5 w-3.5" />
                {sortLabel}
                <ChevronDown className="h-3.5 w-3.5 opacity-50" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem onClick={() => setSortOption('recent')}>Plus récents</DropdownMenuItem>
              <DropdownMenuItem onClick={() => setSortOption('name')}>Nom A-Z</DropdownMenuItem>
              <DropdownMenuItem onClick={() => setSortOption('lastVisit')}>Dernier RDV</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex rounded-lg border border-[var(--border)] p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={cn(
                'rounded-md p-1.5 transition-colors',
                viewMode === 'grid'
                  ? 'bg-[var(--primary)] text-white shadow-sm'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              )}
              aria-label="Vue grille"
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={cn(
                'rounded-md p-1.5 transition-colors',
                viewMode === 'table'
                  ? 'bg-[var(--primary)] text-white shadow-sm'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              )}
              aria-label="Vue tableau"
            >
              <List className="h-4 w-4" />
            </button>
          </div>
          <p className="text-xs text-gray-400">
            {filteredAndSortedPatients.length} résultat{filteredAndSortedPatients.length > 1 ? 's' : ''}
          </p>
        </div>
      </div>

      {/* ── Content ── */}
      {filteredAndSortedPatients.length === 0 ? (
        <EmptyState
          title="Aucun patient trouvé"
          description={
            debouncedSearch
              ? 'Aucun patient ne correspond à votre recherche.'
              : 'Aucun patient dans cette catégorie.'
          }
          actionLabel="Réinitialiser"
          onAction={() => { setSearch(''); setStatusFilter('all'); }}
        />
      ) : viewMode === 'grid' ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <AnimatePresence mode="popLayout">
            {filteredAndSortedPatients.map((patient, i) => (
              <PatientGridCard
                key={patient.id}
                patient={patient}
                index={i}
                onViewDetail={handleViewDetail}
                onConsult={handleConsult}
              />
            ))}
          </AnimatePresence>
        </div>
      ) : (
        <PatientTable
          patients={filteredAndSortedPatients}
          onViewDetail={handleViewDetail}
          onConsult={handleConsult}
        />
      )}
    </div>
  );
}

/* ─────────────── Patient Grid Card (inline for better cohesion) ─────────────── */

function PatientGridCard({
  patient,
  index,
  onViewDetail,
  onConsult,
}: {
  patient: Patient;
  index: number;
  onViewDetail: (p: Patient) => void;
  onConsult: (p: Patient) => void;
}) {
  const fullName = `${patient.firstName} ${patient.lastName}`;
  const genderLabel = patient.gender === 'M' ? 'H' : 'F';
  const status = statusConfig[patient.status];

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ duration: 0.25, delay: index * 0.04 }}
      className="group relative overflow-hidden preclinic-card preclinic-card-hover"
    >
      <div
        className={cn(
          'absolute left-0 top-0 h-1.5 w-full',
          patient.status === 'urgent' ? 'bg-red-500' : patient.status === 'active' ? 'bg-emerald-500' : 'bg-gray-300'
        )}
      />

      <div className="p-5 pt-6">
        <div className="flex items-start gap-4">
          <div className="relative">
            <Avatar className="h-14 w-14 ring-2 ring-slate-100">
              <AvatarImage src={patient.avatar} alt={fullName} />
              <AvatarFallback className="bg-[var(--primary-light)] text-sm font-bold text-[var(--primary)]">
                {getInitials(patient.firstName, patient.lastName)}
              </AvatarFallback>
            </Avatar>
            <span className={cn('absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 rounded-full border-2 border-white', status.dot)} />
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="truncate text-[15px] font-bold text-slate-900">{fullName}</h3>
            <div className="mt-0.5 flex items-center gap-2 text-xs text-gray-500">
              <span>{patient.age} ans</span>
              <span className="text-gray-300">&middot;</span>
              <span>{genderLabel}</span>
              {patient.bloodGroup && (
                <>
                  <span className="text-gray-300">&middot;</span>
                  <span className="flex items-center gap-0.5">
                    <Droplets className="h-3 w-3 text-red-400" />
                    {patient.bloodGroup}
                  </span>
                </>
              )}
            </div>
            <div className={cn('mt-1.5 inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-semibold', status.badge)}>
              <span className={cn('h-1.5 w-1.5 rounded-full', status.dot)} />
              {status.label}
            </div>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-400 opacity-100 transition-all hover:bg-gray-100 hover:text-gray-600 sm:opacity-0 sm:group-hover:opacity-100">
                <MoreHorizontal className="h-4 w-4" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => onViewDetail(patient)}>
                <Eye className="mr-2 h-4 w-4" /> Voir dossier
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onConsult(patient)}>
                <Video className="mr-2 h-4 w-4" /> Consulter
              </DropdownMenuItem>
              <DropdownMenuItem className="text-red-600">Archiver</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
          <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5">
            <Calendar className="h-3.5 w-3.5 text-gray-400" />
            <div>
              <p className="text-[10px] uppercase tracking-wide text-gray-400">Dernière visite</p>
              <p className="text-[11px] font-semibold text-slate-700">{formatRelative(patient.lastVisit)}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5">
            <Activity className="h-3.5 w-3.5 text-gray-400" />
            <div>
              <p className="text-[10px] uppercase tracking-wide text-gray-400">Prochain RDV</p>
              <p className="text-[11px] font-semibold text-slate-700">
                {patient.nextAppointment ? formatDateTime(patient.nextAppointment) : '—'}
              </p>
            </div>
          </div>
        </div>

        {(patient.chronicConditions.length > 0 || patient.allergies.length > 0) && (
          <div className="mt-3 flex min-h-8 flex-wrap gap-1.5">
            {patient.chronicConditions.slice(0, 2).map((c) => (
              <span key={c} className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2 py-1 text-[10px] font-medium text-blue-700">
                <Heart className="h-2.5 w-2.5" />
                {c}
              </span>
            ))}
            {patient.allergies.slice(0, 2).map((a) => (
              <span key={a} className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2 py-1 text-[10px] font-medium text-red-600">
                <AlertTriangle className="h-2.5 w-2.5" />
                {a}
              </span>
            ))}
            {(patient.chronicConditions.length + patient.allergies.length > 4) && (
              <span className="rounded-full bg-gray-100 px-2 py-1 text-[10px] font-medium text-gray-500">
                +{patient.chronicConditions.length + patient.allergies.length - 4}
              </span>
            )}
          </div>
        )}

        <div className="mt-4 flex items-center gap-2 border-t border-slate-100 pt-3">
          <button className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-gray-400 transition-colors hover:border-[#0c3c7c]/20 hover:text-[#0c3c7c]">
            <Phone className="h-3.5 w-3.5" />
          </button>
          <button className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-gray-400 transition-colors hover:border-[#0c3c7c]/20 hover:text-[#0c3c7c]">
            <Mail className="h-3.5 w-3.5" />
          </button>
          <div className="flex-1" />
          <Button
            size="sm"
            variant="outline"
            className="h-8 gap-1.5 rounded-lg border-slate-200 text-[11px] font-semibold"
            onClick={() => onViewDetail(patient)}
          >
            <FileText className="h-3.5 w-3.5" />
            Dossier
          </Button>
          <Button
            size="sm"
            className="h-8 gap-1.5 rounded-lg bg-[var(--primary)] text-[11px] font-semibold shadow-sm hover:bg-[var(--primary-dark)]"
            onClick={() => onConsult(patient)}
          >
            <Video className="h-3.5 w-3.5" />
            Consulter
          </Button>
        </div>
      </div>
    </motion.div>
  );
}
