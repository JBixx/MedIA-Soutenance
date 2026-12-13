import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { HeroBanner } from '@/components/ui/HeroBanner';
import { KPICard } from '@/components/ui/KPICard';
import { useToast } from '@/components/ui/toast';
import { fetchDoctorAccounts, type AdminDoctorCandidate } from '@/services/api/admin';
import { isAxiosError } from 'axios';
import { Eye, ShieldBan, UserCheck, Users } from 'lucide-react';
import { ROUTES } from '@/constants/routes';

export function AdminUsersPage() {
  const navigate = useNavigate();
  const [doctors, setDoctors] = useState<AdminDoctorCandidate[]>([]);
  const [search, setSearch] = useState('');
  const [specialty, setSpecialty] = useState('');
  const [status, setStatus] = useState<'all' | 'pending' | 'validated' | 'rejected'>('all');
  const [accountState, setAccountState] = useState<'all' | 'active' | 'blocked'>('all');
  const [loading, setLoading] = useState(true);
  const { error } = useToast();

  const loadDoctors = async () => {
    setLoading(true);
    try {
      const data = await fetchDoctorAccounts({
        search: search || undefined,
        specialty: specialty || undefined,
        status: status === 'all' ? undefined : status,
        is_active: accountState === 'all' ? undefined : accountState === 'active',
      });
      setDoctors(data);
    } catch (err) {
      const message = isAxiosError(err)
        ? err.response?.status === 404
          ? "Endpoint introuvable. Redémarre le backend pour charger les nouvelles routes d'administration."
          : err.response?.data?.detail ?? 'Impossible de charger les comptes médecins'
        : 'Impossible de charger les comptes médecins';
      error(message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadDoctors();
  }, [status, accountState]);

  const stats = useMemo(() => {
    const total = doctors.length;
    const validated = doctors.filter((doctor) => doctor.status === 'validated').length;
    const pending = doctors.filter((doctor) => doctor.status === 'pending').length;
    const blocked = doctors.filter((doctor) => !doctor.is_active).length;
    return { total, validated, pending, blocked };
  }, [doctors]);

  return (
    <div className="space-y-5">
      <HeroBanner
        title="Gestion des comptes médecins"
        subtitle="Consultez le détail de chaque compte pour modifier, bloquer ou supprimer en toute sécurité."
        actionLabel="Appliquer les filtres"
        onAction={() => void loadDoctors()}
      />

      <div className="dashboard-kpi-grid">
        <KPICard title="Total comptes" value={stats.total} icon={Users} trendLabel="+4%" tone="teal" />
        <KPICard title="Validés" value={stats.validated} icon={UserCheck} trendLabel="+12%" tone="pink" chartType="bar" />
        <KPICard title="En attente" value={stats.pending} icon={Eye} trendLabel="-2%" trendPositive={false} tone="yellow" />
        <KPICard title="Bloqués" value={stats.blocked} icon={ShieldBan} trendLabel={`${stats.blocked}`} trendPositive={false} tone="violet" />
      </div>

      <section className="preclinic-card rounded-[16px] p-5">
        <h3 className="text-lg font-semibold tracking-tight text-[var(--text-primary)]">Filtres</h3>
        <div className="mt-4 grid gap-3 md:grid-cols-5">
          <Input placeholder="Recherche par nom/email" value={search} onChange={(e) => setSearch(e.target.value)} />
          <Input placeholder="Spécialité" value={specialty} onChange={(e) => setSpecialty(e.target.value)} />
          <select
            className="h-10 rounded-lg border border-[var(--border)] bg-[var(--bg-card)] px-3 text-sm text-[var(--text-secondary)]"
            value={status}
            onChange={(e) => setStatus(e.target.value as typeof status)}
          >
            <option value="all">Tous les statuts</option>
            <option value="pending">En attente</option>
            <option value="validated">Validé</option>
            <option value="rejected">Rejeté</option>
          </select>
          <select
            className="h-10 rounded-lg border border-[var(--border)] bg-[var(--bg-card)] px-3 text-sm text-[var(--text-secondary)]"
            value={accountState}
            onChange={(e) => setAccountState(e.target.value as typeof accountState)}
          >
            <option value="all">Tous les comptes</option>
            <option value="active">Actifs</option>
            <option value="blocked">Bloqués</option>
          </select>
          <div className="flex gap-2">
            <Button onClick={() => void loadDoctors()} className="flex-1 rounded-full bg-[var(--primary)] hover:bg-[var(--primary-dark)]">Filtrer</Button>
            <Button
              variant="outline"
              className="rounded-full"
              onClick={() => {
                setSearch('');
                setSpecialty('');
                setStatus('all');
                setAccountState('all');
                void loadDoctors();
              }}
            >
              Reset
            </Button>
          </div>
        </div>
      </section>

      <section className="preclinic-card overflow-hidden rounded-[16px]">
        <header className="border-b border-[var(--border)] px-5 py-4">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-lg font-semibold tracking-tight text-[var(--text-primary)]">Liste des comptes</h3>
            <div className="flex items-center gap-2 text-xs">
              <span className="rounded-full bg-[var(--primary-light)] px-2 py-1 font-semibold text-[var(--primary)]">{stats.validated} validés</span>
              <span className="rounded-full bg-[#FFF6DC] px-2 py-1 font-semibold text-[#B6881B]">{stats.pending} en attente</span>
              <span className="rounded-full bg-[#FFEAF0] px-2 py-1 font-semibold text-[#E05573]">{stats.blocked} bloqués</span>
            </div>
          </div>
        </header>
        <div className="p-5">
          {loading ? (
            <p className="text-sm text-[var(--text-secondary)]">Chargement des comptes...</p>
          ) : doctors.length === 0 ? (
            <p className="text-sm text-[var(--text-secondary)]">Aucun compte trouvé.</p>
          ) : (
            <div className="overflow-x-auto rounded-[14px] border border-[var(--border)]">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-[var(--border)] bg-[var(--surface-muted)]">
                    <th className="py-3 pl-4 text-left text-[11px] font-medium uppercase tracking-[0.08em] text-[var(--text-muted)]">Médecin</th>
                    <th className="py-3 text-left text-[11px] font-medium uppercase tracking-[0.08em] text-[var(--text-muted)]">Spécialité</th>
                    <th className="py-3 text-left text-[11px] font-medium uppercase tracking-[0.08em] text-[var(--text-muted)]">Statut</th>
                    <th className="py-3 text-left text-[11px] font-medium uppercase tracking-[0.08em] text-[var(--text-muted)]">Compte</th>
                    <th className="py-3 pr-4 text-right text-[11px] font-medium uppercase tracking-[0.08em] text-[var(--text-muted)]">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {doctors.map((doctor) => (
                    <tr
                      key={doctor.id}
                      className="preclinic-row-hover cursor-pointer border-b border-[var(--border)] last:border-0"
                      onClick={() => navigate(ROUTES.ADMIN_USER_DETAIL.replace(':id', doctor.id))}
                    >
                      <td className="py-3 pl-4">
                        <p className="text-sm font-semibold text-[var(--text-primary)]">Dr. {doctor.first_name} {doctor.last_name}</p>
                        <p className="text-xs text-[var(--text-secondary)]">{doctor.email}</p>
                      </td>
                      <td className="py-3 text-sm text-[var(--text-secondary)]">{doctor.specialty || '—'}</td>
                      <td className="py-3">
                        <Badge variant={doctor.status === 'validated' ? 'success' : doctor.status === 'pending' ? 'warning' : 'destructive'} className="rounded-full">
                          {doctor.status === 'validated' ? 'Validé' : doctor.status === 'pending' ? 'En attente' : 'Rejeté'}
                        </Badge>
                        {doctor.status === 'validated' && doctor.contract_status && doctor.contract_status !== 'approved' && (
                          <Badge variant={doctor.contract_status === 'submitted' ? 'warning' : 'secondary'} className="ml-1.5 rounded-full">
                            {doctor.contract_status === 'submitted'
                              ? 'Contrat reçu'
                              : doctor.contract_status === 'rejected'
                                ? 'Contrat à renvoyer'
                                : 'Contrat attendu'}
                          </Badge>
                        )}
                      </td>
                      <td className="py-3">
                        <Badge variant={doctor.is_active ? 'success' : 'secondary'} className="rounded-full">
                          {doctor.is_active ? 'Actif' : 'Bloqué'}
                        </Badge>
                      </td>
                      <td className="py-3 pr-4 text-right">
                        <Button
                          size="sm"
                          variant="outline"
                          className="rounded-full px-4"
                          onClick={(e) => {
                            e.stopPropagation();
                            navigate(ROUTES.ADMIN_USER_DETAIL.replace(':id', doctor.id));
                          }}
                        >
                          Voir
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
