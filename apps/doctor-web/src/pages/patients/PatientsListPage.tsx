import { useState, useMemo } from 'react';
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
import { mockPatients } from '@/mocks/patients.mock';
import { useDebounce } from '@/hooks/useDebounce';
import { Patient } from '@/types';
import { PatientTable } from './components/PatientTable';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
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

  const debouncedSearch = useDebounce(search, 300);

  const filteredAndSortedPatients = useMemo(() => {
    let result = [...mockPatients];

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
  }, [debouncedSearch, statusFilter, sortOption]);

  const handleViewDetail = (patient: Patient) => {
    navigate(ROUTES.PATIENT_DETAIL.replace(':id', patient.id));
  };

  const handleConsult = (patient: Patient) => {
    handleViewDetail(patient);
  };

  const stats = useMemo(() => ({
    total: mockPatients.length,
    active: mockPatients.filter((p) => p.status === 'active').length,
    urgent: mockPatients.filter((p) => p.status === 'urgent').length,
    inactive: mockPatients.filter((p) => p.status === 'inactive').length,
  }), []);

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
    <div className="space-y-6">
      {/* ── Header ── */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900">
            Mes Patients
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Gérez et suivez l'ensemble de vos patients
          </p>
        </div>
      </div>

      {/* ── Stats overview cards ── */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: 'Total', value: stats.total, icon: Users, color: 'text-[#0c3c7c]', bg: 'bg-[#0c3c7c]/5' },
          { label: 'Actifs', value: stats.active, icon: UserCheck, color: 'text-emerald-600', bg: 'bg-emerald-50' },
          { label: 'Urgents', value: stats.urgent, icon: AlertTriangle, color: 'text-red-600', bg: 'bg-red-50' },
          { label: 'Archivés', value: stats.inactive, icon: Archive, color: 'text-gray-500', bg: 'bg-gray-50' },
        ].map((stat) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center gap-3 rounded-xl border border-gray-100 bg-white p-4 shadow-sm"
          >
            <div className={cn('flex h-10 w-10 items-center justify-center rounded-xl', stat.bg)}>
              <stat.icon className={cn('h-5 w-5', stat.color)} />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{stat.value}</p>
              <p className="text-xs text-gray-500">{stat.label}</p>
            </div>
          </motion.div>
        ))}
      </div>

      {/* ── Toolbar ── */}
      <div className="flex flex-col gap-3 rounded-xl border border-gray-100 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1 sm:max-w-xs">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <Input
              placeholder="Rechercher un patient..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-10 rounded-lg border-gray-200 pl-10 text-sm focus:border-[#0c3c7c] focus:ring-1 focus:ring-[#0c3c7c]/20"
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
          <div className="flex rounded-lg border border-gray-200 p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={cn(
                'rounded-md p-1.5 transition-colors',
                viewMode === 'grid'
                  ? 'bg-[#0c3c7c] text-white shadow-sm'
                  : 'text-gray-400 hover:text-gray-600'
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
                  ? 'bg-[#0c3c7c] text-white shadow-sm'
                  : 'text-gray-400 hover:text-gray-600'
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
      className="group relative overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm transition-all duration-200 hover:shadow-md hover:border-gray-200"
    >
      {/* Top accent bar based on status */}
      <div
        className={cn(
          'absolute left-0 top-0 h-1 w-full',
          patient.status === 'urgent' ? 'bg-red-500' : patient.status === 'active' ? 'bg-emerald-500' : 'bg-gray-300'
        )}
      />

      <div className="p-5 pt-6">
        {/* ── Header row ── */}
        <div className="flex items-start gap-4">
          <div className="relative">
            <Avatar className="h-14 w-14 ring-2 ring-gray-100">
              <AvatarImage src={patient.avatar} alt={fullName} />
              <AvatarFallback className="bg-[#0c3c7c]/5 text-sm font-bold text-[#0c3c7c]">
                {getInitials(patient.firstName, patient.lastName)}
              </AvatarFallback>
            </Avatar>
            <span className={cn('absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 rounded-full border-2 border-white', status.dot)} />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="text-[15px] font-bold text-gray-900 truncate">{fullName}</h3>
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
              <button className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-400 opacity-0 transition-all group-hover:opacity-100 hover:bg-gray-100 hover:text-gray-600">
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

        {/* ── Info grid ── */}
        <div className="mt-4 grid grid-cols-2 gap-2">
          <div className="flex items-center gap-2 rounded-lg bg-gray-50 px-3 py-2">
            <Calendar className="h-3.5 w-3.5 text-gray-400" />
            <div>
              <p className="text-[10px] text-gray-400">Dernière visite</p>
              <p className="text-[11px] font-semibold text-gray-700">{formatRelative(patient.lastVisit)}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 rounded-lg bg-gray-50 px-3 py-2">
            <Activity className="h-3.5 w-3.5 text-gray-400" />
            <div>
              <p className="text-[10px] text-gray-400">Prochain RDV</p>
              <p className="text-[11px] font-semibold text-gray-700">
                {patient.nextAppointment ? formatDateTime(patient.nextAppointment) : '—'}
              </p>
            </div>
          </div>
        </div>

        {/* ── Tags ── */}
        {(patient.chronicConditions.length > 0 || patient.allergies.length > 0) && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {patient.chronicConditions.slice(0, 2).map((c) => (
              <span key={c} className="inline-flex items-center gap-1 rounded-md bg-blue-50 px-2 py-0.5 text-[10px] font-medium text-blue-700">
                <Heart className="h-2.5 w-2.5" />
                {c}
              </span>
            ))}
            {patient.allergies.slice(0, 2).map((a) => (
              <span key={a} className="inline-flex items-center gap-1 rounded-md bg-red-50 px-2 py-0.5 text-[10px] font-medium text-red-600">
                <AlertTriangle className="h-2.5 w-2.5" />
                {a}
              </span>
            ))}
            {(patient.chronicConditions.length + patient.allergies.length > 4) && (
              <span className="rounded-md bg-gray-100 px-2 py-0.5 text-[10px] font-medium text-gray-500">
                +{patient.chronicConditions.length + patient.allergies.length - 4}
              </span>
            )}
          </div>
        )}

        {/* ── Contact row ── */}
        <div className="mt-3 flex items-center gap-3 border-t border-gray-50 pt-3">
          <button className="flex h-8 w-8 items-center justify-center rounded-lg border border-gray-200 text-gray-400 transition-colors hover:border-[#0c3c7c]/20 hover:text-[#0c3c7c]">
            <Phone className="h-3.5 w-3.5" />
          </button>
          <button className="flex h-8 w-8 items-center justify-center rounded-lg border border-gray-200 text-gray-400 transition-colors hover:border-[#0c3c7c]/20 hover:text-[#0c3c7c]">
            <Mail className="h-3.5 w-3.5" />
          </button>
          <div className="flex-1" />
          <Button
            size="sm"
            variant="outline"
            className="h-8 gap-1.5 text-[11px] font-semibold"
            onClick={() => onViewDetail(patient)}
          >
            <FileText className="h-3.5 w-3.5" />
            Dossier
          </Button>
          <Button
            size="sm"
            className="h-8 gap-1.5 bg-[#0c3c7c] text-[11px] font-semibold hover:bg-[#0a3268]"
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
